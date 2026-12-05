import { describe, expect, test } from "bun:test";
import { parseFacilitatorResult, runCouncilDeliberation } from "../src/core/council-engine";
import type { CouncilRole, CompletionRequest, DeliberationInput, LlmProvider } from "../src/types";

const input: DeliberationInput = {
  stuckReason: "The integration test still fails after two fixes.",
  attemptedOrOptions: "Attempt 1 changed retry timing. Attempt 2 changed setup ordering.",
  relevantCode: "expect(result).toEqual(expected)",
};

class ScriptedProvider implements LlmProvider {
  readonly requests: CompletionRequest[] = [];
  constructor(private readonly responses: Record<CouncilRole, string>) {}

  async complete(request: CompletionRequest): Promise<string> {
    this.requests.push(request);
    request.onChunk?.("partial-");
    return this.responses[request.speaker];
  }
}

describe("runCouncilDeliberation", () => {
  test("runs all three roles and returns the structured facilitator decision", async () => {
    const provider = new ScriptedProvider({
      Architect: "Replace the shared setup mutation with a per-test fixture.",
      Critic: "Check concurrent tests before adopting global fixture state.",
      Facilitator: JSON.stringify({
        decision: "Use an isolated fixture per test.",
        rationale: "It removes shared-state ordering.",
        constraints: ["Do not mutate global setup."],
        nextSteps: ["Add a failing concurrency test.", "Replace the shared fixture.", "Run the focused suite."],
      }),
    });
    const events: string[] = [];

    const result = await runCouncilDeliberation(input, provider, (event) => events.push(event.type));

    expect(provider.requests.map((request) => request.speaker)).toEqual(["Architect", "Critic", "Facilitator"]);
    expect(provider.requests[1]?.userPrompt).toContain("Architect");
    expect(result.decision).toBe("Use an isolated fixture per test.");
    expect(result.constraints).toEqual(["Do not mutate global setup."]);
    expect(result.nextSteps).toHaveLength(3);
    expect(events).toContain("complete");
  });

  test("rejects incomplete council input before provider calls", async () => {
    const provider = new ScriptedProvider({ Architect: "", Critic: "", Facilitator: "" });
    await expect(runCouncilDeliberation({ stuckReason: "", attemptedOrOptions: "none" }, provider)).rejects.toThrow("stuckReason");
    expect(provider.requests).toHaveLength(0);
  });

  test("rejects an empty role response instead of returning an unusable decision", async () => {
    const provider = new ScriptedProvider({ Architect: "plan", Critic: "risk", Facilitator: "   \n" });
    await expect(runCouncilDeliberation(input, provider)).rejects.toThrow("Facilitator returned an empty response");
  });
});

describe("parseFacilitatorResult", () => {
  test("extracts fenced JSON and preserves list fields", () => {
    const result = parseFacilitatorResult("```json\n{\"decision\":\"A\",\"rationale\":\"B\",\"constraints\":[\"C\"],\"nextSteps\":[\"D\"]}\n```");
    expect(result).toEqual({ decision: "A", rationale: "B", constraints: ["C"], nextSteps: ["D"] });
  });

  test("preserves malformed output as the decision", () => {
    const result = parseFacilitatorResult("Decision: retry with a smaller change.");
    expect(result.decision).toBe("Decision: retry with a smaller change.");
    expect(result.constraints).toEqual([]);
  });

  test("does not accept valid JSON with the wrong output schema", () => {
    const result = parseFacilitatorResult('{"output":"Use option A"}');
    expect(result.decision).toBe('{"output":"Use option A"}');
    expect(result.rationale).toContain("did not return valid JSON");
  });

  test("provides a usable fallback for whitespace-only output", () => {
    const result = parseFacilitatorResult("   \n");
    expect(result.decision).toBe("The facilitator returned no decision.");
  });
});
