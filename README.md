# Chord Progression Generator

Generate chord progressions, listen to them, and tweak them. It is plain HTML, CSS and JS, with no install and no internet needed.

![Chord Progression Generator showing a D major progression with per-chord lengths, the piano view and an A chord on the guitar diagram](docs/screenshot.png)

## Use it online
Open **https://aleyeah22.github.io/chord-generator/** in any browser, including on your phone. On iPhone, tap Share → *Add to Home Screen* to get an app icon.

## Download & run
1. Go to the [latest release](https://github.com/AleYeah22/chord-generator/releases/latest) and download **`chord-generator.html`**.
2. Double-click it. It opens in your browser and works offline.

You can also clone the repo and open `index.html`.

To build the release files yourself, run `python3 tools/build.py`. They are written to `dist/`.

## Features
- Random key, or a key you pick, in Major or Minor.
- An **Advanced** mode, which adds:
  - modes and other scales: Dorian, Phrygian, Lydian, Mixolydian, Locrian, Harmonic and Melodic Minor, and Phrygian Dominant;
  - 7ths and 9ths;
  - sus, add9 and 6th chords;
  - borrowed chords;
  - secondary dominants.
- Lock chords 🔒 so they stay put when you regenerate, re-roll a single chord 🎲, or edit any chord ✎.
- **Per-chord length:** each card has its own length, from 1 beat to 4 bars, for rhythms like 2 beats + 2 beats + 1 bar. Chords set to “Default” follow the default length. The total length is shown next to the default length setting, and the lengths carry over to playback, saved progressions and MIDI export.
- Playback uses a built-in synth. You can set BPM, the default chord length, and the pattern (sustained, pulse or arpeggio), and turn looping and the bass note on or off.
- An on-screen piano shows the voicing of each chord.
- A **guitar chord diagram** sits next to the piano. Use ‹ › to cycle through other shapes, and the app remembers your choice for each chord.
- **Saved progressions:** name and save sections such as Verse, Chorus or Bridge. Each one has **Play**, **MIDI** (download), **Load** (open it in the editor) and **Delete** buttons. Click a name to rename it. Load and delete can be undone.
- **MIDI keyboard:** click *Connect MIDI keyboard* to play the synth from a hardware keyboard (velocity and the sustain pedal work). Turn on **MIDI Chords** and each key in the current scale plays its chord: in C Major, A plays Am and G plays G. Turn on *7th chords* for 7ths. This needs Chrome, Edge or Brave, because Safari has no Web MIDI support.
- Export the progression as a MIDI file to drag into your DAW, or copy the chord names.
- **English and Spanish:** the page follows your browser's language. Switch with *English | Español* at the bottom of the page.
- Works on phones: sound plays even with the iPhone's silent switch on, and the piano shows 3 octaves on small screens.
- Shortcuts: `Space` plays or stops, `G` generates, and `1`–`8` play a single chord.

## Host it
Upload the folder as-is to any static host:
- **GitHub Pages:** push the folder to a repo, then go to Settings → Pages → Deploy from branch.
- **Netlify / Vercel / Cloudflare Pages:** drag and drop the folder.

## Files
- `js/theory.js`: scales, chords, roman numerals and voice leading
- `js/generator.js`: progression rules
- `js/audio.js`: Web Audio synth and scheduler
- `js/midi.js`: MIDI export
- `js/keyboard.js`: the piano view
- `js/guitar.js`: guitar shape finder and diagrams
- `js/midiinput.js`: MIDI keyboard input
- `js/i18n.js`: English and Spanish text, and language detection
- `js/app.js`: UI and state

## License
MIT. See [LICENSE](LICENSE).
