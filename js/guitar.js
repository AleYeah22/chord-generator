/* Guitar chord finder + SVG diagram. Works for any chord by searching playable shapes. */
(function (global) {
  'use strict';
  const T = global.Theory;
  const TUNING = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4 (low → high)
  const cache = new Map();

  /**
   * Returns up to `max` fingerings, best first. Each: { frets: [6 × (-1 mute | 0 open | n)], barre: {fret, from, to} | null }
   */
  function fingerings(chord, max = 8) {
    const key = chord.root + ':' + chord.quality;
    if (cache.has(key)) return cache.get(key);

    const intervals = T.QUALITIES[chord.quality].intervals.map((i) => i % 12);
    const pcs = T.chordPcs(chord);
    const root = T.mod12(chord.root);
    const fifth = T.mod12(root + 7);
    // On 4+ note chords the 5th may be left out.
    const required = pcs.length >= 4 && intervals.includes(7) ? pcs.filter((pc) => pc !== fifth) : pcs;

    const results = [];
    for (let start = 0; start <= 10; start++) {
      const lo = Math.max(1, start);
      const hi = start + 3;
      const opts = TUNING.map((open) => {
        const o = [-1];
        if (pcs.includes(T.mod12(open))) o.push(0);
        for (let f = lo; f <= hi; f++) if (pcs.includes(T.mod12(open + f))) o.push(f);
        return o;
      });
      const frets = new Array(6);
      const walk = (s) => {
        if (s === 6) { evaluate(frets.slice()); return; }
        for (const f of opts[s]) { frets[s] = f; walk(s + 1); }
      };
      walk(0);
    }

    function evaluate(fr) {
      const sounding = [];
      fr.forEach((f, s) => { if (f >= 0) sounding.push(s); });
      if (sounding.length < Math.min(4, required.length + 1) || sounding.length < 3) return;
      const notes = sounding.map((s) => TUNING[s] + fr[s]);
      const have = new Set(notes.map(T.mod12));
      if (!required.every((pc) => have.has(pc))) return;

      // mutes: allowed freely on the low side; inner mutes are penalised; no mutes allowed after a sounding run on the top
      const firstSound = sounding[0];
      let innerMutes = 0;
      for (let s = firstSound; s < 6; s++) if (fr[s] < 0) innerMutes++;
      if (innerMutes > 1) return;

      const fretted = sounding.filter((s) => fr[s] > 0);
      const fv = fretted.map((s) => fr[s]);
      const minF = fv.length ? Math.min(...fv) : 0;
      const maxF = fv.length ? Math.max(...fv) : 0;
      if (maxF - minF > 3) return;

      // finger count, with optional barre on the lowest fret
      let barre = null;
      let fingers = fretted.length;
      if (fingers > 4) {
        const atMin = fretted.filter((s) => fr[s] === minF);
        const from = atMin[0];
        // barre must cover from its lowest string to the top string; no open strings under it
        for (let s = from; s < 6; s++) if (fr[s] === 0) return;
        for (let s = from; s < 6; s++) if (fr[s] < 0) return;
        fingers = 1 + fretted.filter((s) => fr[s] > minF).length;
        if (fingers > 4) return;
        barre = { fret: minF, from, to: 5 };
      }

      let score = 0;
      const bassPc = T.mod12(notes[0]);
      if (bassPc !== root) score += 9;
      score += minF > 0 && fretted.length ? minF * 0.9 : 0;
      score += (6 - sounding.length) * 0.7 + innerMutes * 4;
      const opens = sounding.filter((s) => fr[s] === 0).length;
      score -= opens * 0.6;
      if (maxF >= 4) score += opens * 2.5; // open strings mixed with a high hand position are awkward
      score += (maxF - minF) * 0.4;
      if (barre) score += 1.5;
      if (fretted.length === 0) score += 3; // all open: unlikely to be what you want
      // a root that's lower than the 6th string's E stays fine; very high bass is weird
      if (firstSound > 2) score += 2;
      results.push({ frets: fr, barre, score });
    }

    results.sort((a, b) => a.score - b.score);
    const seen = new Set();
    const out = [];
    for (const r of results) {
      const k = r.frets.join(',');
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(r);
      if (out.length >= max) break;
    }
    cache.set(key, out);
    return out;
  }

  /** Render a chord diagram as SVG markup. */
  function diagram(f) {
    const W = 150, H = 170, left = 28, top = 34, sp = 20, fh = 26, nFrets = 5;
    const fretted = f.frets.filter((x) => x > 0);
    const maxF = fretted.length ? Math.max(...fretted) : 0;
    const minF = fretted.length ? Math.min(...fretted) : 0;
    const base = maxF <= 5 ? 1 : minF; // first fret shown
    const parts = [];
    const x = (s) => left + s * sp;
    const y = (fr) => top + (fr - base + 0.5) * fh;

    // nut or position label
    if (base === 1) parts.push(`<rect x="${left - 1}" y="${top - 4}" width="${sp * 5 + 2}" height="5" rx="1" class="g-nut"/>`);
    else parts.push(`<text x="${left - 8}" y="${top + fh * 0.5 + 4}" class="g-pos" text-anchor="end">${base}fr</text>`);
    for (let i = 0; i <= nFrets; i++) parts.push(`<line x1="${left}" x2="${left + sp * 5}" y1="${top + i * fh}" y2="${top + i * fh}" class="g-fret"/>`);
    for (let s = 0; s < 6; s++) parts.push(`<line x1="${x(s)}" x2="${x(s)}" y1="${top}" y2="${top + nFrets * fh}" class="g-string"/>`);

    f.frets.forEach((fr, s) => {
      if (fr < 0) parts.push(`<text x="${x(s)}" y="${top - 10}" class="g-mark" text-anchor="middle">×</text>`);
      else if (fr === 0) parts.push(`<circle cx="${x(s)}" cy="${top - 14}" r="4.5" class="g-open"/>`);
    });
    if (f.barre) {
      parts.push(`<rect x="${x(f.barre.from) - 8}" y="${y(f.barre.fret) - 8}" width="${x(f.barre.to) - x(f.barre.from) + 16}" height="16" rx="8" class="g-dot"/>`);
    }
    f.frets.forEach((fr, s) => {
      if (fr > 0 && !(f.barre && fr === f.barre.fret && s >= f.barre.from)) {
        parts.push(`<circle cx="${x(s)}" cy="${y(fr)}" r="8" class="g-dot"/>`);
      }
    });
    return `<svg viewBox="0 0 ${W} ${H}" class="g-svg" role="img" aria-label="${global.I18n ? global.I18n.t('guitarAria') : 'Guitar chord diagram'}">${parts.join('')}</svg>`;
  }

  /** Tab-style text, e.g. "x32010". Frets ≥10 are separated by dashes. */
  function tab(f) {
    const big = f.frets.some((x) => x >= 10);
    return f.frets.map((x) => (x < 0 ? 'x' : String(x))).join(big ? '-' : '');
  }

  global.Guitar = { fingerings, diagram, tab, TUNING };
})(window);
