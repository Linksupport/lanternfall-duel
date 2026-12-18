let ctx = null;
let muted = false;
let noiseBuf = null;

function ready() {
  if (muted) return null;
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!ctx) ctx = new Ctor();
    if (ctx.state === "suspended") {
      const resuming = ctx.resume();
      if (resuming && resuming.catch) resuming.catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

function tone(c, freq, dur, delay = 0, type = "sine", vol = 0.06, endFreq = 0) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  const t = c.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(c, dur, vol, freq, delay = 0, endFreq = 0) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      smooth = (smooth + 0.04 * white) / 1.04;
      data[i] = white * 0.7 + smooth * 3;
    }
  }
  const src = c.createBufferSource();
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  const t = c.currentTime + delay;
  src.buffer = noiseBuf;
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(Math.max(40, freq), t);
  if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function melody(c, notes, step, dur, type, vol) {
  notes.forEach((f, i) => tone(c, f, dur, i * step, type, vol));
}

const audio = {
  get muted() {
    return muted;
  },
  unlock() {
    return !!ready();
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  setMuted(value) {
    muted = !!value;
    return muted;
  },
  draw() {
    const c = ready();
    if (!c) return;
    noise(c, 0.14, 0.05, 1200, 0, 2600);
    tone(c, 740, 0.09, 0.05, "triangle", 0.03, 980);
  },
  play() {
    const c = ready();
    if (!c) return;
    noise(c, 0.12, 0.07, 500, 0, 180);
    tone(c, 196, 0.16, 0, "triangle", 0.07, 98);
    tone(c, 660, 0.09, 0.04, "sine", 0.04, 880);
  },
  hit() {
    const c = ready();
    if (!c) return;
    noise(c, 0.16, 0.14, 1800, 0, 420);
    tone(c, 150, 0.2, 0, "square", 0.045, 60);
    tone(c, 340, 0.08, 0.01, "sawtooth", 0.03, 140);
  },
  heal() {
    const c = ready();
    if (!c) return;
    melody(c, [523.25, 659.25, 783.99, 1046.5], 0.08, 0.28, "sine", 0.055);
  },
  win() {
    const c = ready();
    if (!c) return;
    melody(c, [523.25, 659.25, 783.99, 1046.5, 1318.51], 0.11, 0.32, "triangle", 0.065);
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(c, f, 0.5, 0.62, "sine", 0.035));
    tone(c, 1567.98, 0.55, 0.7, "sine", 0.03);
  },
  lose() {
    const c = ready();
    if (!c) return;
    [392, 329.63, 261.63, 220, 174.61, 130.81].forEach((f, i) =>
      tone(c, f, 0.42, i * 0.15, "triangle", 0.06, f * 0.96)
    );
    tone(c, 65.41, 0.85, 0.55, "sine", 0.07, 43.65);
  },
};

export default audio;
export { audio };
