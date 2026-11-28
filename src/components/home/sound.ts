// Sound for the home story. Every sound is synthesized with Web Audio: no files, nothing to download.
// Sounds are short and quiet, fire only when the story moves forward, and start only after the
// visitor's first touch or key (browsers block audio before that). The visitor can mute in the header;
// the choice is remembered.

export type SoundEvent =
  | "slide" | "send" | "bubble" | "type" | "card"
  | "enter" | "count" | "fly" | "toggle" | "frame" | "tile" | "task" | "core" | "live"
  | "strike" | "title";

type Ctx = BaseAudioContext;

function env(ctx: Ctx, dest: AudioNode, at: number, peak: number, attack: number, decay: number) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
  g.connect(dest);
  return g;
}

function tone(ctx: Ctx, dest: AudioNode, at: number, o: { f: number; to?: number; type?: OscillatorType; peak: number; a?: number; d: number }) {
  const osc = ctx.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + (o.a ?? 0.004) + o.d);
  osc.connect(env(ctx, dest, at, o.peak, o.a ?? 0.004, o.d));
  osc.start(at);
  osc.stop(at + (o.a ?? 0.004) + o.d + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: Ctx, dest: AudioNode, at: number, o: { peak: number; a?: number; d: number; type?: BiquadFilterType; f: number; to?: number; q?: number }) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let s = 7;
    for (let i = 0; i < ch.length; i++) { s = (s * 16807) % 2147483647; ch[i] = (s / 2147483647) * 2 - 1; }
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = o.type ?? "bandpass";
  flt.Q.value = o.q ?? 1;
  flt.frequency.setValueAtTime(o.f, at);
  if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, at + (o.a ?? 0.004) + o.d);
  src.connect(flt).connect(env(ctx, dest, at, o.peak, o.a ?? 0.004, o.d));
  src.start(at, Math.random() * 0.5);
  src.stop(at + (o.a ?? 0.004) + o.d + 0.05);
}

