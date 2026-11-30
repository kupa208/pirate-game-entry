// Blacktide — every sound is synthesized with WebAudio: no audio
// files ship with the game. Cannon fire is a noise burst through a low
// filter plus a low thump; coins are two bright sine blips; the sea and
// the wind are looped filtered noise whose gain follows the weather.
export function createAudio() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let started = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      // A looping wind bed: brown-ish noise through a lowpass, quiet.
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      source.connect(filter).connect(windGain).connect(master);
      source.start();
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  function resume() {
    if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function noiseBurst(duration, filterFreq, gainValue, when = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const length = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(t);
  }

  function tone(freq, duration, type, gainValue, when = 0, slideTo = null) {
    if (!ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  return {
    unlock() {
      resume();
    },
    setWind(strength) {
      if (windGain && ctx) windGain.gain.setTargetAtTime(0.02 + strength * 0.05, ctx.currentTime, 0.4);
    },
    cannon() {
      noiseBurst(0.5, 900, 0.55);
      tone(70, 0.35, 'sine', 0.5, 0, 38);
    },
    distantCannon() {
      noiseBurst(0.4, 420, 0.18);
      tone(60, 0.3, 'sine', 0.16, 0, 34);
    },
    splash() {
      noiseBurst(0.35, 1400, 0.22);
    },
    coin() {
      tone(988, 0.09, 'sine', 0.28);
      tone(1319, 0.14, 'sine', 0.24, 0.08);
    },
    chest() {
      tone(523, 0.1, 'triangle', 0.3);
      tone(659, 0.1, 'triangle', 0.3, 0.09);
      tone(784, 0.22, 'triangle', 0.32, 0.18);
    },
    hit() {
      noiseBurst(0.22, 700, 0.4);
      tone(120, 0.18, 'square', 0.18, 0, 70);
    },
    creak() {
      tone(180, 0.4, 'sawtooth', 0.05, 0, 120);
    },
    repair() {
      tone(392, 0.12, 'triangle', 0.25);
      tone(523, 0.18, 'triangle', 0.25, 0.1);
    },
    victory() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.3, i * 0.14));
    },
    defeat() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.25, i * 0.18));
    },
    started() {
      return started;
    },
  };
}
