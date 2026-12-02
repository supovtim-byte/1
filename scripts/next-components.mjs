import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const template = name => fs.readFileSync(path.join(root, 'templates/next', `${name}.html`), 'utf8').trim();
const fill = (text, values) => text.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
  assert.ok(Object.hasOwn(values, key), `Unknown common component slot ${key}`);
  return values[key];
});

export function renderBookingForm(prefix, drawer = false) {
  return fill(template('booking-form'), {
    PREFIX: prefix,
    COMMENT_FIELD: drawer ? '<label class="field comment-field"><span class="sr-only">Комментарий</span><textarea name="comment" placeholder="Комментарий" maxlength="2000" rows="3"></textarea></label>' : '',
    CONSENT_COPY: drawer
      ? 'Ознакомлен с <a class="text-link" href="https://metelitsa-dent.ru/agreement/" target="_blank" rel="noopener">Политикой конфиденциальности</a> и предоставляю согласие на <a class="text-link" href="https://metelitsa-dent.ru/agreement/" target="_blank" rel="noopener">обработку персональных данных</a>'
      : 'Согласен с <a href="https://metelitsa-dent.ru/agreement/" target="_blank" rel="noopener">политикой конфиденциальности</a> и обработкой персональных данных',
    SUBMIT_LABEL: drawer ? 'записаться' : 'позвоните мне',
  });
}

// Reuse the actual source snapshot; Figma examples never supply scores or counts.
export function renderSourceRatings(source) {
  const cards = ['yandex', '2gis'].map(id => {
    const card = [...source.matchAll(/<li><a class="clinic-rating-card"[\s\S]*?<\/a><\/li>/g)]
      .map(match => match[0]).find(card => card.includes(`data-rating-source="${id}"`));
    assert.ok(card, `Missing source rating ${id}`);
    const score = card.match(/data-rating="([\d.]+)"/)?.[1];
    assert.ok(score, `Missing rating score ${id}`);
    return card.replace('class="clinic-rating-stars"', 'class="home-rating-star"')
      .replace(/(<span class="home-rating-star"[^>]*><\/span>)/, `$1<span class="home-rating-score" aria-hidden="true">${score}</span>`);
  });
  return `<ul class="clinic-ratings-grid home-review-ratings" id="clinic-ratings" aria-label="Рейтинги клиники">${cards.join('\n')}</ul>`;
}

export function nextComponents(home, source) {
  const section = id => home.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0] ?? '';
  return {
    HEADER: template('header'), FOOTER: template('footer'), DOCTORS: section('doctors'),
    REVIEWS: section('reviews').replace(/<ul class="clinic-ratings-grid home-review-ratings"[\s\S]*?<\/ul>/, renderSourceRatings(source)),
    APPOINTMENT: fill(template('appointment'), { FORM: renderBookingForm('appointment') }),
    DIALOGS: fill(template('dialogs'), { BOOKING_FORM: renderBookingForm('booking', true) }),
  };
}
