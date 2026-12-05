export type CouncilRole = "Architect" | "Critic" | "Facilitator";

export interface DeliberationInput {
  stuckReason: string;
  attemptedOrOptions: string;
  relevantCode?: string;
}

export interface TranscriptEntry {
  speaker: CouncilRole;
  role: string;
  content: string;
}

export interface DeliberationResult {
  decision: string;
  rationale: string;
  constraints: string[];
  nextSteps: string[];
  transcript: TranscriptEntry[];
}

export interface ModelAssignment {
  Architect: string;
  Critic: string;
  Facilitator: string;
}

export interface CompletionRequest {
  speaker: CouncilRole;
  systemPrompt: string;
  userPrompt: string;
  onChunk?: (chunk: string) => void;
  signal?: AbortSignal;
}

export interface LlmProvider {
  complete(request: CompletionRequest): Promise<string>;
  getAssignmentSummary?(): Promise<ModelAssignment>;
}

export type CouncilEvent =
  | { type: "start"; input: DeliberationInput }
  | { type: "modelsAssigned"; assignment: ModelAssignment }
  | { type: "turnStart"; speaker: CouncilRole; role: string }
  | { type: "turnChunk"; speaker: CouncilRole; chunk: string }
  | { type: "turnEnd"; speaker: CouncilRole }
  | { type: "complete"; result: DeliberationResult };
