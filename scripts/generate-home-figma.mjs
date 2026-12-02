import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { renderHomeNew } from './generate-home-new.mjs';
import { nextComponents } from './next-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

export function renderHomeFigma() {
  const home = renderHomeNew();
  const section = id => {
    const result = home.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`));
    assert.ok(result, `Missing homepage section ${id}`);
    return result[0];
  };
  const yandex = home.match(/<a class="clinic-rating-card"[^>]*data-rating-source="yandex"[\s\S]*?<\/a>/)?.[0];
  const ratingCount = yandex?.match(/class="clinic-rating-count">([^<]+)/)?.[1];
  const ratingScore = yandex?.match(/class="home-rating-score"[^>]*>([^<]+)/)?.[1];
  assert.ok(ratingCount && ratingScore, 'Missing source rating data');
  const currentRating = markup => markup
    .replace(/(<span class="mobile-rating-score">)[^<]+/, `$1${ratingScore}`)
    .replace(/\d[\d\s+]* оценок на Яндекс/, 'Яндекс Карты')
    .replace(/Более [\d\s]+ отзывов/, ratingCount)
    .replace(/Рейтинг клиники [\d.]+ из 5/, `Рейтинг клиники ${ratingScore} из 5`)
    .replace(/(<p class="rating-value">)[^<]+/, `$1${ratingScore}`);
  const head = home.match(/<head>[\s\S]*?<\/head>/)[0]
    .replace(/\s*<(?:link\b[^>]*rel="stylesheet"[^>]*|script\b[^>]*>[\s\S]*?<\/script)>?/g, '')
    .replace('<title>Стоматология «Метелица» — новая главная</title>', '<title>Стоматология «Метелица» — новая версия</title>')
    .replace('</head>', '  <link rel="stylesheet" href="next-common.css?v=20261202-figma2">\n  <link rel="stylesheet" href="next-home.css?v=20261202-figma2">\n  <script src="search-index.js" defer></script>\n  <script src="next-common.js?v=20261202-figma2" defer></script>\n  <script src="next-home.js?v=20261202-figma2" defer></script>\n</head>');
  const values = {
    ...nextComponents(home, read('dist/index.html')), HEAD: head,
    HERO: currentRating(section('top'))
      .replace('assets/home-hero-013.jpg', 'assets/home-team.jpg')
      .replace('width="2000" height="1333"', 'width="2100" height="1400"')
      .replace('alt="Приём пациента в стоматологии «Метелица»"', 'alt="Команда стоматологии «Метелица»"')
      .replace(/<a class="hero-address"[\s\S]*?<\/a>/,
        '<a class="hero-address" href="contacts.html"><span class="hero-address-line">Санкт-Петербург,</span><span class="hero-address-line">Обуховской обороны, 271 Ж</span><span class="hero-address-line">м. Обухово, м. Пролетарская</span></a>'),
    MOBILE_RATING: currentRating(home.match(/<a class="mobile-rating\b[\s\S]*?<\/a>/)[0]),
    SERVICES: section('services'),
    FAQ: section('faq'),
    CONTACTS: section('contacts').replace('</address>', '</address>\n      <div class="next-routes"><h3>Как доехать</h3>' +
      '<details><summary>От метро Обухово<span class="faq-icon" aria-hidden="true"></span></summary><p>В будни от метро «Обухово» ходит бесплатный автобус до бизнес-центра «Обуховъ». Поездка занимает несколько минут.</p></details>' +
      '<details><summary>Общественным транспортом<span class="faq-icon" aria-hidden="true"></span></summary><p>Трамваи № 24 и 27 останавливаются у БЦ «Обуховъ» на проспекте Обуховской Обороны, между станциями «Пролетарская» и «Рыбацкое».</p></details></div>'),
  };
  const result = read('templates/home-figma.html').replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    assert.ok(Object.hasOwn(values, key), `Unknown template slot ${key}`);
    return values[key];
  });
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result), 'Unexpanded template slot');
  assert.ok(!/(?:href="(?:styles|home-new)\.css|src="(?:site|home-new)\.js)/.test(result), 'Legacy styling or scripts leaked into the next version');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Supported option: --check');
  const target = path.join(root, 'dist/index-figma.html');
  const result = renderHomeFigma();
  if (process.argv.includes('--check')) assert.equal(read('dist/index-figma.html'), result, 'Regenerate Figma homepage: npm run build');
  else fs.writeFileSync(target, result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} isolated homepage index-figma.html.`);
}
