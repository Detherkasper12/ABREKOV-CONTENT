// Sound for the site. Every sound is synthesized with Web Audio: no files, nothing to download.
// The kit is the one Dima picked on the sound board (2026-11-29): deep, short, no melodies. Built from
// four materials: a low "body" (a sine that falls in pitch), filtered "noise" (clicks and air), one
// struck "bell" with inharmonic partials, and a slow "swell" of air with a sub under it.
// Sounds start only after the visitor's first touch or key (browsers block audio before that).

export type SoundEvent =
  // the home story
  | "slide" | "send" | "bubble" | "type" | "card"
  | "enter" | "count" | "fly" | "toggle" | "frame" | "tile" | "task" | "core" | "live"
  | "strike" | "title"
  // the interface, on every page
  | "hover" | "press" | "menuOpen" | "menuClose" | "page" | "success";

type Ctx = BaseAudioContext;
type Out = { dest: AudioNode; wet?: AudioNode };

function env(ctx: Ctx, o: Out, at: number, peak: number, a: number, d: number, room = 0, pan?: [number, number]) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + a);
  g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
  let node: AudioNode = g;
  if (pan && "createStereoPanner" in ctx) {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan[0], at);
    p.pan.linearRampToValueAtTime(pan[1], at + a + d);
    g.connect(p);
    node = p;
  }
  node.connect(o.dest);
  if (room && o.wet) {
    const s = ctx.createGain();
    s.gain.value = room;
    node.connect(s).connect(o.wet);
  }
  return g;
}

type BodyOpts = { peak?: number; a?: number; d?: number; drop?: number; fall?: number; room?: number };
// Sine with a pitch fall: the low "body" of a tap.
function body(ctx: Ctx, o: Out, at: number, f: number, x: BodyOpts = {}) {
  const a = x.a ?? 0.002, d = x.d ?? 0.08;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(f, at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * (x.drop ?? 0.55)), at + a + (x.fall ?? d));
  osc.connect(env(ctx, o, at, x.peak ?? 0.3, a, d, x.room));
  osc.start(at);
  osc.stop(at + a + d + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
type NoiseOpts = { peak?: number; a?: number; d?: number; type?: BiquadFilterType; to?: number; q?: number; room?: number; pan?: [number, number] };
// Filtered noise: clicks, keys, air.
function noise(ctx: Ctx, o: Out, at: number, f: number, x: NoiseOpts = {}) {
  if (!noiseBuf || noiseBuf.sampleRate !== ctx.sampleRate) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    let s = 7;
    for (let i = 0; i < ch.length; i++) { s = (s * 16807) % 2147483647; ch[i] = (s / 2147483647) * 2 - 1; }
  }
  const a = x.a ?? 0.001, d = x.d ?? 0.015;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = x.type ?? "bandpass";
  flt.Q.value = x.q ?? 1.2;
  flt.frequency.setValueAtTime(f, at);
  if (x.to) flt.frequency.exponentialRampToValueAtTime(x.to, at + a + d);
  src.connect(flt).connect(env(ctx, o, at, x.peak ?? 0.08, a, d, x.room, x.pan));
  src.start(at, Math.random() * 0.5);
  src.stop(at + a + d + 0.05);
}

// One struck bell: a deep single "ding", never a melody.
function bell(ctx: Ctx, o: Out, at: number, f: number, peak = 0.12, d = 1.4) {
  for (const [r, g] of [[1, 1], [2.76, 0.32], [5.4, 0.12], [8.93, 0.05]]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = f * r;
    osc.connect(env(ctx, o, at, peak * g, 0.004, d / Math.sqrt(r), 0.8));
    osc.start(at);
    osc.stop(at + d + 0.1);
  }
}

