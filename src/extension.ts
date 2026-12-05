import * as vscode from "vscode";
import { randomBytes } from "node:crypto";
import { buildAdrMarkdown, adrFileName } from "./adr";
import { runCouncilDeliberation } from "./core/council-engine";
import { VscodeLmProvider } from "./providers/vscode-lm";
import { AGENT_RULE_BLOCK, COPILOT_RULE_BLOCK, upsertManagedBlock } from "./rules";
import type { CouncilEvent, DeliberationInput, DeliberationResult, ModelAssignment } from "./types";
import { getMonitorHtml } from "./webview";

interface LastDeliberation {
  input: DeliberationInput;
  result: DeliberationResult;
  assignment: ModelAssignment;
}

let monitorPanel: vscode.WebviewPanel | undefined;
let lastDeliberation: LastDeliberation | undefined;
let councilRunning = false;

export function activate(context: vscode.ExtensionContext): void {
  const provider = new VscodeLmProvider();
  context.subscriptions.push(
    vscode.commands.registerCommand("hyogi.openMonitor", () => getOrCreateMonitor()),
    vscode.commands.registerCommand("hyogi.initRules", initializeRules),
    vscode.lm.registerTool<DeliberationInput>("convene_ai_council", {
      prepareInvocation(options) {
        return { invocationMessage: `Hyogi is deliberating: ${options.input.stuckReason.slice(0, 72)}` };
      },
      async invoke(options, token) {
        if (councilRunning) {
          throw new Error("Hyogi is already deliberating. Reuse the current council result or retry after it completes.");
        }
        councilRunning = true;
        let cancellation: vscode.Disposable | undefined;
        try {
          lastDeliberation = undefined;
          getOrCreateMonitor();
          const controller = new AbortController();
          cancellation = token.onCancellationRequested(() => controller.abort());
          provider.resetAssignment();
          const assignment = await provider.getAssignmentSummary();
          const result = await runCouncilDeliberation(
            options.input,
            provider,
            (event) => {
              postToMonitor(event);
              if (event.type === "start") postToMonitor({ type: "modelsAssigned", assignment });
            },
            controller.signal,
          );
          lastDeliberation = { input: options.input, result, assignment };
          const config = vscode.workspace.getConfiguration("hyogi");
          if (config.get<boolean>("autoExportAdr", false)) {
            const savedPath = await exportAdr(options.input, result, assignment);
            if (savedPath) postToMonitor({ type: "info", text: `ADR saved: ${savedPath}` });
          }
          return new vscode.LanguageModelToolResult([
            new vscode.LanguageModelTextPart(formatAgentResult(assignment, result)),
          ]);
        } catch (error) {
          if (!(error instanceof Error && error.name === "AbortError")) {
            const message = error instanceof Error ? error.message : String(error);
            postToMonitor({ type: "error", text: message });
            throw error;
          }
          throw new vscode.CancellationError();
        } finally {
          cancellation?.dispose();
          councilRunning = false;
          postToMonitor({ type: "idle" });
        }
      },
    }),
  );
}

function getOrCreateMonitor(): vscode.WebviewPanel {
  if (monitorPanel) {
    monitorPanel.reveal(vscode.ViewColumn.Beside, true);
    return monitorPanel;
  }
  const panel = vscode.window.createWebviewPanel(
    "hyogiCouncilMonitor",
    "Hyogi - Autonomous AI Council",
    { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true },
    { enableScripts: true, retainContextWhenHidden: true },
  );
  panel.webview.html = getMonitorHtml(randomBytes(16).toString("base64"));
  panel.webview.onDidReceiveMessage(async (message) => {
    try {
      if (message.type === "ready" && lastDeliberation) {
        postToMonitor({ type: "start", input: lastDeliberation.input });
        postToMonitor({ type: "modelsAssigned", assignment: lastDeliberation.assignment });
        for (const event of replayTranscript(lastDeliberation)) postToMonitor(event);
        postToMonitor({ type: "complete", result: lastDeliberation.result });
      } else if (message.type === "initRules") {
        await initializeRules();
      } else if (message.type === "exportAdr" && lastDeliberation) {
        const savedPath = await exportAdr(lastDeliberation.input, lastDeliberation.result, lastDeliberation.assignment, true);
        if (savedPath) postToMonitor({ type: "info", text: `ADR saved: ${savedPath}` });
      }
    } catch (error) {
      const messageText = error instanceof Error ? error.message : String(error);
      postToMonitor({ type: "error", text: messageText });
      void vscode.window.showErrorMessage(`Hyogi: ${messageText}`);
    }
  });
  panel.onDidDispose(() => { monitorPanel = undefined; });
  monitorPanel = panel;
  return panel;
}

function replayTranscript(deliberation: LastDeliberation): CouncilEvent[] {
  return deliberation.result.transcript.flatMap((entry) => [
    { type: "turnStart" as const, speaker: entry.speaker, role: entry.role },
    { type: "turnChunk" as const, speaker: entry.speaker, chunk: entry.content },
    { type: "turnEnd" as const, speaker: entry.speaker },
  ]);
}

