// SKYFORGE sound: every effect is synthesised with WebAudio, so the game ships
// no audio files and makes no network request. Silent until the first gesture.
export function createAudio() {
  let ctx = null;

  function unlock() {
    if (!ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        ctx = new AudioContext();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, seconds, type, gain) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  function noise(seconds, gain, low) {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 1200;
    const amp = ctx.createGain();
    amp.gain.value = gain || 0.12;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
  }

  return {
    unlock,
    blip(freq, seconds) {
      tone(freq, seconds || 0.06, 'triangle', 0.07);
    },
    crack() {
      noise(0.12, 0.14, 2400);
    },
    boom() {
      noise(0.5, 0.25, 320);
      tone(70, 0.4, 'sine', 0.18);
    },
    chime() {
      tone(523, 0.16, 'sine', 0.1);
      setTimeout(() => tone(659, 0.16, 'sine', 0.1), 90);
      setTimeout(() => tone(784, 0.3, 'sine', 0.12), 180);
    },
    whoosh() {
      noise(0.35, 0.1, 900);
      tone(180, 0.3, 'sine', 0.05);
    },
    rumble() {
      noise(0.7, 0.2, 220);
    },
  };
}
