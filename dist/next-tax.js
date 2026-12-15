// Prototype only: no submission, storage or logging of form contents.
(() => {
  const form = document.querySelector('#next-tax-form');
  if (!form) return;
  const patient = form.querySelector('.tax-patient');
  const status = form.querySelector('.tax-status');
  const periodError = form.querySelector('#tax-period-error');
  const currentYear = new Date().getFullYear();
  const years = form.querySelectorAll('[name="period"]');
  years.forEach((input, index) => {
    input.value = String(currentYear - 3 + index);
    input.nextElementSibling.textContent = input.value;
  });
  const monthControls = new Map();
  let openMonth = null;
  for (const select of form.querySelectorAll('[data-tax-month], #tax-method')) {
    const fieldLabel = select.getAttribute('aria-label') || form.querySelector(`label[for="${select.id}"]`)?.textContent || 'Выберите значение';
    const wrapper = document.createElement('div');
    wrapper.className = 'tax-month';
    select.before(wrapper);
    wrapper.append(select);
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'tax-month-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    const list = document.createElement('div');
    list.id = select.name + '-list';
    list.className = 'tax-month-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', fieldLabel);
    list.hidden = true;
    trigger.setAttribute('aria-controls', list.id);
    const label = document.createElement('span');
    trigger.append(label);
    const items = [...select.options].filter(option => option.value !== '').map(option => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'tax-month-option';
      item.setAttribute('role', 'option');
      item.tabIndex = -1;
      item.textContent = option.textContent;
      item.dataset.value = option.value;
      // Keep focus inside the list until click selects an option. Blur can
      // otherwise hide the target between pointerdown and click.
      item.addEventListener('pointerdown', event => {
        if (event.button === 0) event.preventDefault();
      });
      item.addEventListener('click', () => {
        select.value = option.value;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
        close(true);
      });
      list.append(item);
      return item;
    });
    function refresh() {
      label.textContent = select.selectedOptions[0].textContent;
      trigger.setAttribute('aria-label', fieldLabel + ': ' + label.textContent);
      trigger.title = label.textContent;
      trigger.classList.toggle('is-placeholder', !select.value);
      items.forEach(item => item.setAttribute('aria-selected', String(item.dataset.value === select.value)));
      if (select.matches(':disabled') || select.validity.valid) trigger.removeAttribute('aria-invalid');
    }
    function close(restoreFocus = false) {
      list.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (openMonth === close) openMonth = null;
      if (restoreFocus) trigger.focus({ preventScroll: true });
    }
    function focusItem(index) {
      const item = items[(index + items.length) % items.length];
      item.focus({ preventScroll: true });
      if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
      else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
    function open(last = false) {
      if (openMonth && openMonth !== close) openMonth();
      list.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openMonth = close;
      const selected = items.findIndex(item => item.dataset.value === select.value);
      focusItem(selected >= 0 ? selected : last ? items.length - 1 : 0);
    }
    // A second click on the same trigger closes the list.
    trigger.addEventListener('click', () => list.hidden ? open() : close(true));
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        open(event.key === 'ArrowUp');
      }
    });
    list.addEventListener('keydown', event => {
      const index = items.indexOf(document.activeElement);
      if (event.key === 'Escape') { event.preventDefault(); close(true); }
      else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        focusItem(event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : index + (event.key === 'ArrowDown' ? 1 : -1));
      }
    });
    // Close only when focus actually moves outside, not during a transient
    // blur between a list option and its own trigger (e.g. on touch browsers).
    document.addEventListener('focusin', event => {
      if (event.target !== document.body && !wrapper.contains(event.target)) close();
    });
    document.addEventListener('pointerdown', event => { if (!wrapper.contains(event.target)) close(); });
    wrapper.append(trigger, list);
    select.hidden = true;
    select.tabIndex = -1;
    select.addEventListener('input', refresh);
    select.addEventListener('change', refresh);
    monthControls.set(select, { trigger, refresh, close });
    refresh();
  }
  const readDate = group => {
    const [day, month, year] = [...group.querySelectorAll('[data-date-part]')].map(field => Number(field.value));
    if (!day || !month || !year) return null;
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
  };
  function validateDates() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (const group of form.querySelectorAll('[data-date]')) {
      const fields = [...group.querySelectorAll('[data-date-part]')];
      fields.forEach(field => field.setCustomValidity(''));
      if (fields[0].matches(':disabled')) continue;
      const [day, month, year] = fields.map(field => Number(field.value));
      if (fields[0].value && (day < 1 || day > 31)) fields[0].setCustomValidity('Введите день от 1 до 31.');
      if (fields[2].value && (year < 1900 || year > currentYear)) fields[2].setCustomValidity('Введите год с 1900 по текущий год.');
      if (fields.some(field => !field.validity.valid)) continue;
      const date = readDate(group);
      let error = '';
      if (!date) error = 'Такой даты не существует.';
      else if (date > today) error = 'Дата не может быть в будущем.';
      else if (group.dataset.date.endsWith('-issued')) {
        const birth = readDate(form.querySelector(`[data-date="${group.dataset.date.replace('-issued', '-birth')}"]`));
        if (birth && date < birth) error = 'Дата выдачи не может быть раньше даты рождения.';
      }
      fields[0].setCustomValidity(error);
    }
  }
  const phone = form.elements.phone;
  const validPhone = value => {
    const raw = value.trim();
    if (!/^\+?[0-9() .-]+$/.test(raw)) return false;
    // Parentheses, if used, must enclose digits rather than stray punctuation.
    if (/[()]/.test(raw.replace(/\(\d+\)/g, ''))) return false;
    const digits = raw.replace(/\D/g, '');
    if (raw.startsWith('+')) {
      return digits.startsWith('7') ? /^7[1-9]\d{9}$/.test(digits) : /^[1-9]\d{6,14}$/.test(digits);
    }
    return /^(?:[78])?[1-9]\d{9}$/.test(digits);
  };
  let previousDocument = form.elements['patient-document'].value;
  function sync() {
    const separate = form.elements['same-person'].value === 'no';
    patient.hidden = !separate;
    patient.disabled = !separate;
    form.querySelectorAll('[data-delivery]').forEach(row => {
      const active = row.dataset.delivery === form.elements.method.value;
      row.hidden = !active;
      row.querySelector('input').disabled = !active;
    });
    const documentInput = form.querySelector('[data-document-number]');
    const documentType = form.elements['patient-document'].value;
    if (documentType !== previousDocument) {
      documentInput.value = '';
      documentInput.setCustomValidity('');
      documentInput.removeAttribute('aria-invalid');
      for (const field of form.querySelectorAll('[data-date="patient-issued"] [data-date-part]')) {
        field.value = '';
        field.setCustomValidity('');
        field.removeAttribute('aria-invalid');
        monthControls.get(field)?.trigger.removeAttribute('aria-invalid');
      }
      previousDocument = documentType;
    }
    const passport = documentType === 'passport';
    documentInput.inputMode = passport ? 'numeric' : 'text';
    documentInput.pattern = passport ? '[0-9]{4} [0-9]{6}' : '.*\\S.*';
    documentInput.maxLength = passport ? 11 : 30;
    documentInput.title = passport ? 'Четыре цифры серии и шесть цифр номера' : 'Введите серию и номер свидетельства';
    for (const name of ['tax-name', 'patient-name']) {
      const field = form.elements[name];
      const value = field.value.trim();
      // Digits are allowed alongside letters, including non-Latin names.
      const validName = value.length >= 2 && /\p{L}/u.test(value) && /^[\p{L}\p{M}\p{N}\s.'’ʼ\u2010-\u2015-]+$/u.test(value);
      field.setCustomValidity(field.value && !validName ? 'Введите ФИО: допускаются буквы, цифры, пробелы, дефисы и апострофы.' : '');
    }
    phone.setCustomValidity(phone.value && !validPhone(phone.value) ? 'Введите полный номер телефона с кодом страны или региона.' : '');
    validateDates();
    for (const field of form.querySelectorAll('[aria-invalid="true"]')) {
      if (field.validity && (!field.willValidate || field.validity.valid)) field.removeAttribute('aria-invalid');
    }
    monthControls.forEach(({ refresh, close }, select) => {
      if (select.matches(':disabled')) close();
      refresh();
    });
  }
  form.addEventListener('input', event => {
    const input = event.target;
    if (input.matches('[data-digits]')) input.value = input.value.replace(/\D/g, '');
    if (input.matches('[data-passport]') || (input.matches('[data-document-number]') && form.elements['patient-document'].value === 'passport')) {
      input.value = input.value.replace(/\D/g, '').slice(0, 10).replace(/^(\d{4})(\d)/, '$1 $2');
    }
    status.hidden = true;
    if (input.name === 'period') periodError.hidden = true;
    sync();
  });
  form.addEventListener('change', () => { status.hidden = true; sync(); });
  form.addEventListener('invalid', event => {
    const input = event.target;
    input.setAttribute('aria-invalid', 'true');
    const month = monthControls.get(input);
    if (!month) return;
    event.preventDefault();
    month.trigger.setAttribute('aria-invalid', 'true');
    if ([...form.elements].find(field => field.willValidate && !field.validity.valid) === input) month.trigger.focus();
  }, true);
  form.addEventListener('submit', event => {
    event.preventDefault();
    sync();
    if (!form.reportValidity()) return;
    const chosen = [...years].some(input => input.checked);
    periodError.hidden = chosen;
    if (!chosen) { years[0].focus(); return; }
    status.hidden = false;
    status.focus();
  });
  window.addEventListener('pageshow', sync);
  sync();
  form.querySelector('.tax-submit').disabled = false;
})();
