/* Music theory core: notes, scales, chord qualities, roman numerals, voicing. */
(function (global) {
  'use strict';

  const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const KEY_LABELS = ['C', 'C♯ / D♭', 'D', 'E♭', 'E', 'F', 'F♯ / G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

  // family: which transition table the generator uses.
  // parentOffset: distance from the relative major, used to decide sharp/flat spelling.
  const SCALES = {
    major:            { name: 'Major',             intervals: [0, 2, 4, 5, 7, 9, 11], family: 'major', parentOffset: 0,  advanced: false },
    minor:            { name: 'Minor',             intervals: [0, 2, 3, 5, 7, 8, 10], family: 'minor', parentOffset: 9,  advanced: false },
    dorian:           { name: 'Dorian',            intervals: [0, 2, 3, 5, 7, 9, 10], family: 'minor', parentOffset: 2,  advanced: true },
    phrygian:         { name: 'Phrygian',          intervals: [0, 1, 3, 5, 7, 8, 10], family: 'minor', parentOffset: 4,  advanced: true },
    lydian:           { name: 'Lydian',            intervals: [0, 2, 4, 6, 7, 9, 11], family: 'major', parentOffset: 5,  advanced: true },
    mixolydian:       { name: 'Mixolydian',        intervals: [0, 2, 4, 5, 7, 9, 10], family: 'major', parentOffset: 7,  advanced: true },
    locrian:          { name: 'Locrian',           intervals: [0, 1, 3, 5, 6, 8, 10], family: 'minor', parentOffset: 11, advanced: true },
    harmonicMinor:    { name: 'Harmonic Minor',    intervals: [0, 2, 3, 5, 7, 8, 11], family: 'minor', parentOffset: 9,  advanced: true },
    melodicMinor:     { name: 'Melodic Minor',     intervals: [0, 2, 3, 5, 7, 9, 11], family: 'minor', parentOffset: 9,  advanced: true },
    phrygianDominant: { name: 'Phrygian Dominant', intervals: [0, 1, 4, 5, 7, 8, 10], family: 'minor', parentOffset: 4,  advanced: true },
  };

  // minor: true → lowercase roman numeral. roman: suffix appended to the numeral.
  const QUALITIES = {
    maj:      { label: 'Major',            suffix: '',        roman: '',       intervals: [0, 4, 7] },
    min:      { label: 'Minor',            suffix: 'm',       roman: '',       intervals: [0, 3, 7],      minor: true },
    dim:      { label: 'Diminished',       suffix: '°',       roman: '°',      intervals: [0, 3, 6],      minor: true },
    aug:      { label: 'Augmented',        suffix: '+',       roman: '+',      intervals: [0, 4, 8] },
    sus2:     { label: 'Sus2',             suffix: 'sus2',    roman: 'sus2',   intervals: [0, 2, 7] },
    sus4:     { label: 'Sus4',             suffix: 'sus4',    roman: 'sus4',   intervals: [0, 5, 7] },
    maj6:     { label: 'Major 6',          suffix: '6',       roman: '6',      intervals: [0, 4, 7, 9] },
    min6:     { label: 'Minor 6',          suffix: 'm6',      roman: '6',      intervals: [0, 3, 7, 9],   minor: true },
    add9:     { label: 'Add9',             suffix: 'add9',    roman: 'add9',   intervals: [0, 4, 7, 14] },
    madd9:    { label: 'Minor add9',       suffix: 'm(add9)', roman: 'add9',   intervals: [0, 3, 7, 14],  minor: true },
    dom7:     { label: 'Dominant 7',       suffix: '7',       roman: '7',      intervals: [0, 4, 7, 10] },
    maj7:     { label: 'Major 7',          suffix: 'maj7',    roman: 'maj7',   intervals: [0, 4, 7, 11] },
    min7:     { label: 'Minor 7',          suffix: 'm7',      roman: '7',      intervals: [0, 3, 7, 10],  minor: true },
    m7b5:     { label: 'Half-diminished',  suffix: 'm7♭5',    roman: 'ø7',     intervals: [0, 3, 6, 10],  minor: true },
    dim7:     { label: 'Diminished 7',     suffix: '°7',      roman: '°7',     intervals: [0, 3, 6, 9],   minor: true },
    mMaj7:    { label: 'Minor-major 7',    suffix: 'm(maj7)', roman: '(maj7)', intervals: [0, 3, 7, 11],  minor: true },
    augMaj7:  { label: 'Augmented major 7', suffix: 'maj7♯5', roman: '+maj7',  intervals: [0, 4, 8, 11] },
    dom7sus4: { label: '7sus4',            suffix: '7sus4',   roman: '7sus4',  intervals: [0, 5, 7, 10] },
    dom9:     { label: 'Dominant 9',       suffix: '9',       roman: '9',      intervals: [0, 4, 7, 10, 14] },
    maj9:     { label: 'Major 9',          suffix: 'maj9',    roman: 'maj9',   intervals: [0, 4, 7, 11, 14] },
    min9:     { label: 'Minor 9',          suffix: 'm9',      roman: '9',      intervals: [0, 3, 7, 10, 14],  minor: true },
  };

  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const CHROMATIC_ROMAN = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];
  const TRIAD_KEYS = ['maj', 'min', 'dim', 'aug'];
  const SEVENTH_KEYS = ['dom7', 'maj7', 'min7', 'm7b5', 'dim7', 'mMaj7', 'augMaj7'];

  const mod12 = (n) => ((n % 12) + 12) % 12;

  function useFlats(tonic, scaleKey) {
    const parent = mod12(tonic - SCALES[scaleKey].parentOffset);
    return [5, 10, 3, 8, 1].includes(parent); // F, B♭, E♭, A♭, D♭ parents
  }

  function noteName(pc, flats) {
    return (flats ? FLAT_NAMES : SHARP_NAMES)[mod12(pc)];
  }

  /** "C Major" / "C mayor" in the page language; plain = always English (used for file names). */
  function keyName(tonic, scaleKey, plain) {
    const name = SCALES[scaleKey].name;
    const scale = !plain && global.I18n ? global.I18n.scaleInKey(scaleKey, name) : name;
    return noteName(tonic, useFlats(tonic, scaleKey)) + ' ' + scale;
  }

  function chordName(chord, flats) {
    return noteName(chord.root, flats) + QUALITIES[chord.quality].suffix;
  }

  function chordPcs(chord) {
    const out = [];
    for (const i of QUALITIES[chord.quality].intervals) {
      const pc = mod12(chord.root + i);
      if (!out.includes(pc)) out.push(pc);
    }
    return out;
  }

  function scalePcs(tonic, scaleKey) {
    return SCALES[scaleKey].intervals.map((i) => mod12(tonic + i));
  }

  function isDiatonic(chord, tonic, scaleKey) {
    const s = scalePcs(tonic, scaleKey);
    return chordPcs(chord).every((pc) => s.includes(pc));
  }

  function identify(rel, keys) {
    for (const k of keys) {
      const iv = QUALITIES[k].intervals;
      if (iv.length === rel.length && iv.every((x, j) => x === rel[j])) return k;
    }
    return null;
  }

  /** Chords built by stacking thirds on each scale degree. */
  function diatonicChords(tonic, scaleKey, sevenths) {
    const sc = SCALES[scaleKey].intervals;
    const steps = sevenths ? [0, 2, 4, 6] : [0, 2, 4];
    const out = [];
    for (let d = 0; d < 7; d++) {
      const rel = steps.map((s) => {
        const k = d + s;
        return sc[k % 7] + (k >= 7 ? 12 : 0) - sc[d];
      });
      const q = identify(rel, sevenths ? SEVENTH_KEYS : TRIAD_KEYS)
        || identify(rel.slice(0, 3), TRIAD_KEYS) || 'maj';
      out.push({ degree: d, root: mod12(tonic + sc[d]), quality: q });
    }
    return out;
  }

  /** Roman numeral without quality suffix (e.g. "♭VI", "ii"). */
  function romanBase(chord, tonic, scaleKey) {
    const offset = mod12(chord.root - tonic);
    const idx = SCALES[scaleKey].intervals.indexOf(offset);
    const base = idx >= 0 ? ROMAN[idx] : CHROMATIC_ROMAN[offset];
    return QUALITIES[chord.quality].minor ? base.toLowerCase() : base;
  }

  function romanFor(chord, tonic, scaleKey) {
    return romanBase(chord, tonic, scaleKey) + QUALITIES[chord.quality].roman;
  }

  /**
   * Pick an inversion/octave close to the previous voicing (smooth voice leading),
   * kept in a comfortable mid register. Returns ascending MIDI notes.
   */
  function voicing(chord, prev) {
    let pcs = QUALITIES[chord.quality].intervals.map((i) => mod12(chord.root + i));
    if (pcs.length >= 5) pcs = pcs.filter((_, j) => j !== 2); // drop the 5th on 9th chords
    pcs = pcs.filter((pc, j) => pcs.indexOf(pc) === j);

    const cands = [];
    for (let inv = 0; inv < pcs.length; inv++) {
      const order = pcs.slice(inv).concat(pcs.slice(0, inv));
      for (let base = 48; base <= 60; base += 12) {
        const notes = [base + order[0]];
        for (let j = 1; j < order.length; j++) {
          let n = 12 * Math.floor(notes[j - 1] / 12) + order[j];
          while (n <= notes[j - 1]) n += 12;
          notes.push(n);
        }
        if (notes[0] >= 52 && notes[notes.length - 1] <= 79) cands.push({ notes, inv });
      }
    }
    if (!cands.length) {
      const notes = [60 + pcs[0]];
      for (let j = 1; j < pcs.length; j++) {
        let n = 12 * Math.floor(notes[j - 1] / 12) + pcs[j];
        while (n <= notes[j - 1]) n += 12;
        notes.push(n);
      }
      return notes;
    }

    let best = null;
    let bestScore = Infinity;
    for (const c of cands) {
      const avg = c.notes.reduce((a, b) => a + b, 0) / c.notes.length;
      let score;
      if (prev && prev.length) {
        const fwd = c.notes.reduce((s, n) => s + Math.min(...prev.map((p) => Math.abs(p - n))), 0);
        const back = prev.reduce((s, p) => s + Math.min(...c.notes.map((n) => Math.abs(n - p))), 0);
        score = fwd + back * 0.5 + Math.abs(avg - 64) * 0.4;
      } else {
        score = Math.abs(avg - 64) + c.inv * 2;
      }
      if (score < bestScore) { bestScore = score; best = c; }
    }
    return best.notes;
  }

  function bassNote(chord) {
    return 36 + mod12(chord.root); // C2–B2
  }

  global.Theory = {
    SCALES, QUALITIES, KEY_LABELS, mod12,
    useFlats, noteName, keyName, chordName, chordPcs, scalePcs, isDiatonic,
    diatonicChords, romanBase, romanFor, voicing, bassNote,
  };
})(window);
