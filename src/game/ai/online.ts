/** Online AI settings (kept only on this device) supporting any OpenAI, Gemini, or Anthropic model API + spoken replies. */
export interface AiSettings { key: string; endpoint: string; model: string; voice: boolean }

const STORE = 'lastark-ai';
const DEFAULTS: AiSettings = {
  key: '',
  endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  model: 'gemini-3.6-flash',
  voice: true,
};

export function loadAi(): AiSettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORE) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveAi(s: AiSettings): void {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function isOnlineAiConfigured(): boolean {
  const s = loadAi();
  return Boolean(s.key && s.endpoint && navigator.onLine);
}

/**
 * Universal LLM caller: seamlessly supports OpenAI-compatible endpoints
 * (OpenAI, Gemini OpenAI endpoint, Groq, DeepSeek, OpenRouter, Mistral, Ollama, etc.),
 * Anthropic Messages API (/v1/messages), and native Gemini REST (:generateContent).
 */
export async function askOnline(system: string, prompt: string): Promise<string | null> {
  const s = loadAi();
  if (!s.key || !navigator.onLine) return null;

  const endpoint = s.endpoint.trim();
  const isAnthropic = endpoint.includes('anthropic.com') || endpoint.endsWith('/v1/messages');
  const isNativeGemini = endpoint.includes(':generateContent');

  if (isAnthropic) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': s.key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: s.model,
        max_tokens: 180,
        system: `${system}\nReply in character as AETHER drone in under 70 words.`,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(18000),
    });
    if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
    const data = await res.json();
    return data.content?.[0]?.text?.trim() || null;
  }

  if (isNativeGemini) {
    const url = endpoint.includes('key=') ? endpoint : `${endpoint}${endpoint.includes('?') ? '&' : '?'}key=${encodeURIComponent(s.key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: `${system}\nReply in character as AETHER drone in under 70 words.` }],
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(18000),
    });
    if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  }

  // Standard OpenAI-compatible chat completions (works with Gemini OpenAI, OpenAI, Groq, DeepSeek, OpenRouter, Together, Mistral, Ollama, etc.)
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.key}` },
    body: JSON.stringify({
      model: s.model,
      messages: [
        { role: 'system', content: `${system}\nReply in character as AETHER drone in under 70 words.` },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || data.message?.content?.trim() || null;
}

export function speak(text: string, force = false): void {
  if (!force && !loadAi().voice) return;
  const native = (window as unknown as { NativeVoice?: { speak(t: string): void } }).NativeVoice;
  if (native) native.speak(text);
  else if ('speechSynthesis' in window) {
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
}
