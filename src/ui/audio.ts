// Efectos de sonido sintetizados con WebAudio (sin ficheros). En iOS el audio
// solo arranca tras un gesto del usuario: `unlockAudio()` se llama al primer toque.

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(v: boolean): void {
  enabled = v;
}

export function unlockAudio(): void {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  // Safari iOS puede dejarlo «interrupted» al bloquear el teléfono o cambiar de app.
  const st = ctx.state as string;
  if (st === 'suspended' || st === 'interrupted') ctx.resume().catch(() => { /* se reintenta en el siguiente gesto */ });
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.08, slide = 0, delay = 0): void {
  if (!enabled || !ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur: number, vol = 0.06): void {
  if (!enabled || !ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.buffer = buf;
  src.connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  click: () => tone(880, 0.05, 'square', 0.03),
  select: () => tone(660, 0.08, 'triangle', 0.05, 220),
  system: () => {
    tone(988, 0.12, 'sine', 0.06);
    tone(1319, 0.18, 'sine', 0.05, 0, 0.1);
  },
  hit: () => {
    noise(0.08, 0.08);
    tone(180, 0.1, 'square', 0.04, -80);
  },
  crit: () => {
    noise(0.12, 0.12);
    tone(320, 0.15, 'sawtooth', 0.06, -200);
  },
  hurt: () => tone(140, 0.18, 'sawtooth', 0.05, -60),
  heal: () => {
    tone(523, 0.12, 'sine', 0.05);
    tone(784, 0.2, 'sine', 0.05, 0, 0.08);
  },
  levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, 0, i * 0.09)),
  victory: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, 0, i * 0.12)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.06, 0, i * 0.18)),
  epic: () => {
    [262, 392, 523, 784, 1047].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.035, 0, i * 0.1));
    tone(65, 1.2, 'sine', 0.08, 0, 0);
  },
  coin: () => {
    tone(1319, 0.06, 'square', 0.03);
    tone(1760, 0.1, 'square', 0.03, 0, 0.05);
  },
  error: () => tone(200, 0.15, 'square', 0.04, -50),
};