// arg: 0..1 for events that have a position (how far the number has rolled, which task, and so on).
export function voice(ctx: Ctx, dest: AudioNode, ev: SoundEvent, arg = 0, at = ctx.currentTime) {
  switch (ev) {
    case "slide": // a soft air movement under the finger
      return noise(ctx, dest, at, { peak: 0.05 + 0.05 * arg, a: 0.03, d: 0.18, f: 500 + 1800 * arg, to: 900 + 2600 * arg, q: 0.8 });
    case "send": // the message leaves: a swoosh and a pop
      noise(ctx, dest, at, { peak: 0.12, a: 0.02, d: 0.32, f: 600, to: 5000, q: 0.7 });
      return tone(ctx, dest, at + 0.06, { f: 520, to: 1040, peak: 0.16, d: 0.12 });
    case "bubble": // the AI bubble appears
      tone(ctx, dest, at, { f: 330, to: 660, peak: 0.1, d: 0.09 });
      return tone(ctx, dest, at + 0.07, { f: 990, peak: 0.05, d: 0.2 });
    case "type": // one keystroke of the typing AI
      return noise(ctx, dest, at, { peak: 0.05, a: 0.001, d: 0.025, type: "highpass", f: 3000 + 1500 * arg, q: 0.5 });
    case "card": // an answer card lands
      return tone(ctx, dest, at, { f: 1300 + 500 * arg, type: "triangle", peak: 0.06, d: 0.06 });
    case "enter": { // a new scene opens: one low tone, its pitch set by the scene
      const f = [110, 98, 131, 82][Math.round(arg * 3)] ?? 110;
      tone(ctx, dest, at, { f, peak: 0.14, a: 0.06, d: 0.9 });
      return tone(ctx, dest, at, { f: f * 2, peak: 0.04, a: 0.06, d: 0.6 });
    }
    case "count": // the big number rolls: ticks that rise with it
      return tone(ctx, dest, at, { f: 900 + 1500 * arg, type: "square", peak: 0.012, d: 0.02 });
    case "fly": // a card flies in
      noise(ctx, dest, at, { peak: 0.06, a: 0.03, d: 0.16, f: 1200, to: 400, q: 1.2 });
      return tone(ctx, dest, at + 0.14, { f: 1760, type: "triangle", peak: 0.04, d: 0.08 });
    case "toggle": // a switch turns on
      noise(ctx, dest, at, { peak: 0.08, a: 0.001, d: 0.02, type: "highpass", f: 2000 });
      return tone(ctx, dest, at + 0.03, { f: 1568, peak: 0.07, d: 0.14 });
    case "frame": // the film strip moves one frame: a projector click
      noise(ctx, dest, at, { peak: 0.07, a: 0.001, d: 0.018, type: "highpass", f: 2500 });
      return tone(ctx, dest, at, { f: 90, peak: 0.08, d: 0.05 });
    case "tile": // a bento tile locks into place
      tone(ctx, dest, at, { f: 220 + 160 * arg, to: 140, peak: 0.16, d: 0.08 });
      return noise(ctx, dest, at, { peak: 0.05, a: 0.001, d: 0.03, f: 1800, q: 2 });
    case "task": { // an agent task is done: a chime that climbs with each task
      const f = 523 * Math.pow(2, [0, 4, 7, 9, 12][Math.round(arg * 4)] / 12);
      tone(ctx, dest, at, { f, peak: 0.07, d: 0.5 });
      return tone(ctx, dest, at, { f: f * 3, peak: 0.015, d: 0.25 });
    }
    case "core": // the glowing core wakes up
      tone(ctx, dest, at, { f: 55, to: 110, peak: 0.16, a: 0.35, d: 1.2 });
      return noise(ctx, dest, at, { peak: 0.04, a: 0.4, d: 0.9, type: "lowpass", f: 300, to: 1200 });
    case "live": // all tasks done
      [0, 4, 7, 12].forEach((s, i) => tone(ctx, dest, at + i * 0.07, { f: 523 * Math.pow(2, s / 12), peak: 0.06, d: 0.6 }));
      return;
    case "strike": // the bad prompt is struck out
      return noise(ctx, dest, at, { peak: 0.08, a: 0.01, d: 0.22, f: 2500, to: 700, q: 3 });
    case "title": // the closing line
      [0, 7, 16].forEach((s) => tone(ctx, dest, at, { f: 220 * Math.pow(2, s / 12), peak: 0.05, a: 0.08, d: 1.4 }));
      return;
  }
}

const KEY = "abk-sound";

// The live player on the page. `log` keeps every event with its time, for recording a demo.
export function createSound(opts: { log?: boolean } = {}) {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch {}
  const last = new Map<string, number>();
  const log: [number, SoundEvent, number][] = [];
  const listeners = new Set<(m: boolean) => void>();

  const unlock = () => {
    if (ctx || typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    out.connect(comp).connect(ctx.destination);
  };
  for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, unlock, { once: true, passive: true });

  return {
    // Plays one event. `gap`: the least time between two of the same kind, so ticks never turn into a buzz.
    play(ev: SoundEvent, arg = 0, gap = 0) {
      const now = performance.now();
      if (gap && now - (last.get(ev) ?? -1e9) < gap) return;
      last.set(ev, now);
      if (opts.log) log.push([Date.now(), ev, arg]);
      if (muted || !ctx || !out) return;
      if (ctx.state === "suspended") void ctx.resume();
      voice(ctx, out, ev, arg);
    },
    get muted() { return muted; },
    setMuted(m: boolean) {
      muted = m;
      try { localStorage.setItem(KEY, m ? "off" : "on"); } catch {}
      if (!m) unlock();
      listeners.forEach((f) => f(m));
    },
    onChange(f: (m: boolean) => void) { listeners.add(f); return () => listeners.delete(f); },
    log,
  };
}
export type Sound = ReturnType<typeof createSound>;
