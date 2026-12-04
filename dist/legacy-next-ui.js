// Generated adapter. Shared behavior comes from next-common.js; adapter source: scripts/legacy-ui/runtime.js.
const config = {"html":"<dialog class=\"drawer booking-drawer detail-dialog\" id=\"booking-dialog\" aria-labelledby=\"booking-title\">\n  <div class=\"drawer-panel\"><button class=\"drawer-close dialog-close\" type=\"button\" data-drawer-close aria-label=\"Закрыть запись\"></button>\n    <div class=\"drawer-body\"><h2 class=\"booking-title\" id=\"booking-title\">Запись на&nbsp;приём</h2><form class=\"booking-form\" id=\"booking-form\" data-booking-form novalidate>\n  <p class=\"appointment-selection\" id=\"booking-selection\" hidden></p>\n  <div class=\"phone-control\">\n    <label class=\"field phone-field\" for=\"booking-phone\">\n      <span class=\"field-caption\">Телефон</span>\n      <input id=\"booking-phone\" name=\"phone\" type=\"tel\" inputmode=\"tel\" autocomplete=\"tel\" aria-label=\"Телефон\" placeholder=\"+7 000 000 00 00\" pattern=\"\\+7 \\d{3} \\d{3} \\d{2} \\d{2}\" required aria-describedby=\"booking-phone-hint booking-phone-error\">\n      <span class=\"phone-mask\"><span data-mask-prefix aria-hidden=\"true\">+7 000 000 00 00</span><span data-mask-tail aria-hidden=\"true\"></span><span class=\"required-mark\" data-required-hint=\"Обязательное поле\" tabindex=\"0\" role=\"note\" aria-label=\"Обязательное поле\">*</span></span>\n    </label>\n    <span id=\"booking-phone-hint\" class=\"sr-only\">Введите десять цифр российского номера после +7.</span>\n    <p class=\"field-error\" id=\"booking-phone-error\" role=\"status\" hidden></p>\n  </div>\n  <label class=\"field name-field\"><span class=\"sr-only\">Ваше имя</span><input id=\"booking-name\" name=\"name\" autocomplete=\"given-name\" placeholder=\"Имя\" maxlength=\"100\"></label>\n  <div class=\"consent\"><input type=\"checkbox\" id=\"booking-consent\" name=\"consent\" required aria-describedby=\"booking-consent-error\"><div><label for=\"booking-consent\">Даю <a href=\"https://metelitsa-dent.ru/agreement/\" target=\"_blank\" rel=\"noopener\">согласие</a> на обработку персональных данных</label></div></div>\n  <p class=\"field-error\" id=\"booking-consent-error\" role=\"status\" hidden></p>\n  <button class=\"button button-primary\" type=\"submit\" data-incomplete=\"true\"><span class=\"button-label\">записаться</span></button>\n</form>\n      <div class=\"drawer-contact\"><a href=\"tel:+79313990580\">+7 931 399 05 80</a><p>Санкт-Петербург, БЦ «Обуховъ»,<br>пр. Обуховской Обороны, 271 Ж,<br>м. Обухово, м. Пролетарская</p><small>ежедневно с 9 до 21</small></div>\n    </div>\n  </div>\n</dialog>\n<dialog class=\"drawer detail-dialog appointment-dialog\" id=\"appointment-dialog\" aria-labelledby=\"appointment-dialog-title\">\n  <div class=\"drawer-panel\"><button class=\"drawer-close dialog-close\" type=\"button\" data-drawer-close aria-label=\"Закрыть\"></button><div class=\"drawer-body dialog-copy\">\n    <h2 id=\"appointment-dialog-title\">Свяжитесь с клиникой</h2><p>Онлайн-отправка заявки пока не подключена. Для записи позвоните администратору или напишите в Telegram.</p>\n    <div class=\"dialog-actions\"><a class=\"button button-primary\" href=\"tel:+79313990580\"><span class=\"button-label\">+7 931 399 05 80</span></a><a class=\"text-link\" href=\"https://t.me/stom_metelitsa\" target=\"_blank\" rel=\"noopener\">Написать в Telegram</a></div>\n  </div></div>\n</dialog>\n<dialog class=\"drawer mobile-menu\" id=\"mobile-navigation\" aria-label=\"Меню\">\n  <div class=\"drawer-panel\"><button class=\"drawer-close mobile-action-close\" type=\"button\" data-drawer-close aria-label=\"Закрыть меню\"></button><div class=\"drawer-body\"><div class=\"mobile-menu-content\">\n    <div class=\"mobile-menu-toolbar\"><details class=\"mobile-accessibility\"><summary aria-label=\"Для слабовидящих\"><img src=\"assets/Глаз иконка.svg\" width=\"46\" height=\"16\" alt=\"\"><span>Для слабовидящих</span></summary><div class=\"mobile-accessibility-controls\"><button type=\"button\" data-large-text aria-pressed=\"false\">Крупный текст</button><button type=\"button\" data-accessibility aria-pressed=\"false\">Высокий контраст</button></div></details>\n      <button class=\"mobile-search-open\" type=\"button\" aria-label=\"Открыть поиск\" aria-expanded=\"false\" aria-controls=\"mobile-search-form\"><img src=\"assets/Поиск.svg\" width=\"19\" height=\"19\" alt=\"\"></button></div>\n    <form class=\"mobile-search\" id=\"mobile-search-form\" role=\"search\" hidden><input type=\"search\" placeholder=\"поиск по сайту\" aria-label=\"Поиск по сайту\" autocomplete=\"off\" enterkeyhint=\"search\"><button class=\"mobile-search-cancel\" type=\"button\" aria-label=\"Закрыть поиск\">×</button></form>\n    <nav class=\"mobile-menu-links\" aria-label=\"Разделы сайта\"><a href=\"uslugi.html\">Услуги</a><a href=\"detyam.html\">Детям</a><a href=\"lechenie-vo-sne.html\">Лечение во сне</a><a href=\"contacts.html\">Контакты</a><a href=\"doctors.html\">Врачи</a><a href=\"uslugi-i-ceny.html\">Цены</a><a href=\"reviews.html\">Отзывы</a><a href=\"nalogovyy-vychet.html\">Налоговый вычет</a><a href=\"#about\">О клинике</a></nav>\n    <div class=\"mobile-search-results\" hidden><p role=\"status\"></p><ul></ul></div>\n    <div class=\"mobile-menu-contact\"><a href=\"tel:+79313990580\">+7 931 399 05 80</a><p>Санкт-Петербург, БЦ «Обуховъ»,<br>пр. Обуховской Обороны, 271 Ж,<br>м. Обухово, м. Пролетарская</p><small>ежедневно с 9 до 21</small></div>\n  </div></div></div>\n</dialog>\n<dialog class=\"drawer\" id=\"site-search\" aria-labelledby=\"site-search-title\">\n  <div class=\"drawer-panel\"><button class=\"drawer-close\" type=\"button\" data-drawer-close aria-label=\"Закрыть поиск\"></button><div class=\"drawer-body\"><h2 id=\"site-search-title\">Поиск по сайту</h2><form class=\"site-search-form\" role=\"search\"><input type=\"search\" aria-label=\"Поиск по сайту\" placeholder=\"Поиск по сайту\" autocomplete=\"off\"></form><div class=\"site-search-results\" hidden><p role=\"status\"></p><ul></ul></div></div></div>\n</dialog>","doctors":[{"id":"sizonec","name":"Сизонец Александра Игоревна","aliases":["Сизонец Александра"]},{"id":"maslenok","name":"Маслёнок Ольга Борисовна","aliases":["Маслёнок Ольга"]},{"id":"barmashev","name":"Бармашев Филипп Сергеевич","aliases":["Филипп Бармашев"]},{"id":"sokolova","name":"Соколова Галина Сергеевна","aliases":[]},{"id":"chernyh","name":"Береза Александра Дмитриевна","aliases":["Черных Александра Дмитриевна","Черных Александра"]},{"id":"shamarina","name":"Шамарина Анастасия Александровна","aliases":[]},{"id":"nikitenok","name":"Никитенок Даниил Николаевич","aliases":[]},{"id":"zyryanova","name":"Зырянова Оксана Сергеевна","aliases":["Зырянова Оксана"]},{"id":"hodykina","name":"Ходыкина Дарья Александровна","aliases":[]},{"id":"skalozub","name":"Скалозуб Анна Андреевна","aliases":[]},{"id":"lyubchenko","name":"Любченко Любовь Олеговна","aliases":[]},{"id":"korotkevich","name":"Короткевич Андрей Александрович","aliases":[]},{"id":"novakovskaya","name":"Новаковская Дарья Викторовна","aliases":[]},{"id":"ilina","name":"Ильина Антонина Сергеевна","aliases":[]},{"id":"simonin","name":"Симонин Дмитрий Геннадьевич","aliases":[]},{"id":"pinahina","name":"Пинахина Виктория Дмитриевна","aliases":[]},{"id":"cvirko","name":"Цвирко Карина Викторовна","aliases":[]},{"id":"filippova","name":"Филиппова Алина Владиславовна","aliases":[]},{"id":"dzigua","name":"Дзигуа Кристина Романиевна","aliases":[]},{"id":"perelshteyn","name":"Перельштейн Нина Владимировна","aliases":[]},{"id":"vesnina","name":"Веснина Ольга Витальевна","aliases":[]},{"id":"stepanova","name":"Степанова Аделина Витальевна","aliases":[]},{"id":"konovalova","name":"Коновалова Виктория Николаевна","aliases":[]},{"id":"korostoyanova","name":"Коростоянова Елизавета Андреевна","aliases":[]},{"id":"garipova","name":"Гарипова Альбина Ильдаровна","aliases":[]},{"id":"bogdanova","name":"Богданова Диана Александровна","aliases":[]},{"id":"yangalov","name":"Янгалов Роман Алексеевич","aliases":[]}],"services":[{"id":"therapy","name":"Лечение постоянных зубов","url":"service-lechenie-postoyannyh-zubov.html"},{"id":"children","name":"Лечение молочных зубов","url":"lechenie-molochnyh-zubov.html"},{"id":"adaptation","name":"Адаптационный приём","url":"service-adaptacionnyy-priem.html"},{"id":"comfort","name":"Седация и лечение во сне","url":"lechenie-vo-sne.html"},{"id":"hygiene","name":"Чистка и профилактика","url":"service-chistka-i-profilaktika.html"},{"id":"orthodontics","name":"Исправление прикуса","url":"service-ispravlenie-prikusa.html"},{"id":"gums","name":"Лечение дёсен","url":"service-lechenie-desen.html"},{"id":"surgery","name":"Удаление зубов и хирургия","url":"service-udalenie-zubov-i-hirurgiya.html"},{"id":"implants","name":"Имплантация зубов","url":"service-implantaciya-zubov.html"},{"id":"prosthetics","name":"Коронки и протезирование","url":"service-koronki-i-protezirovanie.html"},{"id":"aesthetics","name":"Эстетика зубов","url":"service-estetika-zubov.html"},{"id":"diagnostics","name":"Консультации и диагностика","url":"service-konsultacii-i-diagnostika.html"}]};
export async function createLegacyUi(options = {}) {
  const host = document.createElement('div');
  host.id = 'metelitsa-shared-drawers';
  const root = host.attachShadow({mode:'open'});
  const sheet = document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('legacy-next-ui.css?v=20261204-r2',import.meta.url);
  const loaded=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=reject;});
  root.append(sheet);
  const wrapper=document.createElement('div');wrapper.className='metelitsa-next';wrapper.innerHTML=config.html;root.append(wrapper);document.body.append(host);
  await loaded;
  document.querySelectorAll('[data-book], [data-mobile-menu]').forEach(button=>button.setAttribute('aria-controls',host.id));
  // Query only the isolated component, except for the existing page's triggers.
  const ui={querySelector:s=>s==='[data-mobile-menu]'?document.querySelector(s):root.querySelector(s),querySelectorAll:s=>s==='[data-open-site-search]'?document.querySelectorAll(s):root.querySelectorAll(s)};
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout=matchMedia('(max-width: 600px)');
  const closePopover=()=>options.beforeOpen?.();
  const drawerStates = new WeakMap();
