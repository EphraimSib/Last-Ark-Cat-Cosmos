export interface LLMContext {
  prompt: string;
  systemContext: string;
}

export interface LLMProvider {
  readonly id: string;
  readonly isOffline: boolean;
  generate(ctx: LLMContext): Promise<string>;
}

export class OfflineProvider implements LLMProvider {
  public readonly id = 'offline-deterministic';
  public readonly isOffline = true;

  public async generate(ctx: LLMContext): Promise<string> {
    // Handled directly by deterministic template + lore engine in aether.ts
    return ctx.prompt;
  }
}

/**
 * Optional OpenAI-compatible provider hook.
 * Configure build-time env vars VITE_LLM_ENDPOINT and VITE_LLM_KEY
 * to enable external completions; otherwise defaults strictly to OfflineProvider.
 */
export class OpenAICompatibleProvider implements LLMProvider {
  public readonly id = 'openai-compatible';
  public readonly isOffline = false;

  constructor(
    private readonly endpoint: string,
    private readonly apiKey: string
  ) {}

  public async generate(ctx: LLMContext): Promise<string> {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: ctx.systemContext },
          { role: 'user', content: ctx.prompt },
        ],
        max_tokens: 180,
      }),
    });
    if (!res.ok) {
      throw new Error(`LLM request failed: ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || 'No response received.';
  }
}

export function createDefaultLLMProvider(): LLMProvider {
  const endpoint = import.meta.env.VITE_LLM_ENDPOINT as string | undefined;
  const key = import.meta.env.VITE_LLM_KEY as string | undefined;
  if (endpoint && key) {
    return new OpenAICompatibleProvider(endpoint, key);
  }
  return new OfflineProvider();
}
