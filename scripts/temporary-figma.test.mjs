import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {nextRoutes, temporaryRoutes, nextHref} from './next-routes.mjs';
const read = file => fs.readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
const htmlFiles = new Map(fs.readdirSync(new URL('../dist/', import.meta.url)).filter(f => f.endsWith('.html')).map(f => [f, read(f)]));
const hrefs = html => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(m => m[1]);
test('all active Metelitsa 2 routes and functional anchors exist; no link falls back to the first site', () => {
  for (const [legacy, target] of nextRoutes) {
    assert.ok(htmlFiles.has(legacy), legacy);
    assert.ok(htmlFiles.has(target), target);
    assert.equal(nextHref(legacy + '?x=1#anchor'), target + '?x=1#anchor');
  }
  const verify = (href, source) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
    const [path, , anchor] = href.match(/^([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/).slice(1);
    const dest = path || source;
    if (!dest.endsWith('.html')) return;
    assert.ok(dest.endsWith('-figma.html'), source + ': ' + href);
    assert.ok(htmlFiles.has(dest), source + ': ' + href);
    if (anchor) assert.ok(htmlFiles.get(dest).includes('id="' + decodeURIComponent(anchor) + '"'), source + ': ' + href);
  };
  for (const [name, html] of htmlFiles) if (name.endsWith('-figma.html')) {
    for (const href of hrefs(html)) verify(href, name);
  }
  const context = {window:{}};
  vm.runInNewContext(read('search-index-figma.js'), context);
  for (const entry of context.window.METELITSA_SEARCH_INDEX) verify(entry.href, 'index-figma.html');
  for (const target of temporaryRoutes.values()) assert.ok(context.window.METELITSA_SEARCH_INDEX.some(entry => entry.href === target), target);
});
test('temporary pages retain legacy main content and external links while using isolated shared chrome', () => {
  for (const [source, target] of temporaryRoutes) {
    const legacy = read(source), next = read(target);
    if (source === 'reviews.html') continue;
    assert.match(next, /<main\b[^>]*class="legacy-content /);
    assert.match(next, /src="next-common.js/);
    assert.match(next, /src="search-index-figma.js/);
    assert.doesNotMatch(next, /src="site\.js|src="legacy-next-ui\.js|href="styles\.css/);
    assert.match(next, /id="booking-dialog"/);
    assert.match(next, /id="site-search"/);
    assert.match(next, /data-mobile-menu/);
    assert.match(next, /class="mobile-site-toolbar mobile-site-toolbar--floating/);
    assert.match(next, /href="next-common\.css\?v=[a-f0-9]+"/);
    assert.doesNotMatch(next, /temporary-next-common\.css|temporary-mobile-book/);
    if (source === 'detyam.html') assert.match(next, /mobile-site-toolbar--light/);
    let originalMain = legacy.match(/<main\b[\s\S]*?<\/main>/)[0];
    const currentMain = next.match(/<main\b[\s\S]*?<\/main>/)[0];
    if (source === 'doctors.html' || source === 'uslugi.html') {
      originalMain = originalMain.replace(/\s*<section\b[^>]*\bid="appointment"[^>]*>[\s\S]*?<\/section>/, '');
      assert.doesNotMatch(currentMain, /id="appointment(?:-form)?"/);
      assert.match(next, /href="#booking-dialog" data-book/);
    }
    if (source === 'contacts.html') {
      originalMain = originalMain.replace(/\s*<section class="contacts-requisites section-shell" id="requisites"[^>]*>[\s\S]*?<\/section>/, '');
      assert.doesNotMatch(currentMain, /contacts-requisites|Учредители/);
      assert.match(next, /href="documents-figma\.html">Документы и лицензия<\/a>/);
      const documents = read('documents-figma.html');
      for (const label of ['Полное наименование','ОГРН','ИНН / КПП','Юридический адрес','Адрес медицинской деятельности','Лицензия','Лицензирующий орган','Генеральный директор']) {
        assert.ok(documents.includes('<dt>' + label + '</dt>'), label);
      }
    }
    if (source === 'detyam.html') {
      originalMain = originalMain.replace(/\s*<div class="hero-aside">[\s\S]*?<\/a>\s*<\/div>(?=\s*<\/div>\s*<\/section>)/, '');
      const hero = currentMain.match(/<section class="hero-screen children-hero-screen"[\s\S]*?<\/section>/)[0];
      assert.match(hero, /<h1 id="children-title">Лечим детские зубы и помогаем освоиться<\/h1>/);
      assert.equal([...hero.matchAll(/Лечим детские зубы/g)].length, 1);
      assert.doesNotMatch(hero, /hero-aside|rating-stars|hero-address|rating-panel/);
    }
    for (const href of hrefs(originalMain)) if (/^(?:https?:|mailto:|tel:)/.test(href)) assert.ok(currentMain.includes('href="' + href + '"'), target + ': ' + href);
    for (const [, id] of originalMain.matchAll(/\bid="([^"]+)"/g)) assert.ok(currentMain.includes('id="' + id + '"'), target + ': ' + id);
    for (const [, href] of next.matchAll(/<link rel="stylesheet" href="([^"?]+)[^"]*"/g)) assert.ok(fs.existsSync(new URL('../dist/' + href, import.meta.url)), href);
  }
});


test('reviews page uses shared cards, all platform ratings and no video section', () => {
  const next = read('reviews-figma.html');
      assert.match(next, /class="next-page next-reviews-page"/);
      assert.match(next, /id="reviews-title">Отзывы<\/h1>/);
      assert.doesNotMatch(next, /reviews-video-section|data-video-review|Истории наших|Пациенты о нас/);
      for (const id of ['yandex','2gis','zoon','otzovik']) assert.ok(next.includes('data-rating-source="' + id + '"'));
      const cards = next.match(/<div class="reviews-page-grid">([\s\S]*?)<\/section>/)[1];
      assert.doesNotMatch(cards, /yandex\.ru|home-review-photo|review-source/);
      assert.match(next, /id="appointment"/);
      assert.match(next, /src="next-common.js/);
      assert.match(next, /src="next-home.js/);
});

test('catalogue service links point to real price groups and matching row indices', () => {
  const services = JSON.parse(fs.readFileSync(new URL('../data/services.json', import.meta.url), 'utf8')).services;
  const targets = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-price-targets.json', import.meta.url), 'utf8'));
  const copy = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-service-copy.json', import.meta.url), 'utf8'));
  const catalogue = read('uslugi-figma.html');
  for (const service of services) {
    const card = catalogue.match(new RegExp('<article class="direction-card" id="' + service.id + '"[\\s\\S]*?</article>'))[0];
    const links = hrefs(card.match(/<details class="direction-details">[\s\S]*?<\/details>/)[0]);
    const items = copy[service.id]?.catalogItems || service.items;
    assert.equal(links.length, items.length);
    for (const [index, item] of items.entries()) {
      const target = targets[service.id][item.id];
      const url = new URL(links[index], 'https://example.com/');
      assert.equal(url.hash, '#' + target.anchor);
      const html = read(url.pathname.slice(1));
      assert.ok(html.includes('id="' + target.anchor + '"'));
      if (!target.rows.length) continue;
      assert.equal(url.searchParams.get('price-rows'), target.rows.join(','));
      const start = html.indexOf('id="' + target.anchor + '"');
      const dl = html.slice(start).match(/<dl\b[^>]*>[\s\S]*?<\/dl>/)[0];
      const count = [...dl.matchAll(/<dt>/g)].length;
      assert.ok(target.rows.every(n => Number.isInteger(n) && n >= 0 && n < count), links[index]);
    }
  }
  assert.match(catalogue, /price-rows=8#price-group-caries">Лечение под микроскопом/);
});


test('all Metelitsa 2 routes use the same mobile menu control and versioned shared chrome', () => {
  const pages = [...new Set([...nextRoutes.values(), 'vacancies-figma.html'])];
  const home = read('index-figma.html');
  const sharedCss = home.match(/href="(next-common\.css\?v=[a-f0-9]+)"/)[1];
  const sharedJs = home.match(/src="(next-common\.js\?v=[a-f0-9]+)"/)[1];
  const menu = home.match(/<button class="mobile-site-menu"[^>]*>[\s\S]*?<\/button>/)[0];
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes('href="' + sharedCss + '"'), page);
    assert.ok(html.includes('src="' + sharedJs + '"'), page);
    assert.ok(html.includes(menu), page);
    assert.equal([...html.matchAll(/\bdata-mobile-menu\b/g)].length, 1, page);
    assert.doesNotMatch(html, /next-mobile-toolbar:|temporary-next-common\.css/, page);
  }
});
