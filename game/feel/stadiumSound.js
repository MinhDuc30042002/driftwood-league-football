// Stadium sound, made live with WebAudio: a murmur that swells as the ball nears goal, the roar, the
// groan, the whistle, the thump of a kick. Starts on the first key or click.

// Stadium sound, made live: crowd murmur and roar from filtered noise, whistle and kicks from
// oscillators. Starts on the first key or click (browsers keep audio closed until then).
export function makeStadiumSound() {
  let ac = null;
  let bed = null;
  let bedGain = null;
  let groanGain = null;
  let muted = new URLSearchParams(location.search).has('silent');
  const noiseBuf = (c) => {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  function start() {
    if (ac || muted) return;
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
    bed = ac.createBufferSource();
    bed.buffer = noiseBuf(ac);
    bed.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 0.6;
    bedGain = ac.createGain();
    bedGain.gain.value = 0;
    bed.connect(bp).connect(bedGain).connect(ac.destination);
    const low = ac.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 260;
    groanGain = ac.createGain();
    groanGain.gain.value = 0;
    bp.connect(low).connect(groanGain).connect(ac.destination);
    bed.start();
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, ac.currentTime + dur);
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }
  return {
    start,
    toggle() {
      muted = !muted;
      if (ac) ac[muted ? 'suspend' : 'resume']();
      else start();
      return muted;
    },
    crowd(level, groan) {
      if (!ac) return;
      bedGain.gain.setTargetAtTime(Math.min(0.5, 0.04 + level * 0.3), ac.currentTime, 0.25);
      groanGain.gain.setTargetAtTime(groan * 0.5, ac.currentTime, 0.2);
    },
    whistle(n = 1) {
      for (let i = 0; i < n; i++) setTimeout(() => tone(2300, i === n - 1 ? 0.7 : 0.22, 'square', 0.05, 1.02), i * 320);
    },
    kick(v) {
      tone(110 + v * 40, 0.12, 'sine', 0.25 * v + 0.08, 0.5);
    },
    tackle() {
      tone(180, 0.1, 'triangle', 0.12, 0.6);
    },
    save() {
      tone(140, 0.18, 'sine', 0.3, 0.5);
    },
    post() {
      tone(880, 0.5, 'triangle', 0.12, 0.98);
    },
    roar() {
      if (!ac) return;
      bedGain.gain.cancelScheduledValues(ac.currentTime);
      bedGain.gain.setValueAtTime(0.75, ac.currentTime);
      bedGain.gain.setTargetAtTime(0.18, ac.currentTime + 2.5, 1.2);
    },
  };
}
