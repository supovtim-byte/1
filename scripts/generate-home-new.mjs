import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// Run after the existing generators so both versions share current content,
// including the published review/rating snapshots. Never write to index.html.
export function renderHomeNew(home = read('dist/index.html')) {
  const take = (pattern, label) => {
    const match = home.match(pattern);
    assert.ok(match, `Missing homepage ${label}`);
    return match[0];
  };
  const section = id => take(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`), id);
  const head = take(/<head>[\s\S]*?<\/head>/, 'head')
    .replace(/<title>[\s\S]*?<\/title>/, '<title>Стоматология «Метелица» — новая главная</title>')
    .replace('</head>', '  <link rel="stylesheet" href="home-new.css?v=20261130-layout-2">\n  <script src="home-new.js?v=20261130-layout-2" defer></script>\n</head>');
  const header = take(/<header\b[\s\S]*?<\/header>/, 'header')
    .replace('          <a href="contacts.html">Контакты</a>\n', '')
    .replace('<a href="detyam.html">Детям</a>', '<a href="detyam.html">Детям</a>\n        <a href="contacts.html">Контакты</a>');
  const hero = section('top')
    .replace('assets/home-hero-013.jpg', 'assets/home-team.jpg')
    .replace('width="2000" height="1333"', 'width="2100" height="1400"')
    .replace('alt="Приём пациента в стоматологии «Метелица»"', 'alt="Команда стоматологии «Метелица»"');
  const doctors = section('doctors').replace(/\s*<p>Приём временно недоступен<\/p>/g, '');
  const ratings = section('clinic-ratings').replace(/\s*<span class="clinic-rating-count">[\s\S]*?<\/span>/g, '').replace(
    /(<span class="clinic-rating-stars"[^>]*aria-label="Рейтинг ([\d.]+) из 5"[^>]*><\/span>)/g,
    '$1\n          <span class="home-rating-score" aria-hidden="true">$2</span>',
  );
  let reviews = section('reviews').replace(/<article class="review-card[^>]*>[\s\S]*?<\/article>/g, card => {
    const fullText = card.match(/<template data-review-text>([\s\S]*?)<\/template>/)?.[1];
    let updated = fullText ? card.replace(/<p>[\s\S]*?<\/p>/, () => `<p>${fullText}</p>`) : card;
    updated = updated.replace(/<p>([\s\S]*?)<\/p>/, (_, text) => `<p><span class="home-review-text">${text}</span></p>`);
    updated = updated.replace(/(<div class="review-meta">)[\s\S]*?(<\/div>)/, (meta, open, close) =>
      open + (meta.match(/<time\b[^>]*>[\s\S]*?<\/time>/)?.[0] ?? '') + close);
    return updated.replace(/(<article\b[^>]*>)/,
      '$1\n          <img class="home-review-photo" src="assets/review-photo.jpg" width="120" height="120" alt="Интерьер клиники «Метелица»" loading="lazy">');
  });
  if (!reviews.includes('class="review-card')) {
    reviews = reviews.replace('<!-- imported-reviews:end -->', '<!-- imported-reviews:end -->\n        <p class="home-reviews-empty">Отзывы появятся после обновления данных.</p>');
  }
  const values = {
    HEAD: head, HEADER: header, HERO: hero,
    MOBILE_RATING: take(/<a class="mobile-rating\b[\s\S]*?<\/a>/, 'mobile rating'),
    SERVICES: section('services'), DOCTORS: doctors, RATINGS: ratings,
    REVIEWS: reviews, FAQ: section('faq'), CONTACTS: section('contacts'),
    DIRECTIONS: section('how-to-get'),
    APPOINTMENT: section('appointment').replace('assets/appointment-room.jpg', 'assets/visit.jpg'),
    ABOUT: section('about'),
    FOOTER: take(/<footer\b[\s\S]*?<\/footer>/, 'footer'),
    DIALOGS: home.slice(home.indexOf('  <div class="mobile-actions mobile-dock"'), home.indexOf('</body>')).trimEnd(),
  };
  assert.ok(values.DIALOGS.includes('id="appointment-dialog"'), 'Missing shared dialogs');
  const result = read('templates/home-new.html').replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    assert.ok(Object.hasOwn(values, key), `Unknown home template slot: ${key}`);
    return values[key];
  });
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result), 'Unexpanded template slot');
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'), 'Supported option: --check');
  const target = path.join(root, 'dist/index-new.html');
  const result = renderHomeNew();
  if (process.argv.includes('--check')) {
    assert.ok(fs.existsSync(target) && fs.readFileSync(target, 'utf8') === result, 'Regenerate new homepage: npm run build');
  } else fs.writeFileSync(target, result);
  console.log(`${process.argv.includes('--check') ? 'Verified' : 'Generated'} separate homepage index-new.html.`);
}
