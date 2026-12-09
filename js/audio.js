/* Web Audio synth + lookahead scheduler. No samples, works offline. */
(function (global) {
  'use strict';
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const Engine = {
    ctx: null,
    bus: null,
    voices: new Set(),
    timer: null,
    timeouts: [],
    playing: false,

    ensure() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        const ctx = (this.ctx = new AC());
        const master = ctx.createGain();
        master.gain.value = 0.9;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 3;
        comp.attack.value = 0.01;
        comp.release.value = 0.25;
        master.connect(comp);
        comp.connect(ctx.destination);

        const bus = ctx.createGain();
        bus.connect(master);
        const verb = ctx.createConvolver();
        verb.buffer = this._impulse(ctx, 2.4, 3);
        const wet = ctx.createGain();
        wet.gain.value = 0.25;
        bus.connect(verb);
        verb.connect(wet);
        wet.connect(master);
        this.bus = bus;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },

    _impulse(ctx, secs, decay) {
      const len = Math.floor(ctx.sampleRate * secs);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
      return buf;
    },

    /** One soft electric-piano-ish voice; the caller decides when it ends. */
    _voice(midi, t, vel, filterDecay) {
      const ctx = this.ctx;
      const f = mtof(midi);
      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.value = f;
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = f;
      o2.detune.value = 7;
      const o3 = ctx.createOscillator();
      o3.type = 'sine';
      o3.frequency.value = f * 2;
      const g3 = ctx.createGain();
      g3.gain.value = 0.12;

      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 0.7;
      filt.frequency.setValueAtTime(Math.min(9000, f * 10 + 800), t);
      filt.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2.5), t + filterDecay);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.012);
      g.gain.setTargetAtTime(vel * 0.45, t + 0.012, 0.35);

      o1.connect(filt);
      o2.connect(filt);
      o3.connect(g3);
      g3.connect(filt);
      filt.connect(g);
      g.connect(this.bus);

      const oscs = [o1, o2, o3];
      oscs.forEach((o) => o.start(t));
      const v = { oscs, g };
      this.voices.add(v);
      o1.onended = () => { this.voices.delete(v); g.disconnect(); };
      return v;
    },

    /** A note with a fixed length (used by playback). */
    note(midi, t, dur, vel) {
      const v = this._voice(midi, t, vel, Math.max(0.3, dur));
      v.g.gain.setTargetAtTime(0, t + dur, 0.12);
      v.oscs.forEach((o) => o.stop(t + dur + 0.9));
    },

    /** A note that sounds until release() — used for a live MIDI keyboard. */
    hold(midi, vel) {
      this.ensure();
      const v = this._voice(midi, this.ctx.currentTime + 0.005, vel, 1.5);
      v.held = true;
      return v;
    },

    release(v) {
      if (!v || v.released) return;
      v.released = true;
      const now = this.ctx.currentTime;
      try {
        v.g.gain.cancelScheduledValues(now);
        v.g.gain.setValueAtTime(v.g.gain.value, now);
        v.g.gain.setTargetAtTime(0, now, 0.12);
        v.oscs.forEach((o) => o.stop(now + 0.9));
      } catch (e) { /* already stopped */ }
    },

    /** item: { notes: [midi], bass: midi }. */
    playChord(item, t, dur, opts) {
      const notes = item.notes;
      const beat = 60 / opts.bpm;
      if (opts.bass) this.note(item.bass, t, dur * 0.98, 0.22);

      if (opts.pattern === 'pulse') {
        const steps = Math.max(1, Math.round(dur / beat));
        const vel = 0.3 / Math.sqrt(notes.length);
        for (let k = 0; k < steps; k++) {
          const accent = k === 0 ? 1.15 : 0.9;
          notes.forEach((n) => this.note(n, t + k * beat, beat * 0.8, vel * accent));
        }
      } else if (opts.pattern === 'arp') {
        const step = beat / 2;
        const count = Math.max(1, Math.round(dur / step));
        const seq = notes.length > 2 ? notes.concat(notes.slice(1, -1).reverse()) : notes;
        for (let k = 0; k < count; k++) this.note(seq[k % seq.length], t + k * step, step * 1.8, 0.17);
      } else {
        const vel = 0.32 / Math.sqrt(notes.length);
        notes.forEach((n) => this.note(n, t, dur * 0.98, vel));
      }
    },

    audition(item, opts) {
      this.ensure();
      if (!this.playing) this.silence();
      this.playChord(item, this.ctx.currentTime + 0.02, 1.6, { ...opts, pattern: 'block' });
    },

    /**
     * o: { getSequence, getBpm, getBeats, getLoop, getPattern, getBass, onStep(i), onEnd() }
     * Getters are read live, so tempo/edits apply while playing.
     */
    start(o) {
      this.ensure();
      this.stop();
      this.playing = true;
      this.o = o;
      this.idx = 0;
      this.nextTime = this.ctx.currentTime + 0.08;
      this.timer = setInterval(() => this._tick(), 25);
      this._tick();
    },

    _tick() {
      const ctx = this.ctx;
      const o = this.o;
      while (this.playing && this.nextTime < ctx.currentTime + 0.15) {
        const seq = o.getSequence();
        if (this.idx >= seq.length) {
          if (o.getLoop() && seq.length) {
            this.idx = 0;
          } else {
            clearInterval(this.timer);
            this.timer = null;
            this._later(() => { this.playing = false; if (o.onEnd) o.onEnd(); },
              Math.max(0, (this.nextTime - ctx.currentTime) * 1000));
            return;
          }
        }
        const i = this.idx;
        const bpm = o.getBpm();
        const dur = ((seq[i].beats || o.getBeats()) * 60) / bpm; // per-chord length, else the default
        this.playChord(seq[i], this.nextTime, dur, { pattern: o.getPattern(), bpm, bass: o.getBass() });
        this._later(() => { if (o.onStep) o.onStep(i); }, Math.max(0, (this.nextTime - ctx.currentTime) * 1000));
        this.nextTime += dur;
        this.idx++;
      }
    },

    _later(fn, ms) {
      const id = setTimeout(() => {
        this.timeouts = this.timeouts.filter((x) => x !== id);
        fn();
      }, ms);
      this.timeouts.push(id);
    },

    stop() {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      this.timeouts.forEach(clearTimeout);
      this.timeouts = [];
      this.playing = false;
      this.silence();
    },

    silence() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.voices.forEach((v) => {
        if (v.held) return; // live keyboard notes are released by the player
        try {
          v.g.gain.cancelScheduledValues(now);
          v.g.gain.setValueAtTime(v.g.gain.value, now);
          v.g.gain.setTargetAtTime(0, now, 0.03);
          v.oscs.forEach((o) => o.stop(now + 0.25));
        } catch (e) { /* already stopped */ }
      });
    },
  };

  global.AudioEngine = Engine;
})(window);
