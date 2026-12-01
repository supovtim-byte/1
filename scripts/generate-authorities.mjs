import fs from 'node:fs';
import assert from 'node:assert/strict';
import { escapeHtml as e } from './generate-doctors.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const data = JSON.parse(read('data/authorities.json'));
const ids = new Set();
function link(href, protocols = ['https:']) {
  const url = new URL(href);
  assert.ok(protocols.includes(url.protocol) && !url.username && !url.password, 'Invalid authority contact URL');
  return e(href);
}
const authorities = data.authorities.map(authority => {
  assert.match(authority.id, /^[a-z][a-z-]+$/);
  assert.ok(!ids.has(authority.id), 'Duplicate authority');
  ids.add(authority.id);
  assert.ok(authority.name && authority.shortTitle && authority.contacts.length && authority.sources.length);
  const contacts = authority.contacts.map(contact => {
    assert.ok(contact.label && contact.value);
    const value = contact.href ? `<a class="text-link" href="${link(contact.href, ['tel:', 'mailto:'])}">${e(contact.value)}</a>` : e(contact.value);
    return `<div><dt>${e(contact.label)}</dt><dd>${value}</dd></div>`;
  }).join('\n');
  return `<section class="authority-card" id="${e(authority.id)}" aria-labelledby="${e(authority.id)}-title">
<h2 id="${e(authority.id)}-title">${e(authority.shortTitle)}</h2>
<p class="authority-name">${e(authority.name)}</p>
<dl class="organization-details">${contacts}</dl>
<a class="text-link authority-website" href="${link(authority.website)}" target="_blank" rel="noopener">Официальный сайт<span class="sr-only"> — ${e(authority.shortTitle)}, откроется в новой вкладке</span></a>
</section>`;
}).join('\n');
const values = {
  NAVIGATION: data.authorities.map(a => `<a href="#${e(a.id)}">${e(a.shortTitle)}</a>`).join('\n'),
  AUTHORITIES: `<div class="authorities-list">${authorities}</div>`,
};
const html = read('templates/authorities.html').replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), `Unknown authorities template key: ${key}`);
  return values[key];
});
assert.ok(!html.includes('{{'), 'Unfilled authorities template');
const target = new URL('dist/kontroliruyushchie-organy.html', root);
if (process.argv.includes('--check')) assert.equal(fs.readFileSync(target, 'utf8'), html, 'Regenerate authorities page: npm run build');
else fs.writeFileSync(target, html);
console.log(`Authorities page: ${data.authorities.length} organizations.`);
