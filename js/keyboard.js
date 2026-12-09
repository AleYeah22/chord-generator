/* On-screen piano that highlights chord notes. */
(function (global) {
  'use strict';
  const BLACK = [1, 3, 6, 8, 10];

  function create(container, low = 36, high = 83) {
    container.innerHTML = '';
    container.classList.add('kb');
    const whites = [];
    for (let m = low; m <= high; m++) if (!BLACK.includes(m % 12)) whites.push(m);
    const w = 100 / whites.length;
    const keys = new Map();

    let whiteIdx = 0;
    for (let m = low; m <= high; m++) {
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

    return {
      show(notes, bass) {
        keys.forEach((el) => el.classList.remove('on', 'bass'));
        (notes || []).forEach((n) => keys.get(n) && keys.get(n).classList.add('on'));
        if (bass != null && keys.get(bass)) keys.get(bass).classList.add('bass');
      },
      clear() {
        keys.forEach((el) => el.classList.remove('on', 'bass'));
      },
    };
  }

  global.Keyboard = { create };
})(window);
