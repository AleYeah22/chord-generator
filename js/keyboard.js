/* On-screen piano that highlights chord notes. */
(function (global) {
  'use strict';
  const BLACK = [1, 3, 6, 8, 10];

  // Phones get 3 octaves (C3–B5) instead of 4, so the keys aren't squished.
  // Chord voicings stay within E3–G5; the bass note is moved up an octave to fit.
  const NARROW = global.matchMedia('(max-width: 640px)');
  const NARROW_RANGE = [48, 83];

  function create(container, low = 36, high = 83) {
    container.classList.add('kb');
    let keys = new Map();
    let range = null;
    let last = null; // { notes, bass } currently shown, redrawn after a resize

    function build() {
      const [lo, hi] = NARROW.matches ? NARROW_RANGE : [low, high];
      range = [lo, hi];
      container.innerHTML = '';
      keys = new Map();
      const whites = [];
      for (let m = lo; m <= hi; m++) if (!BLACK.includes(m % 12)) whites.push(m);
      const w = 100 / whites.length;

      let whiteIdx = 0;
      for (let m = lo; m <= hi; m++) {
        const el = document.createElement('div');
        if (BLACK.includes(m % 12)) {
          el.className = 'key black';
          el.style.left = `calc(${whiteIdx * w}% - ${w * 0.31}%)`;
          el.style.width = `${w * 0.62}%`;
        } else {
          el.className = 'key white';
          el.style.left = `${whiteIdx * w}%`;
          el.style.width = `${w}%`;
          if (m % 12 === 0) {
            const lbl = document.createElement('span');
            lbl.textContent = 'C' + (Math.floor(m / 12) - 1);
            el.appendChild(lbl);
          }
          whiteIdx++;
        }
        container.appendChild(el);
        keys.set(m, el);
      }
    }

    /** Move a note by octaves until it is on the visible keyboard. */
    function fit(n) {
      while (n < range[0]) n += 12;
      while (n > range[1]) n -= 12;
      return n;
    }

    const api = {
      show(notes, bass) {
        last = { notes, bass };
        keys.forEach((el) => el.classList.remove('on', 'bass'));
        (notes || []).forEach((n) => keys.get(n) && keys.get(n).classList.add('on'));
        if (bass != null) {
          const k = keys.get(fit(bass));
          if (k) k.classList.add('bass');
        }
      },
      clear() {
        last = null;
        keys.forEach((el) => el.classList.remove('on', 'bass'));
      },
    };

    build();
    const onChange = () => {
      build();
      if (last) api.show(last.notes, last.bass);
    };
    if (NARROW.addEventListener) NARROW.addEventListener('change', onChange);
    else NARROW.addListener(onChange); // Safari < 14

    return api;
  }

  global.Keyboard = { create };
})(window);
