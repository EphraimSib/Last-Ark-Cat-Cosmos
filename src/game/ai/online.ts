/** Online AI settings (kept only on this device) and spoken replies. */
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

export async function askOnline(system: string, prompt: string): Promise<string | null> {
  const s = loadAi();
  if (!s.key || !navigator.onLine) return null;
  const res = await fetch(s.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.key}` },
    body: JSON.stringify({
      model: s.model,
      messages: [
        { role: 'system', content: `${system}\nReply in character in under 60 words.` },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`AI request failed: ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || null;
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
