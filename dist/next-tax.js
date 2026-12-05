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
  form.querySelectorAll('[data-date] select:last-child').forEach(select => {
    const latest = Number(select.options[1].value);
    for (let year = latest + 1; year <= currentYear; year++) select.add(new Option(String(year), String(year)), 1);
  });
  const readDate = group => {
    const [day, month, year] = [...group.querySelectorAll('select')].map(select => Number(select.value));
    if (!day || !month || !year) return null;
    return new Date(year, month - 1, day);
  };
  function validateDates() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (const group of form.querySelectorAll('[data-date]')) {
      const selects = [...group.querySelectorAll('select')];
      selects.forEach(select => select.setCustomValidity(''));
      if (selects[0].disabled || group.closest('fieldset[disabled]')) continue;
      const [day, month, year] = selects.map(select => Number(select.value));
      const date = readDate(group);
      if (!date) continue;
      let error = '';
      if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) error = 'Такой даты не существует.';
      else if (date > today) error = 'Дата не может быть в будущем.';
      else if (group.dataset.date.endsWith('-issued')) {
        const birth = readDate(form.querySelector(`[data-date="${group.dataset.date.replace('-issued', '-birth')}"]`));
        if (birth && date < birth) error = 'Дата выдачи не может быть раньше даты рождения.';
      }
      selects[0].setCustomValidity(error);
    }
  }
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
    const passport = form.elements['patient-document'].value === 'passport';
    documentInput.inputMode = passport ? 'numeric' : 'text';
    documentInput.pattern = passport ? '[0-9]{4} [0-9]{6}' : '.*\\S.*';
    documentInput.maxLength = passport ? 11 : 30;
    documentInput.title = passport ? 'Четыре цифры серии и шесть цифр номера' : 'Введите серию и номер свидетельства';
    validateDates();
  }
  form.addEventListener('input', event => {
    const input = event.target;
    if (input.matches('[data-digits]')) input.value = input.value.replace(/\D/g, '');
    if (input.matches('[data-passport]') || (input.matches('[data-document-number]') && form.elements['patient-document'].value === 'passport')) {
      input.value = input.value.replace(/\D/g, '').slice(0, 10).replace(/^(\d{4})(\d)/, '$1 $2');
    }
    if (input.name === 'tax-name' || input.name === 'patient-name') input.setCustomValidity(input.value.trim().length < 2 ? 'Введите ФИО.' : '');
    input.removeAttribute('aria-invalid');
    status.hidden = true;
    if (input.name === 'period') periodError.hidden = true;
    sync();
  });
  form.addEventListener('change', () => { status.hidden = true; sync(); });
  form.addEventListener('invalid', event => event.target.setAttribute('aria-invalid', 'true'), true);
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
