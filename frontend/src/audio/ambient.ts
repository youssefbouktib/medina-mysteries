/**
 * Ambient medina soundscape generated in code with the Web Audio API (no audio files):
 * - a soft filtered-noise "murmur" (distant crowd / wind in the derbs), slowly swelling,
 * - a low drone on two detuned oscillators,
 * - now and then a plucked note from a Hijaz-like scale (oud-ish, Karplus-Strong-free: a decaying triangle).
 * Muted by default; starts only after a user gesture (browser autoplay rules).
 */
type Ctx = AudioContext;

const HIJAZ = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63, 293.66]; // D Eb F# G A Bb C D

class Ambience {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  playing = false;

  private ensure(): Ctx | null {
    if (this.ctx) return this.ctx;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // murmur: looping 4 s of brown noise through a band-pass, gain wobbling with an LFO
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 420;
    band.Q.value = 0.6;
    const murmur = ctx.createGain();
    murmur.gain.value = 0.32;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain).connect(murmur.gain);
    noise.connect(band).connect(murmur).connect(master);
    noise.start();
    lfo.start();

    // drone
    const drone = ctx.createGain();
    drone.gain.value = 0.05;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 500;
    [73.42, 73.9, 110].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(lp);
      o.start();
    });
    lp.connect(drone).connect(master);

    this.ctx = ctx;
    this.master = master;
    return ctx;
  }

  private pluck(freq: number, when: number, vol = 0.09) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, when + 1.6);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(2400, when);
    f.frequency.exponentialRampToValueAtTime(400, when + 1.2);
    o.connect(f).connect(g).connect(this.master!);
    o.start(when);
    o.stop(when + 1.7);
  }

  private phrase = () => {
    if (!this.ctx || !this.playing) return;
    const t = this.ctx.currentTime + 0.05;
    let idx = Math.floor(Math.random() * 4) + 2;
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      idx = Math.max(0, Math.min(HIJAZ.length - 1, idx + (Math.random() < 0.5 ? -1 : 1)));
      this.pluck(HIJAZ[idx], t + i * (0.28 + Math.random() * 0.2), 0.06);
    }
    this.timer = window.setTimeout(this.phrase, 5000 + Math.random() * 7000);
  };

  start() {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    void ctx.resume();
    this.playing = true;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.5);
    if (this.timer === null) this.timer = window.setTimeout(this.phrase, 1500);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
    }
  }

  /** Short rising arpeggio for "New clue!" (only when sound is on). */
  chime() {
    if (!this.playing || !this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    [293.66, 369.99, 440, 587.33].forEach((f, i) => this.pluck(f, t + i * 0.09, 0.12));
  }
}

export const ambience = new Ambience();
