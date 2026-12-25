/** Generated ambient music and chimes (no audio files, works offline). */
let ctx: AudioContext | null = null;
let timer = 0;
let step = 0;
export const musicOn = () => localStorage.getItem('lastark-music') !== 'off';

function tone(freq: number, len: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + len * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + len);
}

export function startMusic(): void {
  ctx ??= new AudioContext();
  void ctx.resume();
  if (timer) return;
  const roots = [110, 87.3, 130.8, 98];
  timer = window.setInterval(() => {
    if (!musicOn() || document.hidden) return;
    const root = roots[Math.floor(step / 8) % 4];
    if (step % 8 === 0) tone(root, 4.5, 0.05, 'triangle');
    tone(root * [2, 3, 4, 3, 2.5, 4, 5, 3][step % 8], 0.9, 0.022);
    step++;
  }, 520);
}

export function setMusic(on: boolean): void {
  localStorage.setItem('lastark-music', on ? 'on' : 'off');
}

export function chime(): void {
  [523, 659, 784].forEach((f, i) => tone(f, 0.35, 0.08, 'sine', i * 0.09));
}

export function sfx(from: number, to: number, len: number, type: OscillatorType = 'sawtooth'): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + len);
}
