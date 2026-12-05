import type { CompletionRequest, LlmProvider, ModelAssignment } from "../types";

interface OpenAiCompatibleResponse {
  choices?: Array<{ message?: { content?: unknown } }>;
  error?: { message?: string };
}

export class OpenAiCompatibleProvider implements LlmProvider {
  private readonly baseUrl = trimTrailingSlash(process.env.HYOGI_API_BASE_URL ?? "http://localhost:11434/v1");
  private readonly model = process.env.HYOGI_MODEL ?? "qwen2.5-coder:7b";
  private readonly apiKey = process.env.HYOGI_API_KEY ?? process.env.OPENAI_API_KEY;

  async complete({ systemPrompt, userPrompt, onChunk, signal }: CompletionRequest): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      signal,
      headers: {
        "content-type": "application/json",
        ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        stream: false,
      }),
    });
    const payload = await response.json() as OpenAiCompatibleResponse;
    if (!response.ok) {
      throw new Error(payload.error?.message ?? `OpenAI-compatible API returned HTTP ${response.status}.`);
    }
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("OpenAI-compatible API returned no assistant text.");
    }
    onChunk?.(text);
    return text;
  }

  async getAssignmentSummary(): Promise<ModelAssignment> {
    return {
      Architect: this.model,
      Critic: this.model,
      Facilitator: this.model,
    };
  }
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}
