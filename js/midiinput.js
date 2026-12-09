/* Web MIDI input: listens to every connected MIDI keyboard. */
(function (global) {
  'use strict';

  const MidiIn = {
    supported: !!(global.navigator && global.navigator.requestMIDIAccess),
    access: null,
    onNoteOn: null,   // (note, velocity 1–127)
    onNoteOff: null,  // (note)
    onPedal: null,    // (down: boolean)
    onDevices: null,  // ([inputs])

    async connect() {
      if (!this.supported) throw new Error('unsupported');
      if (!this.access) {
        this.access = await global.navigator.requestMIDIAccess({ sysex: false });
        this.access.onstatechange = () => this._bind();
      }
      this._bind();
      return this.inputs();
    },

    inputs() {
      if (!this.access) return [];
      return Array.from(this.access.inputs.values()).filter((i) => i.state !== 'disconnected');
    },

    _bind() {
      const list = this.inputs();
      list.forEach((input) => { input.onmidimessage = (e) => this._message(e.data); });
      if (this.onDevices) this.onDevices(list);
    },

    _message(d) {
      const cmd = d[0] & 0xf0;
      if (cmd === 0x90 && d[2] > 0) {
        if (this.onNoteOn) this.onNoteOn(d[1], d[2]);
      } else if (cmd === 0x80 || (cmd === 0x90 && d[2] === 0)) {
        if (this.onNoteOff) this.onNoteOff(d[1]);
      } else if (cmd === 0xb0 && d[1] === 64) {
        if (this.onPedal) this.onPedal(d[2] >= 64);
      }
    },
  };

  global.MidiInput = MidiIn;
})(window);
