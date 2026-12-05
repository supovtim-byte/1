import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { nextComponents, fill } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const months = ['������', '���ࠫ�', '����', '��५�', '���', '���', '���', '������', '�������', '������', '�����', '�������'];
const options = (values, label) => `<option value="">${label}</option>${values.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}`;
const dateField = (id, label, year) => `<div class="tax-row"><span id="${id}-label" class="tax-label">${label}</span><div class="tax-date" role="group" aria-labelledby="${id}-label" data-date="${id}">
  <select name="${id}-day" aria-label="${label}: ����" required>${options(Array.from({length:31}, (_, i) => [i + 1, i + 1]), '����')}</select>
  <select name="${id}-month" aria-label="${label}: �����" required>${options(months.map((month, i) => [i + 1, month]), '�����')}</select>
  <select name="${id}-year" aria-label="${label}: ���" required>${options(Array.from({length:year - 1899}, (_, i) => [year - i, year - i]), '���')}</select>
</div></div>`;
const personFields = (prefix, year) => `<div class="tax-row"><label for="${prefix}-name">���</label><input id="${prefix}-name" name="${prefix}-name" type="text" autocomplete="${prefix === 'tax' ? 'section-taxpayer' : 'section-patient'} name" required minlength="2" maxlength="150"></div>
<div class="tax-row"><label for="${prefix}-inn">���${prefix === 'patient' ? ' (�� ����稨)' : ''}</label><input id="${prefix}-inn" name="${prefix}-inn" type="text" inputmode="numeric" pattern="[0-9]{12}" maxlength="12" title="��� 䨧��᪮�� ���: 12 ���" data-digits ${prefix === 'tax' ? 'required' : ''}></div>
${dateField(`${prefix}-birth`, '��� ஦�����', year)}`;

export function renderTaxFigma(year = new Date().getFullYear()) {
  const components = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const route = html => nextServiceRoutes(html).replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#contacts"', 'href="index-figma.html#contacts"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
  return nextServiceRoutes(fill(read('templates/tax-figma.html'), {
    HEADER: route(components.HEADER), FOOTER: route(components.FOOTER), DIALOGS: route(components.DIALOGS),
    TAXPAYER_FIELDS: `${personFields('tax', year)}\n<div class="tax-row"><label for="tax-passport">���� � ����� ��ᯮ��</label><input id="tax-passport" name="tax-passport" type="text" inputmode="numeric" pattern="[0-9]{4} [0-9]{6}" maxlength="11" title="����� ���� �ਨ � ���� ��� �����" data-passport required></div>\n${dateField('tax-issued', '��� �뤠� ��ᯮ��', year)}`,
    PATIENT_FIELDS: personFields('patient', year), PATIENT_ISSUED: dateField('patient-issued', '��� �뤠� ���㬥��', year),
    YEARS: [year - 3, year - 2, year - 1].map(value => `<label><input type="checkbox" name="period" value="${value}"><span>${value}</span></label>`).join(''),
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
