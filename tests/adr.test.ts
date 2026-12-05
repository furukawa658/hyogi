import { describe, expect, test } from "bun:test";
import { adrFileName, buildAdrMarkdown } from "../src/adr";

describe("ADR export", () => {
  const markdown = buildAdrMarkdown(
    { stuckReason: "Two retry fixes failed\nwith a flaky test", attemptedOrOptions: "Per-test fixture", relevantCode: "await setup();" },
    {
      decision: "Isolate fixture state",
      rationale: "Shared state causes ordering risk",
      constraints: ["Keep public signatures stable"],
      nextSteps: ["Add a reproducer", "Replace the shared fixture"],
      transcript: [{ speaker: "Architect", role: "designer", content: "proposal" }],
    },
    { Architect: "Claude", Critic: "GPT", Facilitator: "GPT" },
    new Date("2026-12-05T12:00:00.000Z"),
  );

  test("contains the decision and complete transcript", () => {
    expect(markdown).toContain("# ADR: Two retry fixes failed with a flaky test");
    expect(markdown).toContain("## Decision");
    expect(markdown).toContain("Isolate fixture state");
    expect(markdown).toContain("### Architect (designer)");
  });

  test("uses a stable timestamped file name", () => {
    expect(adrFileName(new Date("2026-12-05T01:02:03.000Z"))).toBe("20261205-010203-hyogi-adr.md");
  });
});
