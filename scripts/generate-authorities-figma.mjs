import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { fill, nextComponents } from './next-components.mjs';
import { escapeHtml as e } from './generate-doctors.mjs';
import { nextServiceRoutes } from './next-service-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
export function renderAuthoritiesFigma() {
  const data = JSON.parse(read('data/metelitsa-2-authorities.json'));
  const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const row = (label, value) => `<div class="authority-contact"><dt>${e(label)}</dt><dd>${value}</dd></div>`;
  const sections = data.authorities.map(a => {
    const contacts = a.contacts.map(c => row(c.label, c.href ? `<a href="${e(c.href)}">${e(c.value)}</a>` : e(c.value))).join('\n');
    return `<section class="authority-section" aria-labelledby="${e(a.id)}-title">
      <div class="authority-heading"><h2 id="${e(a.id)}-title">${e(a.shortTitle)}</h2><p>${e(a.name)}</p></div>
      <dl class="authority-contacts">${contacts}
      ${row('Официальный сайт', `<a href="${e(a.website)}" target="_blank" rel="noopener">${e(a.website.replace(/^https?:\/\/(www\.)?/, ''))}</a>`)}</dl>
    </section>`;
  }).join('\n');
  return nextServiceRoutes(fill(read('templates/authorities-figma.html'), {
    HEADER:common.HEADER.replace('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"'),
    FOOTER:common.FOOTER.replaceAll('href="kontroliruyushchie-organy.html"', 'href="kontroliruyushchie-organy-figma.html"'),
    DIALOGS:common.DIALOGS.replaceAll('href="#about"', 'href="index-figma.html#about"'),
    AUTHORITIES:sections,
  }));
}
export function generateAuthoritiesFigma({check=false}={}) {
  const html = renderAuthoritiesFigma();
  const file = path.join(root, 'dist/kontroliruyushchie-organy-figma.html');
  if (check) assert.equal(fs.readFileSync(file, 'utf8'), html, 'Regenerate authorities Figma page');
  else fs.writeFileSync(file, html);
  console.log(`${check ? 'Verified' : 'Generated'} Metelitsa 2 authorities page.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  generateAuthoritiesFigma({check:process.argv.includes('--check')});
}
