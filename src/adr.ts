import type { DeliberationInput, DeliberationResult, ModelAssignment } from "./types";

export function buildAdrMarkdown(
  input: DeliberationInput,
  result: DeliberationResult,
  assignment: ModelAssignment,
  date = new Date(),
): string {
  const isoDate = date.toISOString().slice(0, 10);
  const transcript = result.transcript
    .map((entry) => `### ${entry.speaker} (${entry.role})\n\n${entry.content}`)
    .join("\n\n");
  const constraints = result.constraints.length ? result.constraints.map((item) => `- ${item}`).join("\n") : "- None recorded";
  const nextSteps = result.nextSteps.length ? result.nextSteps.map((item, index) => `${index + 1}. ${item}`).join("\n") : "1. Add a focused verification check";

  return [
    `# ADR: ${sanitizeHeading(input.stuckReason)}`,
    "",
    `- Date: ${isoDate}`,
    "- Status: Accepted",
    `- Architect model: ${assignment.Architect}`,
    `- Critic model: ${assignment.Critic}`,
    `- Facilitator model: ${assignment.Facilitator}`,
    "",
    "## Context",
    "",
    input.stuckReason,
    "",
    "## Attempts or options",
    "",
    input.attemptedOrOptions,
    input.relevantCode ? "\n## Relevant code\n\n```text\n" + input.relevantCode + "\n```" : "",
    "",
    "## Decision",
    "",
    result.decision,
    "",
    "## Rationale",
    "",
    result.rationale,
    "",
    "## Constraints",
    "",
    constraints,
    "",
    "## Next steps",
    "",
    nextSteps,
    "",
    "## Transcript",
    "",
    transcript,
    "",
  ].filter((part) => part !== undefined).join("\n");
}

export function adrFileName(date = new Date()): string {
  const stamp = date.toISOString().replace(/[-:]/g, "").slice(0, 15).replace("T", "-");
  return `${stamp}-hyogi-adr.md`;
}

function sanitizeHeading(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, 120);
}
