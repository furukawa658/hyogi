import { spawn } from "node:child_process";

const child = spawn(process.execPath, ["dist/mcp-server.js"], {
  cwd: process.cwd(),
  stdio: ["pipe", "pipe", "pipe"],
});

const timeout = setTimeout(() => {
  child.kill();
  fail("MCP smoke test timed out.");
}, 10_000);

let buffer = "";
let completed = false;
child.stderr.on("data", (chunk) => process.stderr.write(chunk));
child.stdout.on("data", (chunk) => {
  buffer += chunk.toString();
  const lines = buffer.split("\n");
  buffer = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.trim()) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }
    if (message.id === 1) {
      send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    } else if (message.id === 2) {
      const tools = message.result?.tools ?? [];
      const names = tools.map((tool) => tool.name);
      if (!names.includes("convene_ai_council")) {
        finish(3, `Expected convene_ai_council, received: ${names.join(", ")}`);
        return;
      }
      console.log(JSON.stringify({ tools: names }));
      finish(0);
    }
  }
});
child.on("error", (error) => finish(1, error.message));
child.on("exit", (code) => {
  if (!completed) finish(code ?? 2, `MCP server exited before tools/list (code ${code ?? "unknown"}).`);
});

send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "hyogi-smoke", version: "0.1.0" },
  },
});

function send(message) {
  child.stdin.write(`${JSON.stringify(message)}\n`);
}

function finish(code, message = "") {
  if (completed) return;
  completed = true;
  clearTimeout(timeout);
  child.kill();
  if (message) console.error(message);
  process.exitCode = code;
}

function fail(message) {
  console.error(message);
  process.exitCode = 2;
}
