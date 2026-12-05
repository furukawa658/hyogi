import { describe, expect, test } from "bun:test";
import { AGENT_RULE_BLOCK, COPILOT_RULE_BLOCK, upsertManagedBlock } from "../src/rules";

describe("upsertManagedBlock", () => {
  test("adds one managed block without replacing existing content", () => {
    const result = upsertManagedBlock("Existing project rule.\n", COPILOT_RULE_BLOCK);
    expect(result.startsWith("Existing project rule.")).toBeTrue();
    expect(result.split("<!-- hyogi:rules:start -->")).toHaveLength(2);
  });

  test("replaces only the prior managed block on a second run", () => {
    const once = upsertManagedBlock("Existing\n", COPILOT_RULE_BLOCK);
    const twice = upsertManagedBlock(once, AGENT_RULE_BLOCK);
    expect(twice.split("<!-- hyogi:rules:start -->")).toHaveLength(2);
    expect(twice).not.toContain("Hyogi Autonomous Deliberation Protocol");
    expect(twice).toContain("Hyogi Problem-Solving Escalation");
  });
});
