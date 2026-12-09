/* Progression generator: weighted transitions between scale degrees + advanced color. */
(function (global) {
  'use strict';
  const T = global.Theory;

  // Weights of moving from one scale degree (0 = I) to another.
  const MAJOR_T = {
    0: { 1: 2, 2: 1, 3: 4, 4: 4, 5: 4 },
    1: { 4: 6, 3: 1, 0: 1, 6: 1 },
    2: { 5: 4, 3: 3, 1: 1 },
    3: { 4: 5, 0: 4, 1: 2, 5: 1, 6: 1 },
    4: { 0: 6, 5: 3, 3: 1 },
    5: { 3: 5, 1: 3, 4: 3, 2: 1, 0: 1 },
    6: { 0: 5, 2: 2, 4: 1 },
  };
  const MINOR_T = {
    0: { 2: 2, 3: 4, 4: 2, 5: 4, 6: 4 },
    1: { 4: 5, 0: 1, 6: 1 },
    2: { 5: 3, 3: 3, 6: 3, 0: 1 },
    3: { 0: 3, 4: 3, 6: 3, 5: 1, 1: 1 },
    4: { 0: 5, 5: 3 },
    5: { 6: 4, 3: 3, 2: 2, 0: 2, 4: 1 },
    6: { 2: 4, 0: 4, 5: 2 },
  };
  const START = { 0: 7, 5: 2, 3: 1 };

  // Chords borrowed from the parallel key: [semitones above tonic, quality].
  const BORROWED = {
    major: [[5, 'min'], [8, 'maj'], [10, 'maj'], [3, 'maj']],
    minor: [[5, 'maj'], [7, 'maj'], [1, 'maj'], [10, 'maj']],
  };

  const PROB = { borrowed: 0.2, ext: 0.5, ninth: 0.3, sus: 0.2, secondary: 0.25 };

  function pick(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    if (!total) return null;
    let r = Math.random() * total;
    for (const [k, w] of entries) {
      r -= w;
      if (r <= 0) return +k;
    }
    return +entries[entries.length - 1][0];
  }

  function degreeOf(chord, tonic, scaleKey) {
    return T.SCALES[scaleKey].intervals.indexOf(T.mod12(chord.root - tonic));
  }

  /**
   * opts: { tonic, scale, length, advanced, features: {ext, sus, borrowed, secondary} }
   * fixed: array (length n) of chords to keep, or null for slots to generate.
   */
  function generate(opts, fixed) {
    const { tonic, scale, length: n } = opts;
    const f = opts.advanced ? (opts.features || {}) : {};
    fixed = fixed || [];
    const family = T.SCALES[scale].family;
    const table = family === 'major' ? MAJOR_T : MINOR_T;
    const triads = T.diatonicChords(tonic, scale, false);
    const sevenths = T.diatonicChords(tonic, scale, true);

    // 1) pick scale degrees
    const deg = new Array(n).fill(null);
    for (let i = 0; i < n; i++) if (fixed[i]) deg[i] = degreeOf(fixed[i], tonic, scale);

    for (let i = 0; i < n; i++) {
      if (fixed[i]) continue;
      const prev = i > 0 ? deg[i - 1] : null;
      const base = i === 0 ? START : table[prev != null && prev >= 0 ? prev : 0];
      const w = {};
      for (let d = 0; d < 7; d++) {
        let weight = base[d] || 0;
        if (d === prev) weight = 0;
        if (triads[d].quality === 'dim' || triads[d].quality === 'aug') weight *= 0.3;

        // look ahead to a fixed next chord (or loop back to the first chord)
        const j = i + 1 < n ? i + 1 : 0;
        const target = (fixed[j] || j === 0) ? deg[j] : null;
        if (target != null && target >= 0 && j !== i) {
          weight *= table[d][target] ? 1 + table[d][target] / 3 : 0.3;
          if (d === target) weight = 0;
        }
        if (i === n - 1 && n >= 3) {
          if (d === 4) weight *= 2.5;
          if (d === 3) weight *= 1.5;
          if (d === 0 && deg[0] === 0) weight *= 0.2;
        }
        w[d] = weight;
      }
      deg[i] = pick(w);
      if (deg[i] == null) deg[i] = [0, 3, 4].find((d) => d !== prev);
    }

    // 2) build chords
    const chords = deg.map((d, i) => (fixed[i]
      ? { ...fixed[i] }
      : { root: triads[d].root, quality: triads[d].quality, locked: false }));

    if (!opts.advanced) return chords;

    const sameAsPrev = (c, i) => i > 0 && chords[i - 1].root === c.root;

    for (let i = 0; i < n; i++) {
      if (fixed[i]) continue;
      const d = deg[i];
      let c = chords[i];
      let diatonic = true;

      if (f.borrowed && i > 0 && d !== 0 && Math.random() < PROB.borrowed) {
        const options = BORROWED[family]
          .map(([off, q]) => ({ root: T.mod12(tonic + off), quality: q, locked: false }))
          .filter((b) => !T.isDiatonic(b, tonic, scale) && !sameAsPrev(b, i));
        if (options.length) {
          c = options[Math.floor(Math.random() * options.length)];
          diatonic = false;
        }
      }

      if (f.ext && Math.random() < PROB.ext) {
        if (diatonic) {
          c = { ...c, quality: sevenths[d].quality };
        } else {
          const isDom = T.mod12(c.root - tonic) === 7;
          c = { ...c, quality: c.quality === 'min' ? 'min7' : isDom ? 'dom7' : 'maj7' };
        }
        if (Math.random() < PROB.ninth) {
          const up = { dom7: 'dom9', maj7: 'maj9', min7: 'min9' }[c.quality];
          if (up) c = { ...c, quality: up };
        }
      } else if (f.sus && Math.random() < PROB.sus) {
        const vars = c.quality === 'maj' ? ['sus2', 'sus4', 'add9', 'maj6']
          : c.quality === 'min' ? ['madd9', 'min6', 'sus2', 'sus4'] : [];
        const ok = vars
          .map((q) => ({ ...c, quality: q }))
          .filter((v) => !diatonic || T.isDiatonic(v, tonic, scale));
        if (ok.length) c = ok[Math.floor(Math.random() * ok.length)];
      }
      chords[i] = c;
    }

    if (f.secondary) {
      for (let i = 1; i < n - 1; i++) {
        if (fixed[i]) continue;
        const next = chords[i + 1];
        const nq = T.QUALITIES[next.quality];
        if (next.root === tonic || /dim|m7b5/.test(next.quality) || nq.label.startsWith('Aug')) continue;
        if (Math.random() >= PROB.secondary) continue;
        const sec = {
          root: T.mod12(next.root + 7),
          quality: f.ext && Math.random() < 0.6 ? 'dom7' : 'maj',
          locked: false,
        };
        if (T.isDiatonic(sec, tonic, scale) || sameAsPrev(sec, i)) continue;
        chords[i] = sec;
      }
    }
    return chords;
  }

  /** Regenerate one slot, keeping everything else. Tries to produce a different chord. */
  function reroll(opts, chords, index) {
    const fixed = chords.map((c, j) => (j === index ? null : c));
    const cur = chords[index];
    let result = null;
    for (let tries = 0; tries < 15; tries++) {
      result = generate(opts, fixed);
      const c = result[index];
      if (c.root !== cur.root || c.quality !== cur.quality) break;
    }
    return result;
  }

  global.Generator = { generate, reroll };
})(window);