function openDrawer(dialog, opener = null) {
  let focusTarget = opener || dialog.getRootNode().activeElement || document.activeElement;
  const previous = ui.querySelector('.drawer[open]');
  if (previous?.contains(focusTarget)) focusTarget = drawerStates.get(previous)?.opener || focusTarget;
  for (const other of ui.querySelectorAll('.drawer[open]')) if (other !== dialog) other.close();
  const state = drawerStates.get(dialog);
  state.version++;
  state.opener = focusTarget;
  state.animation?.cancel();
  state.panel.style.removeProperty('transform');
  dialog.classList.remove('is-closing', 'is-dragging', 'is-settled');
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.drawer-body').scrollTop = 0;
}
async function closeDrawer(dialog) {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  const state = drawerStates.get(dialog);
  const version = ++state.version;
  dialog.classList.add('is-closing');
  if (!reduceMotion.matches) {
    const transform = getComputedStyle(state.panel).transform;
    state.animation = state.panel.animate([
      {transform: transform === 'none' ? 'translateX(0)' : transform},
      {transform: 'translateX(calc(100% + 40px))'}
    ], {duration: 420, easing: getComputedStyle(dialog).getPropertyValue('--drawer-ease').trim() || 'ease-in-out', fill: 'forwards'});
    await state.animation.finished.catch(() => {});
  }
  if (version === state.version) dialog.close();
}
function enableDrawer(dialog) {
  const panel = dialog.querySelector('.drawer-panel');
  const state = {panel, version: 0, gesture: null, backdrop: false, lastSwipe: -Infinity};
  drawerStates.set(dialog, state);
  panel.addEventListener('animationend', event => {
    if (event.animationName === 'next-drawer-in') dialog.classList.add('is-settled');
  });
  dialog.querySelectorAll('[data-drawer-close]').forEach(button => button.addEventListener('click', () => closeDrawer(dialog)));
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDrawer(dialog); });
  dialog.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDrawer(dialog); } });
  dialog.addEventListener('close', () => {
    state.version++;
    state.animation?.cancel();
    state.gesture = null;
    panel.style.removeProperty('transform');
    dialog.classList.remove('is-closing', 'is-dragging', 'is-settled');
    const opener = state.opener;
    if (!ui.querySelector('.drawer[open]') && opener?.isConnected) {
      const target = opener.closest('[inert]') ? opener.closest('[data-popover]')?.querySelector('.popover-trigger') : opener;
      target?.focus({preventScroll:true});
    }
  });
  dialog.addEventListener('click', event => {
    if (performance.now() - state.lastSwipe < 300) { event.preventDefault(); return; }
    if (event.target === dialog && state.backdrop) closeDrawer(dialog);
  });
  const startGesture = (id, x, y, target, capture = null) => {
    if (!panel.contains(target) || target.closest('input, textarea, select, button, a')) return;
    state.gesture = {id, x, y, capture, time: performance.now(), active: false};
  };
  const moveGesture = (id, x, y, preventDefault) => {
    const gesture = state.gesture;
    if (!gesture || gesture.id !== id) return;
    const dx = x - gesture.x;
    const dy = Math.abs(y - gesture.y);
    if (!gesture.active) {
      if (dy > 10 && dy >= Math.abs(dx)) { state.gesture = null; return; }
      if (dx < 10 || dx < dy * 1.2) return;
      gesture.active = true;
      dialog.classList.add('is-dragging', 'is-settled');
      gesture.capture?.();
    }
    preventDefault();
    panel.style.transform = `translateX(${Math.max(0, dx)}px)`;
  };
  const finishGesture = (id, x, released) => {
    const gesture = state.gesture;
    if (!gesture || gesture.id !== id) return;
    state.gesture = null;
    if (!gesture.active) return;
    state.lastSwipe = performance.now();
    const distance = Math.max(0, x - gesture.x);
    const velocity = distance / Math.max(1, performance.now() - gesture.time);
    const dismiss = released && (distance >= Math.min(120, panel.clientWidth * .25) || (distance > 30 && velocity > .5));
    dialog.classList.remove('is-dragging');
    if (gesture.capture && panel.hasPointerCapture(id)) panel.releasePointerCapture(id);
    if (dismiss) closeDrawer(dialog);
    else {
      if (!reduceMotion.matches) panel.animate([{transform: panel.style.transform}, {transform: 'translateX(0)'}], {duration: 200, easing: 'ease-out'});
      panel.style.removeProperty('transform');
    }
  };
  dialog.addEventListener('pointerdown', event => {
    state.backdrop = event.target === dialog;
    if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
    startGesture(event.pointerId, event.clientX, event.clientY, event.target, () => panel.setPointerCapture(event.pointerId));
  });
  dialog.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') moveGesture(event.pointerId, event.clientX, event.clientY, () => { if (event.cancelable) event.preventDefault(); });
  }, {passive: false});
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) dialog.addEventListener(type, event => {
    if (event.pointerType !== 'touch') finishGesture(event.pointerId, event.clientX, type === 'pointerup');
  });
  // Reuse the mobile-menu touch approach: explicitly cancel horizontal defaults
  // so a right swipe cannot trigger the browser's Back gesture.
  let touchOrigin = null;
  dialog.addEventListener('touchstart', event => {
    const touch = event.touches.length === 1 ? event.touches[0] : null;
    touchOrigin = touch && panel.contains(event.target) ? {x: touch.clientX, y: touch.clientY} : null;
    if (touch) startGesture(touch.identifier, touch.clientX, touch.clientY, event.target);
  }, {passive: true});
  dialog.addEventListener('touchmove', event => {
    if (!touchOrigin || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const prevent = () => { if (event.cancelable) event.preventDefault(); };
    if (Math.abs(touch.clientX - touchOrigin.x) > 8 && Math.abs(touch.clientX - touchOrigin.x) > Math.abs(touch.clientY - touchOrigin.y)) prevent();
    moveGesture(touch.identifier, touch.clientX, touch.clientY, prevent);
  }, {passive: false});
  for (const type of ['touchend', 'touchcancel']) dialog.addEventListener(type, event => {
    const touch = event.changedTouches[0];
    if (touch) finishGesture(touch.identifier, touch.clientX, type === 'touchend');
    touchOrigin = null;
  }, {passive: true});
}
ui.querySelectorAll('.drawer').forEach(enableDrawer);


  const mobileMenu=root.querySelector('#mobile-navigation');
  const bookingDialog=root.querySelector('#booking-dialog');
  const appointmentDialog=root.querySelector('#appointment-dialog');
  function parsePhone(raw) {
  let digits = raw.replace(/\D/g, '');
  if (raw.trimStart().startsWith('+7') || (digits.length >= 11 && /^[78]/.test(digits))) digits = digits.slice(1);
  // Pasting a complete national number after the automatically inserted +7
  // can temporarily produce two country/trunk prefixes.
  if (digits.length > 10 && /^[78]/.test(digits)) digits = digits.slice(1);
  return digits;
}
function formatPhone(digits) {
  const n = digits.slice(0, 10);
  return n ? '+7 ' + [n.slice(0, 3), n.slice(3, 6), n.slice(6, 8), n.slice(8, 10)].filter(Boolean).join(' ') : '';
}
for (const form of ui.querySelectorAll('[data-booking-form]')) {
  const phone = form.querySelector('[name="phone"]');
  const consent = form.querySelector('[name="consent"]');
  const field = phone.closest('.phone-field');
  const prefix = form.querySelector('[data-mask-prefix]');
  const tail = form.querySelector('[data-mask-tail]');
  const phoneError = form.querySelector(`#${phone.id}-error`);
  const consentError = form.querySelector(`#${consent.id}-error`);
  const complete = () => /^\+7 \d{3} \d{3} \d{2} \d{2}$/.test(phone.value);
  const update = () => {
    prefix.textContent = phone.value || phone.placeholder;
    tail.textContent = phone.value ? phone.placeholder.slice(phone.value.length) : '';
    field.classList.toggle('has-value', !!phone.value);
    // Keep the white button clickable so it can explain the missing field.
    form.querySelector('[type="submit"]').setAttribute('data-incomplete', String(!complete()));
    if (complete()) { phoneError.hidden = true; phone.removeAttribute('aria-invalid'); }
    if (consent.checked) { consentError.hidden = true; consent.removeAttribute('aria-invalid'); }
  };
  phone.addEventListener('focus', () => { if (!phone.value) phone.value = '+7 '; update(); });
  phone.addEventListener('blur', () => { if (parsePhone(phone.value).length === 0) phone.value = ''; update(); });
  phone.addEventListener('input', () => {
    const raw = phone.value;
    const caret = phone.selectionStart;
    const digitsBeforeCaret = parsePhone(raw.slice(0, caret)).length;
    phone.value = formatPhone(parsePhone(raw));
    if (caret < raw.length && phone.value) {
      const position = formatPhone(parsePhone(raw).slice(0, digitsBeforeCaret)).length;
      phone.setSelectionRange(Math.max(3, position), Math.max(3, position));
    }
    phoneError.hidden = true;
    phone.removeAttribute('aria-invalid');
    update();
  });
  form.addEventListener('change', update);
  window.addEventListener('pageshow', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!complete()) {
      phoneError.textContent = parsePhone(phone.value).length ? 'Введите номер телефона полностью' : 'Поле необходимо заполнить';
      phoneError.hidden = false;
      phone.setAttribute('aria-invalid', 'true');
      phone.focus();
      return;
    }
    if (!consent.checked) {
      consentError.textContent = 'Необходимо согласие на обработку персональных данных';
      consentError.hidden = false;
      consent.setAttribute('aria-invalid', 'true');
      consent.focus();
      return;
    }
    openDrawer(appointmentDialog);
  });
  update();
}


  const mobileMenuButton = ui.querySelector('[data-mobile-menu]');
