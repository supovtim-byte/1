import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nextComponents, fill } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const options = (values, label) => `<option value="">${label}</option>${values.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}`;
const dateField = (id, label) => `<div class="tax-row tax-date-row"><span id="${id}-label" class="tax-label">${label}</span><div class="tax-date" role="group" aria-labelledby="${id}-label" data-date="${id}">
  <input name="${id}-day" aria-label="${label}: день" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" placeholder="День" data-date-part data-digits required>
  <select name="${id}-month" aria-label="${label}: месяц" data-date-part data-tax-month required>${options(months.map((month, i) => [i + 1, month]), 'Месяц')}</select>
  <input name="${id}-year" aria-label="${label}: год" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="Год" data-date-part data-digits required>
</div></div>`;
const personFields = (prefix) => `<div class="tax-row tax-single"><label for="${prefix}-name">ФИО</label><input id="${prefix}-name" name="${prefix}-name" type="text" autocomplete="${prefix === 'tax' ? 'section-taxpayer' : 'section-patient'} name" required minlength="2" maxlength="150" placeholder=" "></div>
${dateField(`${prefix}-birth`, 'Дата рождения')}
<div class="tax-row tax-single"><label for="${prefix}-inn">ИНН${prefix === 'patient' ? ' (при наличии)' : ''}</label><input id="${prefix}-inn" name="${prefix}-inn" type="text" inputmode="numeric" pattern="[0-9]{12}" maxlength="12" title="ИНН физического лица: 12 цифр" data-digits ${prefix === 'tax' ? 'required' : ''} placeholder=" "></div>`;

export function renderTaxFigma(year = new Date().getFullYear()) {
  const components = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const route = html => nextServiceRoutes(html).replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#contacts"', 'href="index-figma.html#contacts"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
  return nextServiceRoutes(fill(read('templates/tax-figma.html'), {
    HEADER: route(components.HEADER), FOOTER: route(components.FOOTER), DIALOGS: route(components.DIALOGS),
    TAXPAYER_FIELDS: `${personFields('tax')}\n<div class="tax-row tax-single"><label for="tax-passport">Серия и номер паспорта</label><input id="tax-passport" name="tax-passport" type="text" inputmode="numeric" pattern="[0-9]{4} [0-9]{6}" maxlength="11" title="Четыре цифры серии и шесть цифр номера" data-passport required placeholder=" "></div>\n${dateField('tax-issued', 'Дата выдачи паспорта')}`,
    PATIENT_FIELDS: personFields('patient'), PATIENT_ISSUED: dateField('patient-issued', 'Дата выдачи документа'),
    YEARS: [year - 3, year - 2, year - 1].map(value => `<label><input type="checkbox" name="period" value="${value}" placeholder=" "><span>${value}</span></label>`).join(''),
  }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'));
  const html = renderTaxFigma();
  const target = path.join(root, 'dist/nalogovyy-vychet-figma.html');
  if (process.argv.includes('--check')) assert.equal(read('dist/nalogovyy-vychet-figma.html'), html);
  else fs.writeFileSync(target, html);
  console.log('Metelitsa 2 tax deduction page: ' + (process.argv.includes('--check') ? 'current' : 'generated'));
}
