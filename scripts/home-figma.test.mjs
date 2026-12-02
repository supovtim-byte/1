import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { renderHomeFigma } from './generate-home-figma.mjs';
import { renderBookingForm } from './next-components.mjs';

const html = renderHomeFigma();
test('Figma homepage has its own assets and preserves both previous homepages', () => {
  assert.match(html, /class="metelitsa-next"/);
  const styles = [...html.matchAll(/rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
  assert.deepEqual(styles, ['next-common.css', 'next-home.css']);
  const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  assert.deepEqual(scripts, ['search-index.js', 'next-common.js', 'next-home.js']);
  assert.ok(fs.existsSync(new URL('../dist/index.html', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../dist/index-new.html', import.meta.url)));
  for (const id of ['top', 'about', 'services', 'doctors', 'reviews', 'faq', 'contacts', 'appointment']) {
    assert.ok(html.includes(`id="${id}"`), `Missing ${id}`);
  }
  assert.match(html, /assets\/home-team.jpg/);
  assert.match(html, /href="doctor-sizonec.html/);
  assert.match(html, /Онлайн-отправка заявки пока не подключена/);
});

test('review cards have full-text data and no source links', () => {
  for (const [card] of html.matchAll(/<article class="review-card\b[\s\S]*?<\/article>/g)) {
    assert.doesNotMatch(card, /<a\b|href=|yandex\./);
    assert.match(card, /<template data-review-text>/);
  }
  const script = fs.readFileSync(new URL('../dist/next-common.js', import.meta.url), 'utf8');
  assert.doesNotMatch(script.match(/function enableReviewDialog\(\)[\s\S]*?enableReviewDialog\(\);/)[0], /source\.href|link\.href/);
});

test('homepage CSS does not define shared components; reviews have no hover background', () => {
  const common = fs.readFileSync(new URL('../dist/next-common.css', import.meta.url), 'utf8');
  const page = fs.readFileSync(new URL('../dist/next-home.css', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /\.(?:site-header|site-footer|doctor-card|review-card|field|button|appointment)[^{}]*\{/);
  assert.doesNotMatch(common, /(?:review-card--interactive|clinic-rating-card):hover[^{}]*\{[^{}]*background/);
});

test('ratings use Yandex and 2GIS source data and address contains three unbreakable lines', () => {
  assert.deepEqual([...html.matchAll(/data-rating-source="([^"]+)"/g)].map(m => m[1]), ['yandex', '2gis']);
  const address = html.match(/<a class="hero-address"[\s\S]*?<\/a>/)[0];
  assert.equal([...address.matchAll(/class="hero-address-line"/g)].length, 3);
  assert.match(html, /от&nbsp;возраста/);
  assert.doesNotMatch(html, /Построить маршрут/);
});

test('inline and drawer bookings share one form template with distinct accessible IDs', () => {
  for (const prefix of ['appointment', 'booking']) {
    assert.ok(html.includes(renderBookingForm(prefix, prefix === 'booking')));
    for (const suffix of ['phone', 'name', 'consent']) assert.match(html, new RegExp(`id="${prefix}-${suffix}"`));
  }
  assert.match(html, /class="drawer booking-drawer/);
  assert.match(html, /name="comment"/);
  assert.match(html, /assets\/next-vk\.svg/);
  assert.match(html, /assets\/next-telegram\.svg/);
});
