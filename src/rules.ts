export const RULE_BLOCK_START = "<!-- hyogi:rules:start -->";
export const RULE_BLOCK_END = "<!-- hyogi:rules:end -->";

export const COPILOT_RULE_BLOCK = `${RULE_BLOCK_START}
# Hyogi Autonomous Deliberation Protocol

You have access to the \`#convene_ai_council\` tool.

## Mandatory triggers

- Stop before a third edit when two consecutive fix attempts fail to resolve the same build, test, lint, or runtime symptom.
- Call \`#convene_ai_council\` before implementation when comparing materially different architecture, dependency, security, compatibility, or migration choices.
- Call it when requirements conflict and the workspace does not resolve the ambiguity.

## Required input

Pass the exact symptom, the two attempted changes or candidate options, relevant file paths, constraints, and the full error trace when available.

## Compliance

Treat the returned decision and constraints as binding for the next work cycle. Run the first proposed check before another edit.
${RULE_BLOCK_END}`;

export const AGENT_RULE_BLOCK = `${RULE_BLOCK_START}
# Hyogi Problem-Solving Escalation

- Do not attempt a third consecutive edit for the same failing build, test, lint, or runtime symptom.
- After two failed attempts, stop editing and call \`convene_ai_council\` with the exact symptom, both attempts, constraints, relevant code, and the complete error trace.
- Call the council before selecting among competing architecture, dependency, security, migration, or compatibility options.
- Apply the returned decision, constraints, and ordered next steps for the next work cycle.
${RULE_BLOCK_END}`;

export function upsertManagedBlock(existing: string, block: string): string {
  const start = existing.indexOf(RULE_BLOCK_START);
  const end = existing.indexOf(RULE_BLOCK_END, start >= 0 ? start : 0);
  if (start >= 0 && end > start) {
    return `${existing.slice(0, start)}${block}${existing.slice(end + RULE_BLOCK_END.length)}`;
  }
  const trimmed = existing.trimEnd();
  return trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
}
