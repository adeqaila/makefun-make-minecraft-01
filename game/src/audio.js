// CANOPY's sounds, made on the spot with WebAudio: no files, no network. A few soft wooden knocks,
// a chime for crystals, a low groan when the tree is hurt, and a warm chord when it wakes. The
// context is created on the first click or key, as browsers require, and M mutes everything.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function unlock() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = 0.2;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, duration, type, volume, delay = 0, slide = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, volume, freq, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(0.05, duration) * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  const sounds = {
    dig() { noise(0.12, 0.55, 900); tone(150, 0.1, 'triangle', 0.12, 0, -40); },
    place() { noise(0.1, 0.4, 600); tone(220, 0.12, 'sine', 0.16, 0.01, 60); },
    jump() { tone(300, 0.14, 'sine', 0.12, 0, 120); },
    land() { noise(0.08, 0.25, 400); },
    crystal() { [660, 880, 1180].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, i * 0.09)); },
    hurt() { tone(180, 0.35, 'sawtooth', 0.13, 0, -70); noise(0.2, 0.3, 500); },
    hit() { noise(0.09, 0.4, 1500); tone(420, 0.08, 'square', 0.06, 0, -200); },
    plant() { tone(520, 0.2, 'sine', 0.1, 0, 220); },
    grow() { [392, 523, 659].forEach((f, i) => tone(f, 0.35, 'sine', 0.1, i * 0.06)); },
    bridge() { [262, 330, 392, 523].forEach((f, i) => tone(f, 0.9, 'triangle', 0.12, i * 0.12)); },
    win() { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 1.4, 'sine', 0.15, i * 0.14)); },
    lose() { [330, 262, 196, 147].forEach((f, i) => tone(f, 1.2, 'triangle', 0.14, i * 0.18)); },
    fire() { noise(0.3, 0.25, 700); },
  };

  return {
    unlock,
    play(name) {
      if (muted) return;
      unlock();
      sounds[name]?.();
    },
    toggle() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
  };
}
