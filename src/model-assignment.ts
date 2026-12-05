import type { CouncilRole } from "./types";

export interface ModelCandidate {
  id: string;
  name: string;
  family: string;
  vendor: string;
  maxInputTokens: number;
}

export function detectModelLineage(model: ModelCandidate): string {
  const key = `${model.id} ${model.name} ${model.family}`.toLowerCase();
  if (key.includes("claude")) return "claude";
  if (key.includes("gemini")) return "gemini";
  if (/gpt|\bo[134](?:\b|-)/.test(key)) return "gpt";
  return model.family.toLowerCase() || model.vendor.toLowerCase() || "other";
}

export function assignModelRoles<T extends ModelCandidate>(models: T[]): Record<CouncilRole, T> {
  if (models.length === 0) throw new Error("No VS Code Language Model is available.");
  const ranked = [...models].sort((left, right) => modelScore(right) - modelScore(left));
  const byLineage = new Map<string, T>();
  for (const model of ranked) {
    const lineage = detectModelLineage(model);
    if (!byLineage.has(lineage)) byLineage.set(lineage, model);
  }

  const preferred = [
    ["claude", "gpt"],
    ["claude", "gemini"],
    ["gpt", "gemini"],
  ] as const;
  let architect = ranked[0];
  let critic = ranked[1] ?? ranked[0];
  for (const [architectLineage, criticLineage] of preferred) {
    const candidateArchitect = byLineage.get(architectLineage);
    const candidateCritic = byLineage.get(criticLineage);
    if (candidateArchitect && candidateCritic) {
      architect = candidateArchitect;
      critic = candidateCritic;
      break;
    }
  }

  if (detectModelLineage(architect) === detectModelLineage(critic) && byLineage.size > 1) {
    const distinct = [...byLineage.values()];
    architect = distinct[0];
    critic = distinct[1];
  }

  const facilitator = byLineage.get("gpt") ?? architect;
  return { Architect: architect, Critic: critic, Facilitator: facilitator };
}

function modelScore(model: ModelCandidate): number {
  const key = `${model.id} ${model.name} ${model.family}`.toLowerCase();
  let score = Math.min(10, Math.floor(model.maxInputTokens / 32_000));
  if (/sonnet|opus|4\.1|4o|pro/.test(key)) score += 20;
  if (/mini|flash|haiku/.test(key)) score -= 5;
  return score;
}
