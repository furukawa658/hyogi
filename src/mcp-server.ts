import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { runCouncilDeliberation } from "./core/council-engine";
import { OpenAiCompatibleProvider } from "./providers/openai-compatible";

const server = new McpServer({ name: "hyogi", version: "0.1.0" });

server.registerTool(
  "convene_ai_council",
  {
    title: "Hyogi: Convene AI Council",
    description: "Call instead of a third fix after two consecutive failed attempts, or when a significant architecture or specification decision blocks implementation.",
    inputSchema: {
      stuckReason: z.string().describe("Root symptom, trade-off, or reason two fix attempts failed."),
      attemptedOrOptions: z.string().describe("Approaches already attempted or candidate options being compared."),
      relevantCode: z.string().optional().describe("Relevant code, constraints, file path, or complete error trace."),
    },
  },
  async ({ stuckReason, attemptedOrOptions, relevantCode }) => {
    const provider = new OpenAiCompatibleProvider();
    const result = await runCouncilDeliberation(
      { stuckReason, attemptedOrOptions, relevantCode },
      provider,
      (event) => {
        if (event.type === "turnStart") console.error(`[Hyogi] ${event.speaker}: ${event.role}`);
      },
    );
    const text = [
      "# Hyogi Council Decision",
      `**Decision:** ${result.decision}`,
      `**Rationale:** ${result.rationale}`,
      result.constraints.length ? `**Constraints:**\n${result.constraints.map((item) => `- ${item}`).join("\n")}` : "",
      result.nextSteps.length ? `**Next Steps:**\n${result.nextSteps.map((item, index) => `${index + 1}. ${item}`).join("\n")}` : "",
    ].filter(Boolean).join("\n\n");
    return { content: [{ type: "text" as const, text }] };
  },
);

async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
  console.error("Hyogi stdio MCP server ready.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