// Slow low air with a sub under it: the "opening".
function swell(ctx: Ctx, o: Out, at: number, x: { len?: number; peak?: number; up?: boolean; rise?: number } = {}) {
  const len = x.len ?? 0.6, up = x.up !== false, rise = x.rise ?? 0.5, peak = x.peak ?? 0.12;
  noise(ctx, o, at, up ? 200 : 1800, { type: "lowpass", q: 0.7, to: up ? 1800 : 200, a: len * rise, d: len * (1 - rise), peak, room: 1 });
  body(ctx, o, at, up ? 45 : 75, { drop: up ? 1.6 : 0.6, fall: len, a: len * 0.4, d: len * 0.7, peak: peak * 2.2 });
}

const jit = (x: number, s: number) => x + (Math.random() * 2 - 1) * s;

// arg: 0..1 for events that have a position (how far the number has rolled, which task, and so on).
export function voice(ctx: Ctx, dest: AudioNode, ev: SoundEvent, arg = 0, at = ctx.currentTime, wet?: AudioNode) {
  const o: Out = { dest, wet };
  switch (ev) {
    // ---- interface ----
    case "hover": // a breath of a click
      return noise(ctx, o, at, 3200, { peak: 0.022, d: 0.01 });
    case "press": // trackpad: a crisp top over a deep body
      noise(ctx, o, at, 3800, { type: "highpass", peak: 0.06, d: 0.006 });
      return body(ctx, o, at + 0.004, 90, { peak: 0.34, d: 0.05, drop: 0.6 });
    case "menuOpen": case "menuClose": { // a short breath of air and a soft low
      const up = ev === "menuOpen";
      swell(ctx, o, at, { len: 0.35, peak: 0.08, up });
      return body(ctx, o, at + 0.02, up ? 120 : 95, { peak: 0.18, d: 0.12 });
    }
    case "page": // a deep sweep from below
      body(ctx, o, at, 35, { drop: 2.6, fall: 0.6, a: 0.3, d: 0.5, peak: 0.4 });
      return noise(ctx, o, at, 150, { type: "lowpass", to: 1200, a: 0.3, d: 0.4, peak: 0.07, room: 1 });
    case "success": // one low bell
      return bell(ctx, o, at, 130, 0.15, 1.8);
    case "type": // a keystroke: a short click with a low body
      noise(ctx, o, at, 2600, { type: "highpass", peak: 0.04, d: 0.004 });
      noise(ctx, o, at, jit(600, 60), { q: 2, peak: 0.06, d: 0.02 });
      return body(ctx, o, at, jit(110, 10), { peak: 0.09, d: 0.02 });
    case "toggle": // a precise latch with a little metal
      noise(ctx, o, at, 5200, { type: "highpass", peak: 0.05, d: 0.004 });
      body(ctx, o, at, 1150, { peak: 0.03, d: 0.03, drop: 0.98 });
      return body(ctx, o, at, 130, { peak: 0.3, d: 0.05 });

    // ---- the home story ----
    case "slide": // the slider under the finger: barely there until Dima picks its sound
      return noise(ctx, o, at, 300 + 1200 * arg, { type: "lowpass", peak: 0.025 + 0.03 * arg, a: 0.03, d: 0.15, q: 0.6 });
    case "send": // the message leaves: the trackpad press, deeper, with a tail
      noise(ctx, o, at, 3800, { type: "highpass", peak: 0.07, d: 0.006 });
      return body(ctx, o, at + 0.004, 70, { peak: 0.5, d: 0.3, drop: 0.6, room: 0.8 });
    case "bubble": // the AI bubble appears: a soft press
      return body(ctx, o, at, 110, { peak: 0.22, d: 0.07, drop: 0.6 });
    case "card": // an answer card lands: a quiet trackpad tick
      noise(ctx, o, at, 3600, { type: "highpass", peak: 0.03, d: 0.005 });
      return body(ctx, o, at, 100 + 30 * arg, { peak: 0.2, d: 0.05, drop: 0.6 });
    case "enter": // a new scene opens: air rises and the scene unfolds
      return swell(ctx, o, at, { len: 1.0, peak: 0.12, rise: 0.6 });
    case "count": // the big number rolls: very quiet low ticks
      return body(ctx, o, at, 180 + 120 * arg, { peak: 0.05, d: 0.02, drop: 0.8 });
    case "fly": // a card flies in: a short breath
      return noise(ctx, o, at, 500, { type: "lowpass", to: 1500, a: 0.04, d: 0.12, peak: 0.05 });
    case "frame": // the film strip moves one frame: a key click
      noise(ctx, o, at, 2600, { type: "highpass", peak: 0.035, d: 0.004 });
      return body(ctx, o, at, 95, { peak: 0.08, d: 0.03 });
    case "tile": // a bento tile locks into place
      noise(ctx, o, at, 3800, { type: "highpass", peak: 0.04, d: 0.005 });
      return body(ctx, o, at, 85 + 40 * arg, { peak: 0.3, d: 0.05, drop: 0.6 });
    case "task": // an agent task is done: a latch, a little higher each time
      noise(ctx, o, at, 5200, { type: "highpass", peak: 0.04, d: 0.004 });
      return body(ctx, o, at, 120 + 30 * arg, { peak: 0.25, d: 0.05 });
    case "core": // the glowing core wakes up
      return swell(ctx, o, at, { len: 1.4, peak: 0.13, rise: 0.5 });
    case "live": // all tasks done: one deep bell
      return bell(ctx, o, at, 98, 0.13, 2.2);
    case "strike": // the bad prompt is struck out
      return noise(ctx, o, at, 2500, { to: 700, a: 0.01, d: 0.22, q: 3, peak: 0.06 });
    case "title": // the closing line
      return bell(ctx, o, at, 130, 0.12, 2.0);
  }
}

