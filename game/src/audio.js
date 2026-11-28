// All sound is synthesized with WebAudio: no audio files, no network. A tiny
// step sequencer plays a cheerful plucked loop, and one-shot effects cover the
// gobble, the jump, pickups, hits and the win/lose stingers.

const MUSIC = {
  bpm: 132,
  // A bouncy banjo-ish line (MIDI notes) over a simple bass.
  lead: [76, 0, 79, 81, 0, 79, 76, 0, 74, 0, 76, 79, 81, 79, 76, 0],
  bass: [48, 0, 0, 55, 0, 0, 48, 0, 0, 0, 55, 0, 0, 53, 0, 0],
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let step = 0;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch (err) {
      return false;
    }
  }

  /** Unlock audio on a user gesture; call from any start/jump handler. */
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    startMusic();
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function startMusic() {
    if (musicTimer || !ctx) return;
    const stepDur = 60 / MUSIC.bpm / 2; // eighth notes
    musicTimer = window.setInterval(() => {
      if (muted || !ctx || ctx.state !== 'running') return;
      const lead = MUSIC.lead[step % MUSIC.lead.length];
      const bass = MUSIC.bass[step % MUSIC.bass.length];
      if (lead) tone(midiToFreq(lead), stepDur * 0.9, 'triangle', 0.10);
      if (bass) tone(midiToFreq(bass), stepDur * 1.8, 'sine', 0.14);
      step += 1;
    }, stepDur * 1000);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    /** Two-note gobble when the turkey jumps. */
    gobble() {
      tone(620, 0.07, 'square', 0.10, 0, 520);
      tone(760, 0.09, 'square', 0.10, 0.07, 640);
    },
    /** Bright ding for a corn cob. */
    corn() {
      tone(880, 0.10, 'sine', 0.16);
      tone(1318, 0.14, 'sine', 0.14, 0.06);
    },
    /** Little arpeggio for a pumpkin (and a life back). */
    pumpkin() {
      [660, 830, 990, 1320].forEach((f, i) => tone(f, 0.12, 'triangle', 0.14, i * 0.06));
    },
    /** Low thud plus feathers when the turkey is hit. */
    hit() {
      tone(140, 0.22, 'sawtooth', 0.20, 0, 60);
      noiseBurst(0.18, 0.22);
    },
    /** Whistle as the farmer throws a knife. */
    whistle() {
      tone(1800, 0.35, 'sine', 0.07, 0, 900);
    },
    /** The farmer's shout when he grabs at the turkey. */
    shout() {
      tone(220, 0.18, 'sawtooth', 0.16, 0, 180);
      tone(180, 0.22, 'sawtooth', 0.16, 0.12, 140);
    },
    /** Sad slide for being caught. */
    caught() {
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.28, 'triangle', 0.16, i * 0.22));
    },
    /** Happy fanfare for escaping to the woods. */
    escaped() {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.11));
    },
  };
}
