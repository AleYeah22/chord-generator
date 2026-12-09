/* Minimal Standard MIDI File (type 0) writer. */
(function (global) {
  'use strict';
  const PPQ = 480;

  function vlq(n) {
    const out = [n & 0x7f];
    while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
    return out;
  }
  const u32 = (n) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  const ascii = (s) => Array.from(s).map((c) => c.charCodeAt(0) & 0x7f);

  /** items: [{ notes, bass }] */
  function build(items, { bpm, beats, bass, name }) {
    const events = [];
    let start = 0;
    items.forEach((it) => {
      const len = Math.round((it.beats || beats) * PPQ);
      const notes = bass ? [it.bass, ...it.notes] : it.notes;
      notes.forEach((n) => {
        events.push({ tick: start, order: 1, bytes: [0x90, n, 90] });
        events.push({ tick: start + len, order: 0, bytes: [0x80, n, 0] });
      });
      start += len;
    });
    events.sort((a, b) => a.tick - b.tick || a.order - b.order);

    const title = ascii(name || 'Chord progression');
    const mpqn = Math.round(60000000 / bpm);
    const track = [
      0x00, 0xff, 0x03, ...vlq(title.length), ...title,
      0x00, 0xff, 0x51, 0x03, (mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff,
      0x00, 0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08,
    ];
    let last = 0;
    for (const e of events) {
      track.push(...vlq(e.tick - last), ...e.bytes);
      last = e.tick;
    }
    track.push(0x00, 0xff, 0x2f, 0x00);

    const header = [...ascii('MThd'), ...u32(6), 0x00, 0x00, 0x00, 0x01, (PPQ >> 8) & 0xff, PPQ & 0xff];
    return new Uint8Array([...header, ...ascii('MTrk'), ...u32(track.length), ...track]);
  }

  function download(items, opts, filename) {
    const blob = new Blob([build(items, opts)], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  global.MidiExport = { build, download };
})(window);
