/** All sound is synthesised, so there are no files to download. */
export function createAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode, rainGain: GainNode, rainFilter: BiquadFilterNode, noise: AudioBuffer;
  let volume = 0.8;

  const burst = (freq: number, type: BiquadFilterType, gain: number, attack: number, length: number) => {
    if (!ctx) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = noise;
    src.loop = true;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random());
    src.stop(t + length);
  };
  const tone = (from: number, to: number, type: OscillatorType, gain: number, length: number, delay = 0) => {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + length);
  };

  return {
    /** Must be called from a tap or click. */
    start() {
      if (ctx) return void ctx.resume();
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 2600;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0.09;
      src.connect(rainFilter).connect(rainGain).connect(master);
      src.start();
    },
    pause: () => void ctx?.suspend(),
    setVolume(v: number) {
      volume = v;
      if (ctx) master.gain.value = v;
    },
    setIndoors(inside: boolean) {
      if (!ctx) return;
      rainFilter.frequency.setTargetAtTime(inside ? 500 : 2600, ctx.currentTime, 0.3);
      rainGain.gain.setTargetAtTime(inside ? 0.05 : 0.09, ctx.currentTime, 0.3);
    },
    step: () => burst(900, 'lowpass', 0.16, 0.005, 0.12),
    thunder: () => burst(140, 'lowpass', 0.9, 0.15, 2.8),
    locked: () => { tone(120, 80, 'square', 0.08, 0.12); tone(110, 70, 'square', 0.08, 0.12, 0.16); },
    pickup: () => { tone(660, 660, 'sine', 0.15, 0.35); tone(990, 990, 'sine', 0.12, 0.5, 0.1); },
    paper: () => burst(3500, 'highpass', 0.08, 0.02, 0.25),
    creak: () => { tone(90, 55, 'sawtooth', 0.09, 1.6); tone(137, 80, 'sawtooth', 0.04, 1.4, 0.2); },
    sting: () => { tone(55, 52, 'sawtooth', 0.2, 3); tone(233, 220, 'triangle', 0.1, 2.5); tone(247, 233, 'triangle', 0.1, 2.5); },
  };
}
export type Audio = ReturnType<typeof createAudio>;
