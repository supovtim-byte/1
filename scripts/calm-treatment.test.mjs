import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { renderCalmPage } from './generate-calm.mjs';

const data = JSON.parse(fs.readFileSync(new URL('../data/calm-treatment.json', import.meta.url), 'utf8'));
const template = fs.readFileSync(new URL('../templates/calm-treatment.html', import.meta.url), 'utf8');

test('Figma 684 layout includes the method disclosures, prices, recovery, comparisons and review gallery', () => {
  const html = renderCalmPage(template, data);
  assert.doesNotMatch(html, /class="calm-tags"|class="calm-choice"/);
  for (const method of data.methods) {
    const section = html.match(new RegExp(`<section[^>]+id="${method.id}"[\\s\\S]*?</section>`))[0];
    assert.ok(section.includes(method.image.src));
    assert.ok(section.includes(method.video.poster.src));
    for (const text of method.indications) assert.ok(section.includes(text));
  }
  assert.equal((html.match(/data-kinescope=/g) || []).length, 2);
  assert.doesNotMatch(html, /data-video-src=/);
  const details = [...html.matchAll(/<details\b[^>]*name="calm-(?:sedation|sleep)-details"[^>]*>/g)].map(match => match[0]);
  assert.equal(details.length, 6);
  assert.ok(details.every(tag => !/\sopen(?:[\s=>])/.test(tag)));
  assert.ok(html.indexOf('id="sleep"') < html.indexOf('id="recovery"'));
  assert.ok(html.indexOf('id="recovery"') < html.indexOf('id="cases"'));
  assert.ok(html.indexOf('id="recovery"') < html.indexOf('id="prices"'));
  assert.ok(html.indexOf('id="prices"') < html.indexOf('id="cases"'));
  for (const group of data.prices) for (const row of group.rows) assert.ok(html.includes(row.price));
  assert.ok(html.indexOf('id="cases"') < html.indexOf('id="reviews"'));
  assert.equal((html.match(/data-calm-compare/g) || []).length, 4);
  assert.equal((html.match(/data-calm-review /g) || []).length, 4);
  assert.ok(html.includes(data.recovery.image.src));
  for (const review of data.reviews) assert.ok(html.includes(`href="${review.fullImage || review.image.src}" data-calm-review`));
});

test('content is escaped and images cannot reference missing files, external URLs or invalid dimensions', () => {
  const changed = structuredClone(data);
  changed.methods[0].description[0] = 'Текст <script>alert(1)</script>';
  const html = renderCalmPage(template, changed);
  assert.match(html, /Текст &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>alert/);
  changed.methods[0].image.src = 'https://example.com/image.png';
  assert.throws(() => renderCalmPage(template, changed));
  changed.methods[0].image.src = 'assets/missing-calm-photo.png';
  assert.throws(() => renderCalmPage(template, changed));
  changed.methods[0].image = { ...data.methods[0].image, width: '682" onerror="alert(1)' };
  assert.throws(() => renderCalmPage(template, changed));
});

test('comparison responds to input; review enlargement returns focus and preserves modified link clicks', () => {
  const style = new Map();
  const attributes = new Map();
  const range = { value: '46', events: {}, closest: () => ({ style: { setProperty: (key, value) => style.set(key, value) } }), addEventListener(type, fn) { this.events[type] = fn; }, setAttribute: (key, value) => attributes.set(key, value) };
  let focused = false;
  const title = { textContent: '', focus() {} };
  const image = {};
  const dialog = { events: {}, querySelector: selector => selector === 'h2' ? title : image, showModal() { this.open = true; }, addEventListener(type, fn) { this.events[type] = fn; } };
  const link = { href: 'https://local.test/assets/calm-review-1.png', dataset: { reviewTitle: 'Отзыв 1' }, events: {}, querySelector: () => ({ alt: 'Отзыв пациента' }), focus() { focused = true; }, addEventListener(type, fn) { this.events[type] = fn; } };
  const document = { querySelector: () => dialog, querySelectorAll: selector => selector === '[data-calm-compare]' ? [range] : [link] };
  const script = fs.readFileSync(new URL('../dist/calm-treatment.js', import.meta.url), 'utf8');
  vm.runInNewContext(script, { document });
  assert.equal(style.get('--compare-position'), '46%');
  range.value = '80';
  range.events.input();
  assert.equal(style.get('--compare-position'), '80%');
  assert.match(attributes.get('aria-valuetext'), /80%.*20%/);
  let prevented = false;
  link.events.click({ preventDefault() { prevented = true; } });
  assert.ok(prevented && dialog.open);
  assert.equal(image.src, link.href);
  assert.equal(image.alt, 'Отзыв пациента');
  dialog.events.close();
  assert.ok(focused);
  prevented = false;
  link.events.click({ ctrlKey: true, preventDefault() { prevented = true; } });
  assert.equal(prevented, false);
});
