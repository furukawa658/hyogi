import { describe, expect, test } from "bun:test";
import { assignModelRoles } from "../src/model-assignment";

const models = [
  { id: "claude-sonnet", name: "Claude Sonnet", family: "claude", vendor: "copilot", maxInputTokens: 128000 },
  { id: "gpt-4.1", name: "GPT-4.1", family: "gpt-4.1", vendor: "copilot", maxInputTokens: 128000 },
  { id: "gemini-pro", name: "Gemini Pro", family: "gemini", vendor: "copilot", maxInputTokens: 1000000 },
];

describe("assignModelRoles", () => {
  test("assigns Architect and Critic to distinct preferred lineages", () => {
    const assigned = assignModelRoles(models);
    expect(assigned.Architect.id).toBe("claude-sonnet");
    expect(assigned.Critic.id).toBe("gpt-4.1");
    expect(assigned.Facilitator.id).toBe("gpt-4.1");
  });

  test("falls back to the only available model", () => {
    const single = [models[0]];
    const assigned = assignModelRoles(single);
    expect(assigned.Architect).toBe(assigned.Critic);
    expect(assigned.Critic).toBe(assigned.Facilitator);
  });

  test("fails with an actionable message when no models exist", () => {
    expect(() => assignModelRoles([])).toThrow("No VS Code Language Model");
  });
});
