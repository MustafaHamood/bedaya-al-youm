// Prayer times (Egyptian General Authority of Survey method) and morning/evening adhkar.
(function () {
  const CITIES = {
    cairo: ['القاهرة', 'Cairo', 30.0444, 31.2357],
    giza: ['الجيزة', 'Giza', 30.0131, 31.2089],
    alex: ['الإسكندرية', 'Alexandria', 31.2001, 29.9187],
    mansoura: ['المنصورة', 'Mansoura', 31.0409, 31.3785],
    tanta: ['طنطا', 'Tanta', 30.7865, 31.0004],
    portsaid: ['بورسعيد', 'Port Said', 31.2653, 32.3019],
    ismailia: ['الإسماعيلية', 'Ismailia', 30.5965, 32.2715],
    suez: ['السويس', 'Suez', 29.9668, 32.5498],
    asyut: ['أسيوط', 'Asyut', 27.1809, 31.1837],
    luxor: ['الأقصر', 'Luxor', 25.6872, 32.6396],
    aswan: ['أسوان', 'Aswan', 24.0889, 32.8998],
    hurghada: ['الغردقة', 'Hurghada', 27.2579, 33.8116],
    sharm: ['شرم الشيخ', 'Sharm El Sheikh', 27.9158, 34.3299],
    dahab: ['دهب', 'Dahab', 28.5096, 34.5136],
  };
  const NAMES = {
    fajr: ['الفجر', 'Fajr'],
    sunrise: ['الشروق', 'Sunrise'],
    dhuhr: ['الظهر', 'Dhuhr'],
    asr: ['العصر', 'Asr'],
    maghrib: ['المغرب', 'Maghrib'],
    isha: ['العشاء', 'Isha'],
  };

  const lang = window.BedayaI18n.getLang();
  const i = lang === 'ar' ? 0 : 1;
  const tr = (ar, en) => (lang === 'ar' ? ar : en);
  const read = (key, fallback) => {
    try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* not remembered */ }
  };
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const style = el('style', '', `
    .prayer-card { margin: 0 20px 16px; padding: 14px 16px; border: 1px solid rgba(39,110,97,.3); border-radius: 18px; }
    .prayer-next { font-weight: 700; margin: 0 0 8px; }
    .prayer-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; text-align: center; font-size: .85rem; }
    .prayer-list .is-next { color: #276e61; font-weight: 700; }
    .prayer-actions { display: flex; justify-content: space-between; gap: 8px; margin-top: 12px; }
    .prayer-actions select, .prayer-actions button, .adhkar-bar button { font: inherit; font-size: .85rem; padding: 8px 14px; border-radius: 999px; border: 1px solid #276e61; background: #fbf8f3; color: #276e61; }
    .adhkar-view { position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column; background: #fff; }
    .adhkar-view[hidden] { display: none; }
    .adhkar-scroll { flex: 1; overflow-y: auto; }
    .adhkar-scroll img { display: block; width: 100%; max-width: 630px; margin: 0 auto; }
    .adhkar-bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 12px calc(10px + env(safe-area-inset-bottom)); border-top: 1px solid #ddd; }
    .adhkar-bar .adhkar-count { min-width: 110px; padding: 14px; font-size: 1.3rem; font-weight: 700; background: #276e61; color: #fff; }
  `);
  document.head.appendChild(style);

  let cityKey = read('bedaya.city', 'cairo');
  if (!CITIES[cityKey]) cityKey = 'cairo';

  const card = el('section', 'prayer-card');
  const next = el('p', 'prayer-next');
  const list = el('div', 'prayer-list');
  const actions = el('div', 'prayer-actions');
  const select = el('select');
  select.setAttribute('aria-label', tr('المدينة', 'City'));
  Object.entries(CITIES).forEach(([key, city]) => {
    const option = el('option', '', city[i]);
    option.value = key;
    select.appendChild(option);
  });
  select.value = cityKey;
  select.addEventListener('change', () => {
    cityKey = select.value;
    write('bedaya.city', cityKey);
    render();
  });
  const openBtn = el('button', '', tr('أذكار الصباح والمساء', 'Morning & evening adhkar'));
  openBtn.type = 'button';
  actions.append(select, openBtn);
  card.append(next, list, actions);
  document.querySelector('.app-header').after(card);

  // Times are always shown in Egypt time, including daylight saving.
  const format = (date) =>
    new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo',
    }).format(date);

  function timesFor(date) {
    const city = CITIES[cityKey];
    return new adhan.PrayerTimes(
      new adhan.Coordinates(city[2], city[3]),
      date,
      adhan.CalculationMethod.Egyptian()
    );
  }

  function render() {
    const now = new Date();
    const today = timesFor(now);
    let nextKey = Object.keys(NAMES).find((key) => key !== 'sunrise' && today[key] > now);
    let nextTime = nextKey && today[nextKey];
    if (!nextKey) {
      nextKey = 'fajr';
      nextTime = timesFor(new Date(now.getTime() + 86400000)).fajr;
    }
    const minutes = Math.max(0, Math.ceil((nextTime - now) / 60000));
    const left = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
    next.textContent = tr(
      `${NAMES[nextKey][0]} ${format(nextTime)} · فاضل ${left}`,
      `${NAMES[nextKey][1]} ${format(nextTime)} · in ${left}`
    );
    list.replaceChildren(
      ...Object.keys(NAMES).map((key) => {
        const item = el('div', key === nextKey ? 'is-next' : '');
        item.append(el('div', '', NAMES[key][i]), el('div', '', format(today[key])));
        return item;
      })
    );
  }

  // Adhkar reader: the book's own pages, so no text is retyped, plus a tap counter.
  const view = el('div', 'adhkar-view');
  view.hidden = true;
  const scroll = el('div', 'adhkar-scroll');
  const image = el('img');
  image.alt = 'أذكار الصباح والمساء من كتاب حصن المسلم للشيخ سعيد بن وهف القحطاني';
  scroll.appendChild(image);
  const bar = el('div', 'adhkar-bar');
  const closeBtn = el('button', '', tr('إغلاق', 'Close'));
  const countBtn = el('button', 'adhkar-count', '0');
  const resetBtn = el('button', '', tr('تصفير', 'Reset'));
  let count = 0;
  const show = (value) => { count = value; countBtn.textContent = String(count); };
  countBtn.addEventListener('click', () => {
    show(count + 1);
    if (navigator.vibrate) navigator.vibrate(20);
  });
  resetBtn.addEventListener('click', () => show(0));
  closeBtn.addEventListener('click', () => { view.hidden = true; });
  openBtn.addEventListener('click', () => {
    if (!image.src) image.src = 'adhkar.png';
    view.hidden = false;
  });
  [closeBtn, countBtn, resetBtn].forEach((button) => { button.type = 'button'; });
  bar.append(closeBtn, countBtn, resetBtn);
  view.append(scroll, bar);
  document.body.appendChild(view);

  render();
  setInterval(render, 30000);
  document.addEventListener('visibilitychange', render);
})();
