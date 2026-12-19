// Міні-черевички по всьому сайту + один у модальному вікні + лічильник
(function () {
  const TOTAL = 40;
  const MODAL_ID = TOTAL - 1; // останній черевик ховається в модалці
  const ROWS = 8; // 8 смуг по висоті сторінки
  const COLS = 5; // x 5 колонок = 40 клітинок
  const SKIP_CELL = 17; // одна клітинка порожня: її черевик живе в модалці
  const COLORS = ['#00e5e6', '#ff68b4', '#ffe128', '#9a76f9', '#ffffff'];

  // можливі місця черевика в модалці (у % від розміру вікна)
  const MODAL_SPOTS = [
    { x: 6, y: 90, rot: -20 },
    { x: 94, y: 88, rot: 25 },
    { x: 52, y: 5, rot: 10 },
    { x: 96, y: 52, rot: -35 },
  ];

  const SHOE_SVG =
    '<svg viewBox="0 0 31 20" aria-hidden="true">' +
    '<path fill="currentColor" d="M3 15v-4c0-1 .5-1.6 1.4-1.9L9 7.5c.5-.2.9-.5 1.1-1l.5-1.2c.2-.5.8-.8 1.3-.6l2 .6c.7.2 1.2.7 1.6 1.3.8 1.3 2 2.2 3.5 2.6l5.8 1.5c1.9.5 3.2 2.2 3.2 4.2V15z"/>' +
    '<rect x="2" y="15" width="27" height="3.5" rx="1.5" fill="currentColor" opacity=".55"/>' +
    '</svg>';

  // Однакові позиції при кожному завантаженні (генератор із фіксованим seed)
  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Позиції на сторінці: у % від розмірів, тож працюють на будь-якій ширині
  const rnd = mulberry32(20261219);
  const cells = [];
  for (let i = 0; i < ROWS * COLS; i++) {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    cells.push({
      x: 3 + ((col + 0.1 + rnd() * 0.8) / COLS) * 94,
      y: 3 + ((row + 0.1 + rnd() * 0.8) / ROWS) * 94,
      rot: Math.round(rnd() * 80 - 40),
      color: COLORS[Math.floor(rnd() * COLORS.length)],
      o: 0.1 + rnd() * 0.1, // непрозорість 0.10–0.20: майже непомітні
    });
  }
  const pageShoes = cells
    .filter(function (_, i) {
      return i !== SKIP_CELL;
    })
    .map(function (c, id) {
      return Object.assign({ id: id }, c);
    });

  // прогрес не зберігається: після оновлення сторінки черевички з'являються знову
  const found = new Set();

  // ----- лічильник -----
  const counter = document.createElement('div');
  counter.className = 'shoe-counter';
  counter.setAttribute('role', 'status');
  counter.setAttribute('aria-live', 'polite');
  counter.innerHTML = SHOE_SVG.replace('<svg ', '<svg class="shoe-counter-icon" ');

  const label = document.createElement('span');
  const value = document.createElement('b');
  value.className = 'shoe-counter-value';
  counter.append(label, value);

  function updateCounter(animate) {
    const done = found.size === TOTAL;
    label.textContent = done ? 'Знайдено всі черевички:' : 'Черевичків знайдено:';
    value.textContent = found.size + ' / ' + TOTAL + (done ? ' 🎉' : '');
    counter.classList.toggle('done', done);
    counter.title = done ? 'Натисніть, щоб почати знову' : '';

    if (animate) {
      counter.classList.remove('bump');
      void counter.offsetWidth; // перезапуск анімації
      counter.classList.add('bump');
    }
  }

  // ----- створення одного черевика -----
  let modalShoe = null;

  function createShoe(s, isModal) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shoe' + (isModal ? ' shoe-modal' : '');
    btn.tabIndex = -1; // не заважає навігації з клавіатури
    btn.setAttribute('aria-label', 'Знайти черевичок');
    btn.style.left = s.x + '%';
    btn.style.top = s.y + '%';
    btn.style.setProperty('--rot', s.rot + 'deg');
    btn.style.setProperty('--c', s.color);
    btn.style.setProperty('--o', s.o);
    btn.innerHTML = SHOE_SVG;

    btn.addEventListener('click', function () {
      if (found.has(s.id)) return;
      found.add(s.id);

      // "+1" на місці черевика
      const plus = document.createElement('span');
      plus.className = 'shoe-plus';
      plus.textContent = '+1';
      plus.style.left = s.x + '%';
      plus.style.top = s.y + '%';
      btn.parentNode.appendChild(plus);
      setTimeout(function () {
        plus.remove();
      }, 850);

      btn.classList.add('found');
      setTimeout(function () {
        btn.remove();
      }, 450);
      if (isModal) modalShoe = null;

      updateCounter(true);
    });

    return btn;
  }

  // ----- шар із черевичками на сторінці -----
  const layer = document.createElement('div');
  layer.className = 'shoe-layer';

  function renderShoes() {
    layer.textContent = '';
    pageShoes.forEach(function (s) {
      if (!found.has(s.id)) layer.appendChild(createShoe(s, false));
    });
  }

  // ----- черевик у модальному вікні -----
  const modal = document.getElementById('rentModal');

  function removeModalShoe() {
    if (modalShoe) {
      modalShoe.remove();
      modalShoe = null;
    }
  }

  function showModalShoe() {
    removeModalShoe();
    if (found.has(MODAL_ID)) return;

    const content = modal && modal.querySelector('.modal-content');
    if (!content) return;

    // щоразу в іншому місці вікна
    const spot = MODAL_SPOTS[Math.floor(Math.random() * MODAL_SPOTS.length)];
    const btn = createShoe(
      { id: MODAL_ID, x: spot.x, y: spot.y, rot: spot.rot, color: '#ffffff', o: 0.18 },
      true
    );
    content.appendChild(btn);
    modalShoe = btn;

    // з'являється не одразу, а за мить після відкриття
    setTimeout(function () {
      btn.classList.add('visible');
    }, 800);
  }

  if (modal) {
    new MutationObserver(function () {
      if (modal.classList.contains('show')) {
        if (!modalShoe) showModalShoe();
      } else {
        removeModalShoe();
      }
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  // клік по лічильнику після завершення гри починає її заново
  counter.addEventListener('click', function () {
    if (found.size !== TOTAL) return;
    found.clear();
    renderShoes();
    updateCounter(false);
  });

  document.body.append(layer, counter);
  renderShoes();
  updateCounter(false);
})();