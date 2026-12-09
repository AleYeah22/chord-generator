/* Translations (English, Spanish). The language follows the browser's preferred
   languages until the user picks one with the switch at the bottom of the page. */
(function (global) {
  'use strict';

  const STORE = 'chordgen.lang';
  const LANGS = ['en', 'es'];

  const STRINGS = {
    en: {
      title: 'Chord Progression Generator',
      sub: 'Generate, listen, tweak.',
      hint: 'Space = play/stop · G = generate · 1–8 = hear a chord',
      keyDisplayTitle: 'Key of the current progression',
      key: 'Key', scale: 'Scale', chords: 'Chords', advanced: 'Advanced',
      generate: 'Generate', generateTitle: 'Generate (G)',
      advTitle: 'Advanced options',
      featExt: '7ths & 9ths', featSus: 'Sus / add9 / 6ths',
      featBorrowed: 'Borrowed chords', featSecondary: 'Secondary dominants',
      advNote: 'Modes and exotic scales are now in the Scale menu.',
      cardsAria: 'Chord progression',
      play: 'Play', stop: 'Stop', playTitle: 'Play / Stop (Space)',
      defaultLength: 'Default length',
      beatsTitle: 'Length of chords set to “Default”; each chord card can override it',
      pattern: 'Pattern', patBlock: 'Sustained', patPulse: 'Pulse', patArp: 'Arpeggio',
      loop: 'Loop', bass: 'Bass',
      copy: 'Copy', copyTitle: 'Copy chord names',
      exportMidi: 'Export MIDI', exportMidiTitle: 'Download as MIDI file',
      midiConnect: 'Connect MIDI keyboard', midiConnectTitle: 'Use a MIDI keyboard to play the synth',
      midiConnected: 'MIDI connected', midiNotConnected: 'Not connected',
      midiChords: 'MIDI Chords', midiChordsTitle: 'Each key plays the chord built on that note of the current scale',
      midiSevenths: '7th chords',
      midiHintChords: 'Keys in {key} play their chord · other keys are silent',
      midiHintNotes: 'Keys play single notes',
      midiDevice: 'MIDI device',
      midiNoDevice: 'No MIDI device found. Plug one in; it will be picked up automatically.',
      midiNoSupport: 'This browser has no Web MIDI support. Try Chrome, Edge or Brave.',
      midiUnavailable: 'Not available in this browser (try Chrome, Edge or Brave)',
      midiConnecting: 'Connecting…',
      midiBlocked: 'MIDI access was blocked. Allow MIDI for this page in your browser settings.',
      legendChord: 'chord', legendBass: 'bass',
      gTabTitle: 'Strings low E → high E',
      prevShape: 'Previous shape', nextShape: 'Next shape',
      shape: 'shape {i}/{n}', noShape: 'No playable shape found',
      guitarAria: 'Guitar chord diagram',
      savedTitle: 'Saved progressions',
      savePlaceholder: 'Name it… e.g. Verse',
      sections: 'Intro|Verse|Pre-Chorus|Chorus|Bridge|Outro',
      saveCurrent: 'Save current',
      savesEmpty: 'Nothing saved yet. Name the current progression (e.g. “Verse”) and click <b>Save current</b>, then generate the next section.',
      renameTitle: 'Click to rename', nChords: '{n} chords', hearIt: 'Hear it',
      playThis: 'Play this progression', midi: 'MIDI', downloadMidi: 'Download as a MIDI file',
      load: 'Load', loadTitle: 'Open in the editor above', delete: 'Delete',
      progressionN: 'Progression {n}',
      saved: 'Saved “{name}”', loaded: 'Loaded “{name}”', deleted: 'Deleted “{name}”',
      copied: 'Copied: {text}', midiDownloaded: 'MIDI downloaded', midiDownloadedName: 'MIDI downloaded: “{name}”',
      editChord: 'Edit chord', editChordN: 'Edit chord {n}', close: 'Close',
      inThisKey: 'In this key', custom: 'Custom', root: 'Root', type: 'Type', done: 'Done',
      undo: 'Undo',
      random: 'Random', randomSmall: 'random',
      clickToHear: 'Click to hear',
      tagSecondary: 'secondary', tagBorrowed: 'borrowed',
      durTitle: 'How long this chord plays', durAria: 'Chord {n} length', durDefault: 'Default ({d})',
      lock: 'Lock (keep when regenerating)', unlock: 'Unlock', reroll: 'Re-roll this chord',
      beat1: '1 beat', beats: '{n} beats', bar1: '1 bar', bars: '{n} bars', barsHalf: '{n}½ bars',
      total: '· total {t}',
      language: 'Language',
    },
    es: {
      title: 'Generador de progresiones de acordes',
      sub: 'Genera, escucha, ajusta.',
      hint: 'Espacio = reproducir/detener · G = generar · 1–8 = escuchar un acorde',
      keyDisplayTitle: 'Tonalidad de la progresión actual',
      key: 'Tonalidad', scale: 'Escala', chords: 'Acordes', advanced: 'Avanzado',
      generate: 'Generar', generateTitle: 'Generar (G)',
      advTitle: 'Opciones avanzadas',
      featExt: 'Séptimas y novenas', featSus: 'Sus / add9 / sextas',
      featBorrowed: 'Acordes prestados', featSecondary: 'Dominantes secundarias',
      advNote: 'Los modos y las escalas exóticas están en el menú Escala.',
      cardsAria: 'Progresión de acordes',
      play: 'Reproducir', stop: 'Detener', playTitle: 'Reproducir / Detener (Espacio)',
      defaultLength: 'Duración por defecto',
      beatsTitle: 'Duración de los acordes en «Por defecto»; cada tarjeta puede cambiarla',
      pattern: 'Patrón', patBlock: 'Sostenido', patPulse: 'Pulsos', patArp: 'Arpegio',
      loop: 'Bucle', bass: 'Bajo',
      copy: 'Copiar', copyTitle: 'Copiar los nombres de los acordes',
      exportMidi: 'Exportar MIDI', exportMidiTitle: 'Descargar como archivo MIDI',
      midiConnect: 'Conectar teclado MIDI', midiConnectTitle: 'Usa un teclado MIDI para tocar el sintetizador',
      midiConnected: 'MIDI conectado', midiNotConnected: 'Sin conectar',
      midiChords: 'Acordes MIDI', midiChordsTitle: 'Cada tecla toca el acorde construido sobre esa nota de la escala actual',
      midiSevenths: 'Acordes de séptima',
      midiHintChords: 'Las teclas de {key} tocan su acorde · las demás no suenan',
      midiHintNotes: 'Las teclas tocan notas sueltas',
      midiDevice: 'Dispositivo MIDI',
      midiNoDevice: 'No se encontró ningún dispositivo MIDI. Conecta uno y se detectará automáticamente.',
      midiNoSupport: 'Este navegador no es compatible con Web MIDI. Prueba Chrome, Edge o Brave.',
      midiUnavailable: 'No disponible en este navegador (prueba Chrome, Edge o Brave)',
      midiConnecting: 'Conectando…',
      midiBlocked: 'Se bloqueó el acceso MIDI. Permite MIDI para esta página en los ajustes del navegador.',
      legendChord: 'acorde', legendBass: 'bajo',
      gTabTitle: 'Cuerdas: E grave → E aguda',
      prevShape: 'Forma anterior', nextShape: 'Forma siguiente',
      shape: 'forma {i}/{n}', noShape: 'No se encontró ninguna forma tocable',
      guitarAria: 'Diagrama de acorde de guitarra',
      savedTitle: 'Progresiones guardadas',
      savePlaceholder: 'Ponle nombre… p. ej. Estrofa',
      sections: 'Intro|Estrofa|Preestribillo|Estribillo|Puente|Outro',
      saveCurrent: 'Guardar actual',
      savesEmpty: 'Aún no hay nada guardado. Ponle nombre a la progresión actual (p. ej. «Estrofa») y haz clic en <b>Guardar actual</b>; después genera la siguiente sección.',
      renameTitle: 'Haz clic para renombrar', nChords: '{n} acordes', hearIt: 'Escuchar',
      playThis: 'Reproducir esta progresión', midi: 'MIDI', downloadMidi: 'Descargar como archivo MIDI',
      load: 'Cargar', loadTitle: 'Abrir en el editor de arriba', delete: 'Eliminar',
      progressionN: 'Progresión {n}',
      saved: 'Guardada «{name}»', loaded: 'Cargada «{name}»', deleted: 'Eliminada «{name}»',
      copied: 'Copiado: {text}', midiDownloaded: 'MIDI descargado', midiDownloadedName: 'MIDI descargado: «{name}»',
      editChord: 'Editar acorde', editChordN: 'Editar acorde {n}', close: 'Cerrar',
      inThisKey: 'En esta tonalidad', custom: 'Personalizado', root: 'Fundamental', type: 'Tipo', done: 'Listo',
      undo: 'Deshacer',
      random: 'Aleatoria', randomSmall: 'aleatoria',
      clickToHear: 'Haz clic para escuchar',
      tagSecondary: 'secundaria', tagBorrowed: 'prestado',
      durTitle: 'Cuánto dura este acorde', durAria: 'Duración del acorde {n}', durDefault: 'Por defecto ({d})',
      lock: 'Bloquear (se mantiene al regenerar)', unlock: 'Desbloquear', reroll: 'Cambiar este acorde al azar',
      beat1: '1 tiempo', beats: '{n} tiempos', bar1: '1 compás', bars: '{n} compases', barsHalf: '{n}½ compases',
      total: '· total {t}',
      language: 'Idioma',

      'scale.major': 'Mayor', 'scale.minor': 'Menor', 'scale.dorian': 'Dórico', 'scale.phrygian': 'Frigio',
      'scale.lydian': 'Lidio', 'scale.mixolydian': 'Mixolidio', 'scale.locrian': 'Locrio',
      'scale.harmonicMinor': 'Menor armónica', 'scale.melodicMinor': 'Menor melódica',
      'scale.phrygianDominant': 'Frigio dominante',

      'quality.maj': 'Mayor', 'quality.min': 'Menor', 'quality.dim': 'Disminuido', 'quality.aug': 'Aumentado',
      'quality.sus2': 'Sus2', 'quality.sus4': 'Sus4', 'quality.maj6': 'Mayor con sexta', 'quality.min6': 'Menor con sexta',
      'quality.add9': 'Add9', 'quality.madd9': 'Menor add9', 'quality.dom7': 'Séptima de dominante',
      'quality.maj7': 'Séptima mayor', 'quality.min7': 'Menor séptima', 'quality.m7b5': 'Semidisminuido',
      'quality.dim7': 'Séptima disminuida', 'quality.mMaj7': 'Menor con séptima mayor',
      'quality.augMaj7': 'Aumentado con séptima mayor', 'quality.dom7sus4': '7sus4',
      'quality.dom9': 'Novena de dominante', 'quality.maj9': 'Novena mayor', 'quality.min9': 'Menor novena',
    },
  };

  function detect() {
    try {
      const saved = localStorage.getItem(STORE);
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* storage may be unavailable */ }
    const prefs = (global.navigator.languages && global.navigator.languages.length)
      ? global.navigator.languages : [global.navigator.language || 'en'];
    for (const p of prefs) {
      const base = String(p).toLowerCase().split('-')[0];
      if (LANGS.includes(base)) return base;
    }
    return 'en';
  }

  const listeners = [];

  const I18n = {
    lang: detect(),
    langs: LANGS,

    /** Translate key, filling {placeholders} from vars. Missing keys fall back to English, then to `fallback`. */
    t(key, vars, fallback) {
      let s = STRINGS[this.lang][key];
      if (s == null) s = STRINGS.en[key];
      if (s == null) s = fallback != null ? fallback : key;
      if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
      return s;
    },

    /** Scale name as used inside a key name: "C Major" / "C mayor". */
    scaleInKey(k, name) {
      const s = this.t('scale.' + k, null, name);
      return this.lang === 'es' ? s.toLowerCase() : s;
    },

    /** Fill in every element marked with data-i18n, data-i18n-title, -placeholder or -aria-label. */
    apply(root) {
      const r = root || document;
      r.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
      r.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = this.t(el.dataset.i18nHtml); });
      r.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = this.t(el.dataset.i18nTitle); });
      r.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = this.t(el.dataset.i18nPlaceholder); });
      r.querySelectorAll('[data-i18n-aria-label]').forEach((el) => { el.setAttribute('aria-label', this.t(el.dataset.i18nAriaLabel)); });
      const sections = document.getElementById('sectionNames');
      if (sections) {
        sections.innerHTML = '';
        this.t('sections').split('|').forEach((v) => sections.appendChild(new Option('', v)));
      }
      document.documentElement.lang = this.lang;
      document.title = this.t('title');
      document.querySelectorAll('[data-lang]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.lang === this.lang));
      });
    },

    /** Switch language and remember the choice. */
    set(lang) {
      if (!LANGS.includes(lang) || lang === this.lang) return;
      this.lang = lang;
      try { localStorage.setItem(STORE, lang); } catch (e) { /* ignore */ }
      this.apply();
      listeners.forEach((fn) => fn(lang));
    },

    onChange(fn) { listeners.push(fn); },
  };

  global.I18n = I18n;
  I18n.apply();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lang]');
    if (b) I18n.set(b.dataset.lang);
  });
})(window);