const searchOpen = mobileMenu.querySelector('.mobile-search-open');
const searchForm = mobileMenu.querySelector('.mobile-search');
const searchField = searchForm.querySelector('input');
const searchResults = mobileMenu.querySelector('.mobile-search-results');
const desktopSearch = ui.querySelector('#site-search');
const desktopSearchInput = desktopSearch.querySelector('input');
const desktopSearchResults = desktopSearch.querySelector('.site-search-results');
const searchCatalog = window.METELITSA_SEARCH_INDEX || [];
const normalizeSearch = value => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
function fillSearchResults(value, results) {
  const terms = normalizeSearch(value).split(/\s+/).filter(Boolean);
  const matches = terms.length ? searchCatalog.filter(entry => terms.every(term => normalizeSearch(entry.title).includes(term))).slice(0, 30) : [];
  results.hidden = !terms.length;
  results.querySelector('[role="status"]').textContent = terms.length && !matches.length ? 'Ничего не найдено' : '';
  results.querySelector('ul').replaceChildren(...matches.map(entry => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.href;
    const title = document.createElement('span'); title.textContent = entry.title;
    const kind = document.createElement('small'); kind.textContent = entry.kind || '';
    link.append(title, kind); item.append(link); return item;
  }));
}
mobileMenuButton.addEventListener('click', () => { openDrawer(mobileMenu, mobileMenuButton); mobileMenuButton.setAttribute('aria-expanded', 'true'); });
mobileMenu.addEventListener('close', () => {
  mobileMenuButton.setAttribute('aria-expanded', 'false');
  mobileMenu.classList.remove('is-searching');
  searchForm.hidden = true; searchField.value = ''; searchResults.hidden = true;
  searchOpen.setAttribute('aria-expanded', 'false');
});
mobileMenu.querySelectorAll('.mobile-menu-links a').forEach(link => link.addEventListener('click', () => closeDrawer(mobileMenu)));
function openMobileSearch() {
  searchForm.hidden = false; mobileMenu.classList.add('is-searching');
  searchOpen.setAttribute('aria-expanded', 'true'); searchField.focus();
}
searchOpen.addEventListener('click', openMobileSearch);
searchForm.querySelector('.mobile-search-cancel').addEventListener('click', () => {
  mobileMenu.classList.remove('is-searching'); searchForm.hidden = true; searchField.value = ''; searchResults.hidden = true;
  searchOpen.setAttribute('aria-expanded', 'false'); searchOpen.focus();
});
searchField.addEventListener('input', () => fillSearchResults(searchField.value, searchResults));
searchForm.addEventListener('submit', event => { event.preventDefault(); searchField.blur(); });
ui.querySelectorAll('[data-open-site-search]').forEach(button => button.addEventListener('click', () => {
  closePopover();
  if (mobileLayout.matches) { openDrawer(mobileMenu, mobileMenuButton); mobileMenuButton.setAttribute('aria-expanded', 'true'); openMobileSearch(); }
  else { openDrawer(desktopSearch, button); desktopSearchInput.focus(); }
}));
desktopSearchInput.addEventListener('input', () => fillSearchResults(desktopSearchInput.value, desktopSearchResults));
desktopSearch.querySelector('form').addEventListener('submit', event => { event.preventDefault(); desktopSearchResults.querySelector('a')?.click(); });
mobileLayout.addEventListener('change', () => { if (!mobileLayout.matches) mobileMenu.close(); });
  const selection=bookingDialog.querySelector('.appointment-selection');
  const form=bookingDialog.querySelector('form');
  const field=document.createElement('label');field.className='field context-field';field.hidden=true;
  const caption=document.createElement('span');caption.className='field-caption';
  const select=document.createElement('select');select.id='booking-context';field.htmlFor=select.id;field.append(caption,select);
  form.querySelector('.name-field').after(field);
  const normalize=s=>s.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  function contextFor(link){
    if(link.classList.contains('header-book')||(!link.dataset.book&&!link.matches('.doctor-book')))return null;
    const value=link.dataset.book?.trim()||'';
    const href=link.getAttribute('href')||'';
    const doctor=config.doctors.find(d=>href.split('#')[0].endsWith(`doctor-${d.id}.html`)||[d.name,...d.aliases].some(n=>normalize(n)===normalize(value)));
    if(doctor)return {kind:'doctor',item:doctor,items:config.doctors,label:'Врач'};
    if(!value)return null;
    const service=config.services.find(s=>normalize(s.name)===normalize(value));
    const item=service||{id:value,name:value};
    return {kind:'service',item,items:service?config.services:[item,...config.services],label:'Услуга'};
  }
  function bookFromTrigger(link){
    closePopover();selection.hidden=true;const context=contextFor(link);field.hidden=!context;select.disabled=!context;select.replaceChildren();
    if(context){caption.textContent=context.label;select.name=context.kind;select.setAttribute('aria-label',context.label);for(const item of context.items){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);}select.value=context.item.id;}
    openDrawer(bookingDialog, link);
  }
  // Doctor cards traditionally linked to a profile; their booking action now
  // opens the drawer with the actual bookable doctor selected.
  document.addEventListener('click',event=>{const link=event.target.closest?.('.doctor-book:not([data-book])');if(!link||!contextFor(link))return;event.preventDefault();bookFromTrigger(link);});
  const about=mobileMenu.querySelector('a[href="#about"]');if(about)about.href='index.html#about';
  root.querySelector('[data-large-text]').addEventListener('click',event=>{const active=document.documentElement.classList.toggle('mobile-large-text');event.currentTarget.setAttribute('aria-pressed',String(active));});
  root.querySelector('[data-accessibility]').addEventListener('click',event=>{options.accessibility?.();event.currentTarget.setAttribute('aria-pressed',String(document.documentElement.classList.contains('high-contrast')));});
  const mirror=()=>{host.className=[...document.documentElement.classList].filter(c=>/accessibility|high-contrast|mobile-large-text/.test(c)).join(' ');};mirror();new MutationObserver(mirror).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  let locked=false, previousOverflow='', previousOverscroll='';
  const lock=()=>{const open=!!root.querySelector('.drawer[open]');if(open&&!locked){previousOverflow=document.documentElement.style.overflow;previousOverscroll=document.documentElement.style.overscrollBehavior;document.documentElement.style.overflow='hidden';document.documentElement.style.overscrollBehavior='none';locked=true;}else if(!open&&locked){document.documentElement.style.overflow=previousOverflow;document.documentElement.style.overscrollBehavior=previousOverscroll;locked=false;}};
  new MutationObserver(lock).observe(root,{subtree:true,attributes:true,attributeFilter:['open']});
  // Old containers are removed only after their replacement is ready.
  for(const id of ['mobile-navigation','mobile-booking','appointment-dialog'])document.getElementById(id)?.remove();
  return {bookFromTrigger,openMessage:()=>openDrawer(appointmentDialog),root};
}