function postToMonitor(event: CouncilEvent | { type: "info" | "error"; text: string } | { type: "idle" }): void {
  const panel = monitorPanel;
  if (!panel) return;
  void panel.webview.postMessage(event).then(undefined, () => undefined);
}

async function initializeRules(): Promise<void> {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) {
    void vscode.window.showErrorMessage("Hyogi: open a workspace before initializing agent rules.");
    return;
  }
  const targets = [
    { label: ".github/copilot-instructions.md", path: [".github", "copilot-instructions.md"], block: COPILOT_RULE_BLOCK },
    { label: "AGENTS.md", path: ["AGENTS.md"], block: AGENT_RULE_BLOCK },
    { label: "CLAUDE.md", path: ["CLAUDE.md"], block: AGENT_RULE_BLOCK },
  ];
  const selected = await vscode.window.showQuickPick(targets.map((target) => ({
    label: target.label,
    description: "Insert or update Hyogi's managed circuit-breaker block",
    target,
  })), { canPickMany: true, title: "Hyogi: choose instruction files" });
  if (!selected?.length) return;

  const encoder = new TextEncoder();
  const completed: string[] = [];
  const failed: Array<{ label: string; message: string }> = [];
  for (const item of selected) {
    try {
      const uri = vscode.Uri.joinPath(folder.uri, ...item.target.path);
      if (item.target.path.length > 1) {
        await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(folder.uri, ...item.target.path.slice(0, -1)));
      }
      await writeManagedBlock(uri, item.target.block, encoder);
      completed.push(item.target.label);
    } catch (error) {
      failed.push({ label: item.target.label, message: error instanceof Error ? error.message : String(error) });
    }
  }
  if (failed.length > 0) {
    throw new Error(`Updated: ${completed.join(", ") || "none"}. Failed: ${failed.map((item) => `${item.label} (${item.message})`).join("; ")}`);
  }
  void vscode.window.showInformationMessage(`Hyogi rules updated: ${completed.join(", ")}`);
}

async function writeManagedBlock(uri: vscode.Uri, block: string, encoder: TextEncoder): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let existing = "";
    try {
      existing = new TextDecoder("utf-8").decode(await vscode.workspace.fs.readFile(uri));
    } catch {
      // A missing file starts empty.
    }
    const updated = upsertManagedBlock(existing, block);
    if (updated === existing) return;
    let beforeWrite = "";
    try {
      beforeWrite = new TextDecoder("utf-8").decode(await vscode.workspace.fs.readFile(uri));
    } catch {
      // A concurrently missing file is still the observed empty state.
    }
    if (beforeWrite !== existing) continue;
    await vscode.workspace.fs.writeFile(uri, encoder.encode(updated));
    return;
  }
  throw new Error(`File changed repeatedly while Hyogi was updating ${uri.fsPath}. Retry after other edits finish.`);
}

async function exportAdr(
  input: DeliberationInput,
  result: DeliberationResult,
  assignment: ModelAssignment,
  openAfterSave = false,
): Promise<string | undefined> {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return undefined;
  const configured = vscode.workspace.getConfiguration("hyogi").get<string>("adrDirectory", "docs/adr");
  const segments = configured.replaceAll("\\", "/").split("/").filter(Boolean);
  if (configured.startsWith("/") || /^[A-Za-z]:/.test(configured) || segments.some((segment) => segment === "..")) {
    throw new Error("hyogi.adrDirectory must be a workspace-relative path without '..'.");
  }
  const directory = vscode.Uri.joinPath(folder.uri, ...segments);
  await vscode.workspace.fs.createDirectory(directory);
  const fileName = adrFileName();
  const file = vscode.Uri.joinPath(directory, fileName);
  await vscode.workspace.fs.writeFile(file, new TextEncoder().encode(buildAdrMarkdown(input, result, assignment)));
  const relativePath = vscode.workspace.asRelativePath(file, false);
  if (openAfterSave) {
    const document = await vscode.workspace.openTextDocument(file);
    await vscode.window.showTextDocument(document, { viewColumn: vscode.ViewColumn.One });
  }
  return relativePath;
}

function formatAgentResult(assignment: ModelAssignment, result: DeliberationResult): string {
  return [
    "## Hyogi Council Decision",
    `- Models: Architect=${assignment.Architect}; Critic=${assignment.Critic}; Facilitator=${assignment.Facilitator}`,
    `- Decision: ${result.decision}`,
    `- Rationale: ${result.rationale}`,
    result.constraints.length ? `- Constraints:\n${result.constraints.map((item) => `  - ${item}`).join("\n")}` : "",
    result.nextSteps.length ? `- Next Steps:\n${result.nextSteps.map((item, index) => `  ${index + 1}. ${item}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
}

export function deactivate(): void {
  monitorPanel?.dispose();
}
