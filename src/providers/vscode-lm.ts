import * as vscode from "vscode";
import { assignModelRoles, type ModelCandidate } from "../model-assignment";
import type { CompletionRequest, CouncilRole, LlmProvider, ModelAssignment } from "../types";

type VscodeModel = vscode.LanguageModelChat & ModelCandidate;

export class VscodeLmProvider implements LlmProvider {
  private assignment: Record<CouncilRole, VscodeModel> | undefined;

  resetAssignment(): void {
    this.assignment = undefined;
  }

  async getAssignmentSummary(): Promise<ModelAssignment> {
    const assignment = await this.resolveAssignment();
    return {
      Architect: modelLabel(assignment.Architect),
      Critic: modelLabel(assignment.Critic),
      Facilitator: modelLabel(assignment.Facilitator),
    };
  }

  async complete({ speaker, systemPrompt, userPrompt, onChunk, signal }: CompletionRequest): Promise<string> {
    const assignment = await this.resolveAssignment();
    const model = assignment[speaker];
    const cancellation = new vscode.CancellationTokenSource();
    const abort = () => cancellation.cancel();
    signal?.addEventListener("abort", abort, { once: true });
    try {
      const response = await model.sendRequest(
        [vscode.LanguageModelChatMessage.User(`${systemPrompt}\n\n${userPrompt}`)],
        {},
        cancellation.token,
      );
      let fullText = "";
      for await (const chunk of response.text) {
        fullText += chunk;
        onChunk?.(chunk);
      }
      return fullText;
    } finally {
      signal?.removeEventListener("abort", abort);
      cancellation.dispose();
    }
  }

  private async resolveAssignment(): Promise<Record<CouncilRole, VscodeModel>> {
    if (this.assignment) return this.assignment;
    const copilotModels = await vscode.lm.selectChatModels({ vendor: "copilot" });
    const models = copilotModels.length > 0 ? copilotModels : await vscode.lm.selectChatModels();
    this.assignment = assignModelRoles(models as VscodeModel[]);
    return this.assignment;
  }
}

function modelLabel(model: vscode.LanguageModelChat): string {
  return `${model.name} (${model.family})`;
}
