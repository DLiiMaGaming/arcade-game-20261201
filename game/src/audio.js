// audio.js — all sounds are synthesized with WebAudio: no audio files,
// no network. Created lazily on the first user gesture.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    // Pickup blip climbs with the combo: the ear hears the multiplier.
    pickup(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone(base, 0.09, 'sine', 0.16, base * 1.6);
    },
    graze() {
      tone(1400, 0.05, 'triangle', 0.1, 1900);
    },
    burst() {
      tone(220, 0.35, 'sawtooth', 0.12, 880);
      tone(440, 0.3, 'sine', 0.1, 1760);
    },
    death() {
      tone(160, 0.5, 'sawtooth', 0.2, 40);
      tone(90, 0.6, 'square', 0.12, 30);
    },
    waveUp() {
      tone(523, 0.1, 'sine', 0.14);
      setTimeout(() => tone(659, 0.1, 'sine', 0.14), 90);
      setTimeout(() => tone(784, 0.16, 'sine', 0.14), 180);
    },
    click() {
      tone(700, 0.05, 'sine', 0.1);
    },
  };
}
