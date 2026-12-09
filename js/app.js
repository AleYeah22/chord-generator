/* App state, UI wiring, editing, locking. */
(function () {
  'use strict';
  const T = window.Theory;
  const G = window.Generator;
  const A = window.AudioEngine;
  const M = window.MidiExport;

  const Gt = window.Guitar;
  const I = window.I18n;
  const t = (key, vars, fallback) => I.t(key, vars, fallback);

  const STORE = 'chordgen.v1';
  const SAVES_STORE = 'chordgen.saves.v1';
  const DEFAULTS = {
    key: 'random', scale: 'major', advanced: false, length: 4,
    bpm: 90, beats: 4, loop: true, pattern: 'block', bass: true,
    features: { ext: true, sus: true, borrowed: true, secondary: true },
    midiChords: true, midiSevenths: false,
    guitarAlt: {}, // preferred guitar shape per chord, e.g. { "0:maj": 1 }
  };

  const ICONS = {
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    unlock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>',
    dice: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" stroke="none"/></svg>',
    load: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M12 20V8M7 13l5-5 5 5M5 4h14"/></svg>',
    piano: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M12 5v14M16 5v14"/><path d="M6.5 5v7M10.5 5v7M14.5 5v7M18.5 5v7" stroke-width="3"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    keySel: $('keySel'), scaleSel: $('scaleSel'), lengthSel: $('lengthSel'), advToggle: $('advToggle'),
    advPanel: $('advPanel'), genBtn: $('genBtn'), cards: $('cards'), keyDisplay: $('keyDisplay'),
    playBtn: $('playBtn'), playLabel: $('playLabel'), bpm: $('bpm'), bpmVal: $('bpmVal'),
    beatsSel: $('beatsSel'), patternSel: $('patternSel'), loopToggle: $('loopToggle'), bassToggle: $('bassToggle'),
    totalLen: $('totalLen'),
    copyBtn: $('copyBtn'), midiBtn: $('midiBtn'), toast: $('toast'), toastMsg: $('toastMsg'), toastUndo: $('toastUndo'),
    guitar: $('guitar'), gName: $('gName'), gTab: $('gTab'), gDiagram: $('gDiagram'),
    gPrev: $('gPrev'), gNext: $('gNext'), gCount: $('gCount'),
    midiConnect: $('midiConnect'), midiConnectLabel: $('midiConnectLabel'), midiStatus: $('midiStatus'),
    midiOpts: $('midiOpts'), midiChordsToggle: $('midiChordsToggle'), midiSevenths: $('midiSevenths'),
    midiSeventhsWrap: $('midiSeventhsWrap'), midiHint: $('midiHint'), midiNow: $('midiNow'),
    saveForm: $('saveForm'), saveName: $('saveName'), savesList: $('savesList'),
    featExt: $('featExt'), featSus: $('featSus'), featBorrowed: $('featBorrowed'), featSecondary: $('featSecondary'),
    editor: $('editor'), edTitle: $('edTitle'), edTriads: $('edTriads'), edSevenths: $('edSevenths'),
    edRoot: $('edRoot'), edQuality: $('edQuality'), edPreview: $('edPreview'), edPlay: $('edPlay'),
  };

  let settings = { ...DEFAULTS, features: { ...DEFAULTS.features } };
  const state = {
    tonic: 0, scale: 'major', chords: [], voicings: [], playIndex: -1, editIndex: -1,
    saves: [], shown: null, // shown: { chord, flats } on the guitar view
  };
  let playSource = null; // 'main' or the id of a saved progression
  const kb = window.Keyboard.create($('keyboard'));

  // ---------- persistence ----------
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!raw) return false;
      settings = {
        ...DEFAULTS, ...raw.settings,
        features: { ...DEFAULTS.features, ...(raw.settings || {}).features },
        guitarAlt: { ...((raw.settings || {}).guitarAlt || {}) },
      };
      if (!T.SCALES[settings.scale]) settings.scale = 'major';
      const p = raw.progression;
      if (p && T.SCALES[p.scale] && Array.isArray(p.chords) && p.chords.length
          && p.chords.every((c) => T.QUALITIES[c.quality] && c.root >= 0 && c.root < 12)) {
        state.tonic = p.tonic;
        state.scale = p.scale;
        state.chords = p.chords;
        settings.length = p.chords.length;
        return true;
      }
    } catch (e) { /* ignore corrupt storage */ }
    return false;
  }
  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        settings,
        progression: { tonic: state.tonic, scale: state.scale, chords: state.chords },
      }));
    } catch (e) { /* storage may be unavailable */ }
  }

  // ---------- helpers ----------
  const flats = () => T.useFlats(state.tonic, state.scale);
  const genOpts = (tonic, scale) => ({
    tonic, scale, length: settings.length, advanced: settings.advanced, features: settings.features,
  });

  function voicingsFor(chords) {
    let prev = null;
    return chords.map((c) => {
      const notes = T.voicing(c, prev);
      prev = notes;
      return { notes, bass: T.bassNote(c), beats: c.beats || null };
    });
  }

  function recompute() {
    state.voicings = voicingsFor(state.chords);
    save();
  }

  // Chord lengths in beats (4 beats = 1 bar).
  const DURATIONS = [1, 2, 3, 4, 6, 8, 12, 16];
  function durLabel(b) {
    if (b < 4) return b === 1 ? t('beat1') : t('beats', { n: b });
    const bars = b / 4;
    if (Number.isInteger(bars)) return bars === 1 ? t('bar1') : t('bars', { n: bars });
    if (b % 2 === 0) return t('barsHalf', { n: Math.floor(bars) });
    return t('beats', { n: b });
  }
  const beatsOf = (c) => c.beats || settings.beats;

  function renderTotal() {
    const total = state.chords.reduce((s, c) => s + beatsOf(c), 0);
    const bars = Math.floor(total / 4);
    const rest = total % 4;
    const parts = [];
    if (bars) parts.push(bars === 1 ? t('bar1') : t('bars', { n: bars }));
    if (rest) parts.push(rest === 1 ? t('beat1') : t('beats', { n: rest }));
    el.totalLen.textContent = t('total', { t: parts.join(' + ') });
  }

  function setChordBeats(i, beats) {
    const c = { ...state.chords[i] };
    if (beats) c.beats = beats; else delete c.beats;
    state.chords[i] = c;
    recompute();
    renderCards();
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function chordInfo(i) {
    const c = state.chords[i];
    const next = state.chords[i + 1];
    const diatonic = T.isDiatonic(c, state.tonic, state.scale);
    let roman = T.romanFor(c, state.tonic, state.scale);
    let tag = null;
    const domLike = ['maj', 'dom7', 'dom9'].includes(c.quality);
    if (!diatonic && domLike && next && T.mod12(c.root - next.root) === 7 && next.root !== state.tonic
        && !/dim|m7b5/.test(next.quality)) {
      roman = (c.quality === 'maj' ? 'V' : 'V' + T.QUALITIES[c.quality].roman) + '/' + T.romanBase(next, state.tonic, state.scale);
      tag = 'secondary';
    } else if (!diatonic) {
      tag = 'borrowed';
    }
    return { name: T.chordName(c, flats()), roman, tag };
  }

  function toast(msg, undo) {
    el.toastMsg.textContent = msg;
    el.toastUndo.hidden = !undo;
    el.toastUndo.onclick = undo ? () => { undo(); el.toast.classList.remove('show'); } : null;
    el.toast.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.toast.classList.remove('show'), undo ? 5000 : 1600);
  }

  // ---------- rendering ----------
  function populateScaleSelect() {
    el.scaleSel.innerHTML = '';
    Object.entries(T.SCALES).forEach(([k, s]) => {
      if (s.advanced && !settings.advanced) return;
      el.scaleSel.add(new Option(t('scale.' + k, null, s.name), k));
    });
    if (T.SCALES[settings.scale].advanced && !settings.advanced) settings.scale = 'major';
    el.scaleSel.value = settings.scale;
  }

  function renderKey() {
    el.keyDisplay.innerHTML = `${T.keyName(state.tonic, state.scale)}${settings.key === 'random' ? `<small>${t('randomSmall')}</small>` : ''}`;
    renderMidiHint();
  }

  function renderCards() {
    el.cards.innerHTML = '';
    state.chords.forEach((c, i) => {
      const info = chordInfo(i);
      const card = document.createElement('div');
      card.className = 'card' + (c.locked ? ' locked' : '') + (i === state.playIndex ? ' playing' : '');
      card.dataset.i = i;
      card.title = t('clickToHear');
      card.innerHTML = `
        <div class="card-top">
          <span class="roman">${info.roman}</span>
          ${info.tag ? `<span class="tag ${info.tag}">${info.tag === 'secondary' ? t('tagSecondary') : t('tagBorrowed')}</span>` : `<span class="idx">${i + 1}</span>`}
        </div>
        <div class="name">${info.name}</div>
        <label class="dur ${c.beats ? 'custom' : ''}" title="${t('durTitle')}">
          ${ICONS.clock}
          <select data-act="dur" aria-label="${t('durAria', { n: i + 1 })}">
            <option value="">${t('durDefault', { d: durLabel(settings.beats) })}</option>
            ${DURATIONS.map((b) => `<option value="${b}" ${c.beats === b ? 'selected' : ''}>${durLabel(b)}</option>`).join('')}
          </select>
        </label>
        <div class="card-actions">
          <button class="icon-btn lock ${c.locked ? 'active' : ''}" data-act="lock" title="${c.locked ? t('unlock') : t('lock')}">${c.locked ? ICONS.lock : ICONS.unlock}</button>
          <button class="icon-btn" data-act="reroll" title="${t('reroll')}">${ICONS.dice}</button>
          <button class="icon-btn" data-act="edit" title="${t('editChord')}">${ICONS.edit}</button>
        </div>`;
      el.cards.appendChild(card);
    });
    renderTotal();
  }

  function render() {
    renderKey();
    renderCards();
  }

  /** Highlight card i of the current progression (-1 = none). */
  function highlight(i) {
    state.playIndex = i;
    el.cards.querySelectorAll('.card').forEach((c) => c.classList.toggle('playing', +c.dataset.i === i));
    const v = state.voicings[i];
    if (v) showChord(state.chords[i], v, flats());
    else kb.clear();
  }

  /** Show a chord on the piano and guitar. The guitar keeps the last chord shown. */
  function showChord(chord, v, useFlats) {
    kb.show(v.notes, settings.bass ? v.bass : null);
    state.shown = { chord, flats: useFlats };
    renderGuitar();
  }

  const guitarKey = (c) => c.root + ':' + c.quality;

  function renderGuitar() {
    const sh = state.shown;
    if (!sh) {
      el.guitar.classList.add('empty');
      el.gName.textContent = '—';
      el.gTab.textContent = '';
      return;
    }
    el.guitar.classList.remove('empty');
    el.gName.textContent = T.chordName(sh.chord, sh.flats);
    const list = Gt.fingerings(sh.chord);
    if (!list.length) {
      el.gDiagram.innerHTML = `<p class="saves-empty">${t('noShape')}</p>`;
      el.gTab.textContent = '';
      el.gCount.textContent = '';
      return;
    }
    const idx = (settings.guitarAlt[guitarKey(sh.chord)] || 0) % list.length;
    el.gDiagram.innerHTML = Gt.diagram(list[idx]);
    el.gTab.textContent = Gt.tab(list[idx]);
    el.gCount.textContent = t('shape', { i: idx + 1, n: list.length });
  }

  function cycleGuitar(dir) {
    if (!state.shown) return;
    const list = Gt.fingerings(state.shown.chord);
    if (!list.length) return;
    const k = guitarKey(state.shown.chord);
    settings.guitarAlt[k] = ((settings.guitarAlt[k] || 0) + dir + list.length) % list.length;
    if (!settings.guitarAlt[k]) delete settings.guitarAlt[k];
    save();
    renderGuitar();
  }

  function showFirstChord() {
    if (state.chords.length) state.shown = { chord: state.chords[0], flats: flats() };
    renderGuitar();
  }

  // ---------- actions ----------
  function generate() {
    const n = settings.length;
    const fixed = state.chords.slice(0, n).map((c) => (c && c.locked ? c : null));
    while (fixed.length < n) fixed.push(null);
    const anyLocked = fixed.some(Boolean);

    let tonic;
    if (settings.key === 'random') {
      if (anyLocked) {
        tonic = state.tonic;
      } else {
        do { tonic = Math.floor(Math.random() * 12); } while (tonic === state.tonic && Math.random() < 0.8);
      }
    } else {
      tonic = +settings.key;
      if (anyLocked && tonic !== state.tonic) {
        const shift = tonic - state.tonic;
        fixed.forEach((c, j) => { if (c) fixed[j] = { ...c, root: T.mod12(c.root + shift) }; });
      }
    }
    state.tonic = tonic;
    state.scale = settings.scale;
    const oldChords = state.chords;
    state.chords = G.generate(genOpts(tonic, state.scale), fixed);
    // keep each slot's length, so a rhythm survives regenerating the chords
    state.chords.forEach((c, j) => {
      if (oldChords[j] && oldChords[j].beats) c.beats = oldChords[j].beats; else delete c.beats;
    });
    recompute();
    render();
    if (!A.playing) { highlight(-1); showFirstChord(); }
  }

  function setLength(n) {
    settings.length = n;
    if (n < state.chords.length) {
      state.chords = state.chords.slice(0, n);
    } else if (n > state.chords.length) {
      const fixed = state.chords.slice();
      while (fixed.length < n) fixed.push(null);
      state.chords = G.generate(genOpts(state.tonic, state.scale), fixed);
    }
    recompute();
    render();
  }

  function audition(i) {
    const v = state.voicings[i];
    if (!v) return;
    A.audition(v, { bpm: settings.bpm, bass: settings.bass });
    if (!A.playing) highlight(i);
  }

  function startPlayback(source, getSequence, onStep) {
    if (A.playing) stopPlayback();
    playSource = source;
    A.start({
      getSequence,
      getBpm: () => settings.bpm,
      getBeats: () => settings.beats,
      getLoop: () => settings.loop,
      getPattern: () => settings.pattern,
      getBass: () => settings.bass,
      onStep,
      onEnd: onStopped,
    });
    updatePlayUI();
  }

  function stopPlayback() {
    A.stop();
    onStopped();
  }

  function togglePlay() {
    if (A.playing) return stopPlayback();
    startPlayback('main', () => state.voicings, (i) => highlight(i));
  }

  function onStopped() {
    playSource = null;
    updatePlayUI();
    highlight(-1);
    markSaveChip(null, -1);
  }

  function updatePlayUI() {
    const on = A.playing;
    el.playBtn.classList.toggle('playing', on);
    el.playLabel.textContent = on ? t('stop') : t('play');
    el.savesList.querySelectorAll('.save-row').forEach((row) => {
      const mine = on && row.dataset.id === playSource;
      row.classList.toggle('playing', mine);
      const b = row.querySelector('[data-act="play"]');
      if (b) b.innerHTML = mine ? `${ICONS.stop}<span>${t('stop')}</span>` : `${ICONS.play}<span>${t('play')}</span>`;
    });
  }

  function toggleLock(i) {
    state.chords[i].locked = !state.chords[i].locked;
    save();
    renderCards();
  }

  function reroll(i) {
    const res = G.reroll(genOpts(state.tonic, state.scale), state.chords, i);
    state.chords[i] = { ...res[i], locked: false };
    if (res[i].beats === undefined) delete state.chords[i].beats;
    recompute();
    renderCards();
    audition(i);
  }

  function setChord(i, root, quality) {
    state.chords[i] = { ...state.chords[i], root, quality };
    recompute();
    renderCards();
  }

  // ---------- editor ----------
  function openEditor(i) {
    state.editIndex = i;
    el.edTitle.textContent = t('editChordN', { n: i + 1 });
    el.edRoot.innerHTML = '';
    for (let pc = 0; pc < 12; pc++) el.edRoot.add(new Option(T.noteName(pc, flats()), pc));
    fillEditor();
    el.editor.showModal();
  }

  function fillEditor() {
    const i = state.editIndex;
    const c = state.chords[i];
    const chip = (dc) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ed-chip' + (dc.root === c.root && dc.quality === c.quality ? ' current' : '');
      b.innerHTML = `<b>${T.chordName(dc, flats())}</b><i>${T.romanFor(dc, state.tonic, state.scale)}</i>`;
      b.onclick = () => { setChord(i, dc.root, dc.quality); fillEditor(); audition(i); };
      return b;
    };
    el.edTriads.innerHTML = '';
    el.edSevenths.innerHTML = '';
    T.diatonicChords(state.tonic, state.scale, false).forEach((dc) => el.edTriads.appendChild(chip(dc)));
    T.diatonicChords(state.tonic, state.scale, true).forEach((dc) => el.edSevenths.appendChild(chip(dc)));
    el.edRoot.value = c.root;
    el.edQuality.value = c.quality;
    el.edPreview.textContent = T.chordName(c, flats());
  }

  function onCustomChange() {
    const i = state.editIndex;
    setChord(i, +el.edRoot.value, el.edQuality.value);
    fillEditor();
    audition(i);
  }

  // ---------- live MIDI keyboard ----------
  const MI = window.MidiInput;
  const live = { held: new Map(), pedal: false }; // input note → { voices, notes, chord, bass, sustained }

  function renderMidiHint() {
    el.midiSeventhsWrap.hidden = !settings.midiChords;
    el.midiHint.textContent = settings.midiChords
      ? t('midiHintChords', { key: T.keyName(state.tonic, state.scale) })
      : t('midiHintNotes');
  }

  function midiChordFor(note) {
    const degree = T.SCALES[state.scale].intervals.indexOf(T.mod12(note - state.tonic));
    if (degree < 0) return null;
    const dc = T.diatonicChords(state.tonic, state.scale, settings.midiSevenths)[degree];
    return { root: dc.root, quality: dc.quality };
  }

  function midiNoteOn(note, velocity) {
    if (live.held.has(note)) releaseLive(note);
    let notes;
    let chord = null;
    let bass = null;
    if (settings.midiChords) {
      chord = midiChordFor(note);
      if (!chord) return; // outside the scale
      notes = T.QUALITIES[chord.quality].intervals.map((i) => note + i);
      if (settings.bass) bass = note - 12;
    } else {
      notes = [note];
    }
    const v = 0.35 + 0.65 * (velocity / 127);
    const per = (chord ? 0.32 / Math.sqrt(notes.length) : 0.26) * v;
    const voices = notes.map((m) => A.hold(m, per));
    if (bass != null) voices.push(A.hold(bass, 0.2 * v));
    live.held.set(note, { voices, notes, chord, bass });
    updateLiveView(chord);
  }

  function midiNoteOff(note) {
    const h = live.held.get(note);
    if (!h) return;
    if (live.pedal) { h.sustained = true; return; }
    releaseLive(note);
  }

  function releaseLive(note) {
    const h = live.held.get(note);
    if (!h) return;
    h.voices.forEach((v) => A.release(v));
    live.held.delete(note);
    updateLiveView(null);
  }

  function midiPedal(down) {
    live.pedal = down;
    if (!down) [...live.held.entries()].forEach(([n, h]) => { if (h.sustained) releaseLive(n); });
  }

  function updateLiveView(chord) {
    const held = [...live.held.values()];
    if (!held.length) {
      el.midiNow.textContent = '';
      if (!A.playing) kb.clear();
      return;
    }
    const notes = held.flatMap((h) => h.notes);
    const last = held[held.length - 1];
    kb.show(notes, last.bass);
    const chords = held.filter((h) => h.chord);
    if (chords.length) {
      const names = chords.map((h) => `${T.chordName(h.chord, flats())} (${T.romanFor(h.chord, state.tonic, state.scale)})`);
      el.midiNow.textContent = names.join(' + ');
    } else {
      el.midiNow.textContent = notes.map((n) => T.noteName(n, flats()) + (Math.floor(n / 12) - 1)).join(' ');
    }
    if (chord) {
      state.shown = { chord, flats: flats() };
      renderGuitar();
    }
  }

  // MIDI status line, kept as a key so it can be re-translated.
  let midiStatus = { key: MI.supported ? 'midiNotConnected' : 'midiUnavailable' };
  let midiDevices = null; // last device list, once connected
  function setMidiStatus(key) {
    midiStatus = { key };
    el.midiStatus.textContent = t(key);
  }

  function renderMidiDevices(list) {
    midiDevices = list;
    midiStatus = { devices: true };
    const names = list.map((i) => i.name || t('midiDevice'));
    el.midiOpts.hidden = !names.length;
    el.midiConnect.classList.toggle('connected', names.length > 0);
    el.midiConnectLabel.textContent = names.length ? t('midiConnected') : t('midiConnect');
    el.midiStatus.textContent = names.length
      ? names.join(', ')
      : t('midiNoDevice');
    if (!names.length) [...live.held.keys()].forEach(releaseLive);
  }

  async function connectMidi() {
    A.ensure(); // this click unlocks audio so key presses can make sound
    if (!MI.supported) {
      setMidiStatus('midiNoSupport');
      return;
    }
    setMidiStatus('midiConnecting');
    try {
      MI.onNoteOn = midiNoteOn;
      MI.onNoteOff = midiNoteOff;
      MI.onPedal = midiPedal;
      MI.onDevices = renderMidiDevices;
      await MI.connect();
    } catch (e) {
      setMidiStatus('midiBlocked');
    }
  }

  // ---------- saved progressions ----------
  const validChord = (c) => c && T.QUALITIES[c.quality] && c.root >= 0 && c.root < 12
    && (c.beats == null || (c.beats > 0 && c.beats <= 32));
  const plainChords = (chords) => chords.map(({ root, quality, beats }) => (beats ? { root, quality, beats } : { root, quality }));

  function loadSaves() {
    try {
      const arr = JSON.parse(localStorage.getItem(SAVES_STORE) || '[]');
      state.saves = Array.isArray(arr)
        ? arr.filter((s) => s && s.id && T.SCALES[s.scale] && Array.isArray(s.chords) && s.chords.length && s.chords.every(validChord))
        : [];
    } catch (e) { state.saves = []; }
  }

  function persistSaves() {
    try { localStorage.setItem(SAVES_STORE, JSON.stringify(state.saves)); } catch (e) { /* ignore */ }
  }

  const findSave = (id) => state.saves.find((s) => s.id === id);

  function saveCurrent() {
    const name = el.saveName.value.trim() || t('progressionN', { n: state.saves.length + 1 });
    state.saves.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      tonic: state.tonic,
      scale: state.scale,
      chords: plainChords(state.chords),
    });
    persistSaves();
    renderSaves();
    el.saveName.value = '';
    el.saveName.blur();
    toast(t('saved', { name }));
  }

  function snapshot() {
    return { tonic: state.tonic, scale: state.scale, chords: state.chords.map((c) => ({ ...c })) };
  }

  function restore(snap) {
    state.tonic = snap.tonic;
    state.scale = snap.scale;
    state.chords = snap.chords.map((c) => ({ ...c }));
    settings.length = state.chords.length;
    el.lengthSel.value = settings.length;
    recompute();
    render();
    if (!A.playing) highlight(-1);
    showFirstChord();
  }

  function loadSave(id) {
    const s = findSave(id);
    if (!s) return;
    const before = snapshot();
    if (playSource === id) stopPlayback();
    restore({ tonic: s.tonic, scale: s.scale, chords: s.chords.map((c) => ({ ...c, locked: false })) });
    toast(t('loaded', { name: s.name }), () => restore(before));
  }

  function deleteSave(id) {
    const idx = state.saves.findIndex((s) => s.id === id);
    if (idx < 0) return;
    if (playSource === id) stopPlayback();
    const [removed] = state.saves.splice(idx, 1);
    persistSaves();
    renderSaves();
    toast(t('deleted', { name: removed.name }), () => {
      state.saves.splice(Math.min(idx, state.saves.length), 0, removed);
      persistSaves();
      renderSaves();
    });
  }

  function startRename(row, id) {
    const s = findSave(id);
    const nameEl = row.querySelector('.save-name');
    if (!s || !nameEl) return;
    const input = document.createElement('input');
    input.className = 'rename';
    input.value = s.name;
    input.maxLength = 40;
    input.setAttribute('list', 'sectionNames');
    nameEl.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (commit) => {
      if (done) return;
      done = true;
      const v = input.value.trim();
      if (commit && v) { s.name = v; persistSaves(); }
      renderSaves();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finish(true);
      else if (e.key === 'Escape') finish(false);
    });
    input.addEventListener('blur', () => finish(true));
  }

  function markSaveChip(id, i) {
    el.savesList.querySelectorAll('.chip.playing').forEach((c) => c.classList.remove('playing'));
    if (id == null) return;
    const row = el.savesList.querySelector(`.save-row[data-id="${id}"]`);
    const chip = row && row.querySelector(`.chip[data-i="${i}"]`);
    if (chip) chip.classList.add('playing');
  }

  function toggleSavePlay(id) {
    if (A.playing && playSource === id) return stopPlayback();
    const s = findSave(id);
    if (!s) return;
    const vo = voicingsFor(s.chords);
    const fl = T.useFlats(s.tonic, s.scale);
    startPlayback(id, () => vo, (i) => {
      highlight(-1);
      markSaveChip(id, i);
      showChord(s.chords[i], vo[i], fl);
    });
  }

  function auditionSaveChord(id, i) {
    const s = findSave(id);
    if (!s) return;
    const vo = voicingsFor(s.chords);
    A.audition(vo[i], { bpm: settings.bpm, bass: settings.bass });
    if (!A.playing) {
      highlight(-1);
      showChord(s.chords[i], vo[i], T.useFlats(s.tonic, s.scale));
      markSaveChip(id, i);
    }
  }

  function renderSaves() {
    if (!state.saves.length) {
      el.savesList.innerHTML = `<p class="saves-empty">${t('savesEmpty')}</p>`;
      return;
    }
    el.savesList.innerHTML = '';
    state.saves.forEach((s) => {
      const fl = T.useFlats(s.tonic, s.scale);
      const row = document.createElement('div');
      row.className = 'save-row';
      row.dataset.id = s.id;
      row.innerHTML = `
        <div class="save-meta">
          <span class="save-name" data-act="rename" title="${t('renameTitle')}">${esc(s.name)}</span>
          <span class="save-key">${T.keyName(s.tonic, s.scale)} · ${t('nChords', { n: s.chords.length })}</span>
        </div>
        <div class="save-chords">
          ${s.chords.map((c, i) => `<button class="chip" data-act="chip" data-i="${i}" title="${t('hearIt')}">${T.chordName(c, fl)}</button>`).join('')}
        </div>
        <div class="save-actions">
          <button class="btn sm play-save" data-act="play" title="${t('playThis')}">${ICONS.play}<span>${t('play')}</span></button>
          <button class="btn sm" data-act="midi" title="${t('downloadMidi')}">${ICONS.load}<span>${t('midi')}</span></button>
          <button class="btn sm" data-act="load" title="${t('loadTitle')}">${ICONS.open}<span>${t('load')}</span></button>
          <button class="icon-btn danger" data-act="delete" title="${t('delete')}">${ICONS.trash}</button>
        </div>`;
      el.savesList.appendChild(row);
    });
    updatePlayUI();
  }

  // ---------- export ----------
  function progressionText() {
    return state.chords.map((_, i) => chordInfo(i).name).join(' – ');
  }

  async function copy() {
    const text = `${progressionText()}  (${T.keyName(state.tonic, state.scale)}: ${state.chords.map((_, i) => chordInfo(i).roman).join(' ')})`;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(t('copied', { text: progressionText() }));
  }

  const asciiName = (str) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/♭/g, 'b').replace(/♯/g, '#')
    .replace(/[–°ø]/g, (m) => ({ '–': '-', '°': 'dim', 'ø': 'hd' }[m]));
  const fileSafe = (str) => asciiName(str).replace(/[^\w#-]+/g, '-').replace(/^-+|-+$/g, '') || 'progression';

  function downloadMidi(chords, voicings, tonic, scale, title) {
    const fl = T.useFlats(tonic, scale);
    const names = chords.map((c) => T.chordName(c, fl)).join(' - ');
    M.download(voicings, {
      bpm: settings.bpm, beats: settings.beats, bass: settings.bass,
      name: asciiName(title ? `${title}: ${names}` : names),
    }, `${fileSafe(title || 'progression')}-${fileSafe(T.keyName(tonic, scale, true))}.mid`);
  }

  function exportMidi() {
    downloadMidi(state.chords, state.voicings, state.tonic, state.scale, null);
    toast(t('midiDownloaded'));
  }

  function exportSaveMidi(id) {
    const s = findSave(id);
    if (!s) return;
    downloadMidi(s.chords, voicingsFor(s.chords), s.tonic, s.scale, s.name);
    toast(t('midiDownloadedName', { name: s.name }));
  }

  // ---------- init ----------
  function initControls() {
    el.keySel.add(new Option(t('random'), 'random'));
    T.KEY_LABELS.forEach((lbl, pc) => el.keySel.add(new Option(lbl, pc)));
    Object.keys(T.QUALITIES).forEach((k) => el.edQuality.add(new Option('', k)));
    labelQualities();

    el.keySel.value = settings.key;
    el.lengthSel.value = settings.length;
    el.advToggle.checked = settings.advanced;
    el.advPanel.hidden = !settings.advanced;
    el.bpm.value = settings.bpm;
    el.bpmVal.textContent = settings.bpm;
    DURATIONS.forEach((b) => el.beatsSel.add(new Option(durLabel(b), b)));
    el.playLabel.textContent = t('play');
    el.midiConnectLabel.textContent = t('midiConnect');
    el.beatsSel.value = settings.beats;
    el.patternSel.value = settings.pattern;
    el.loopToggle.checked = settings.loop;
    el.bassToggle.checked = settings.bass;
    el.featExt.checked = settings.features.ext;
    el.featSus.checked = settings.features.sus;
    el.featBorrowed.checked = settings.features.borrowed;
    el.featSecondary.checked = settings.features.secondary;
    populateScaleSelect();

    el.keySel.onchange = () => { settings.key = el.keySel.value; save(); renderKey(); };
    el.scaleSel.onchange = () => { settings.scale = el.scaleSel.value; save(); };
    el.lengthSel.onchange = () => setLength(+el.lengthSel.value);
    el.advToggle.onchange = () => {
      settings.advanced = el.advToggle.checked;
      el.advPanel.hidden = !settings.advanced;
      populateScaleSelect();
      save();
    };
    [['featExt', 'ext'], ['featSus', 'sus'], ['featBorrowed', 'borrowed'], ['featSecondary', 'secondary']]
      .forEach(([id, f]) => { el[id].onchange = () => { settings.features[f] = el[id].checked; save(); }; });

    el.genBtn.onclick = generate;
    el.playBtn.onclick = togglePlay;
    el.bpm.oninput = () => { settings.bpm = +el.bpm.value; el.bpmVal.textContent = settings.bpm; save(); };
    el.beatsSel.onchange = () => { settings.beats = +el.beatsSel.value; save(); renderCards(); };
    el.patternSel.onchange = () => { settings.pattern = el.patternSel.value; save(); };
    el.loopToggle.onchange = () => { settings.loop = el.loopToggle.checked; save(); };
    el.bassToggle.onchange = () => { settings.bass = el.bassToggle.checked; save(); };
    el.copyBtn.onclick = copy;
    el.midiBtn.onclick = exportMidi;

    el.cards.addEventListener('change', (e) => {
      if (!e.target.matches('select[data-act="dur"]')) return;
      const card = e.target.closest('.card');
      if (card) setChordBeats(+card.dataset.i, +e.target.value || null);
    });
    el.cards.addEventListener('click', (e) => {
      if (e.target.closest('.dur')) return; // choosing a length shouldn't play the chord
      const card = e.target.closest('.card');
      if (!card) return;
      const i = +card.dataset.i;
      const act = e.target.closest('[data-act]');
      if (!act) return audition(i);
      if (act.dataset.act === 'lock') toggleLock(i);
      else if (act.dataset.act === 'reroll') reroll(i);
      else if (act.dataset.act === 'edit') openEditor(i);
    });

    el.midiConnect.onclick = connectMidi;
    el.midiChordsToggle.checked = settings.midiChords;
    el.midiSevenths.checked = settings.midiSevenths;
    el.midiChordsToggle.onchange = () => { settings.midiChords = el.midiChordsToggle.checked; save(); renderMidiHint(); };
    el.midiSevenths.onchange = () => { settings.midiSevenths = el.midiSevenths.checked; save(); };
    setMidiStatus(midiStatus.key);

    el.gPrev.onclick = () => cycleGuitar(-1);
    el.gNext.onclick = () => cycleGuitar(1);

    el.saveForm.addEventListener('submit', (e) => { e.preventDefault(); saveCurrent(); });
    el.savesList.addEventListener('click', (e) => {
      const row = e.target.closest('.save-row');
      const act = e.target.closest('[data-act]');
      if (!row || !act || act.disabled) return;
      const id = row.dataset.id;
      switch (act.dataset.act) {
        case 'rename': startRename(row, id); break;
        case 'chip': auditionSaveChord(id, +act.dataset.i); break;
        case 'play': toggleSavePlay(id); break;
        case 'load': loadSave(id); break;
        case 'midi': exportSaveMidi(id); break;
        case 'delete': deleteSave(id); break;
        default: break;
      }
    });

    el.edRoot.onchange = onCustomChange;
    el.edQuality.onchange = onCustomChange;
    el.edPlay.onclick = () => audition(state.editIndex);
    el.editor.addEventListener('click', (e) => { if (e.target === el.editor) el.editor.close(); });

    document.addEventListener('keydown', (e) => {
      if (el.editor.open || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest('input:not([type=checkbox]), select, textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); if (e.target.blur) e.target.blur(); togglePlay(); }
      else if (e.key === 'g' || e.key === 'G') generate();
      else if (/^[1-8]$/.test(e.key) && +e.key <= state.chords.length) audition(+e.key - 1);
    });
  }

  function labelQualities() {
    [...el.edQuality.options].forEach((o) => {
      const q = T.QUALITIES[o.value];
      o.text = `${t('quality.' + o.value, null, q.label)}${q.suffix ? ` (${q.suffix})` : ''}`;
    });
  }

  /** Re-translate everything the script wrote, after the language switch is used. */
  function relabel() {
    el.keySel.options[0].text = t('random');
    populateScaleSelect();
    labelQualities();
    [...el.beatsSel.options].forEach((o) => { o.text = durLabel(+o.value); });
    render();
    renderSaves();
    renderGuitar();
    updatePlayUI();
    if (midiStatus.devices) renderMidiDevices(midiDevices);
    else {
      setMidiStatus(midiStatus.key);
      el.midiConnectLabel.textContent = t('midiConnect');
    }
    if (el.editor.open) el.edTitle.textContent = t('editChordN', { n: state.editIndex + 1 });
  }
  I.onChange(relabel);

  const restored = load();
  loadSaves();
  initControls();
  renderSaves();
  if (restored) {
    recompute();
    render();
    showFirstChord();
  } else {
    generate();
  }
})();