const KEY = "abk-sound";
const PREVIEW = "abk-sound-preview";

// The live player. `log` keeps every event with its time, for recording a demo.
export function createSound(opts: { log?: boolean } = {}) {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let wet: GainNode | null = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch {}
  const last = new Map<string, number>();
  const log: [number, SoundEvent, number][] = [];
  const listeners = new Set<(m: boolean) => void>();

  const unlock = () => {
    if (ctx || typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.85;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    // A small dark room, so the deep sounds have a tail.
    const ir = ctx.createBuffer(2, ctx.sampleRate * 1.4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.5); }
    const conv = ctx.createConvolver();
    conv.buffer = ir;
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 2400;
    wet = ctx.createGain();
    wet.gain.value = 0.16;
    wet.connect(conv).connect(dark).connect(comp);
    out.connect(comp).connect(ctx.destination);
  };
  if (typeof window !== "undefined") for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, unlock, { once: true, passive: true });

  return {
    // Plays one event. `gap`: the least time between two of the same kind, so ticks never turn into a buzz.
    play(ev: SoundEvent, arg = 0, gap = 0) {
      const now = performance.now();
      if (gap && now - (last.get(ev) ?? -1e9) < gap) return;
      last.set(ev, now);
      if (opts.log) log.push([Date.now(), ev, arg]);
      if (muted || !ctx || !out) return;
      if (ctx.state === "suspended") void ctx.resume();
      voice(ctx, out, ev, arg, ctx.currentTime + 0.005, wet ?? undefined);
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

// Sound is in preview until Dima approves it for everyone: /?sound=1 turns it on in this browser
// (for every page, remembered), /?sound=0 turns it off again.
export function soundEnabled(): boolean {
  try {
    const v = new URLSearchParams(location.search).get("sound");
    if (v === "1" || v === "log") localStorage.setItem(PREVIEW, "1");
    if (v === "0") localStorage.removeItem(PREVIEW);
    return localStorage.getItem(PREVIEW) === "1";
  } catch {
    return false;
  }
}

// One player for the whole site, shared by the story and the interface.
let shared: Sound | null = null;
export function siteSound(): Sound | null {
  if (typeof window === "undefined" || !soundEnabled()) return null;
  if (!shared) shared = createSound({ log: new URLSearchParams(location.search).get("sound") === "log" });
  return shared;
}
