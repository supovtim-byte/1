import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { escapeHtml as e } from './generate-doctors.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const list = (items, tag = 'ul') => `<${tag}>${items.map(text => `<li>${e(text)}</li>`).join('')}</${tag}>`;

function localAsset(src, extensions = 'png|jpe?g|webp|svg') {
  assert.equal(typeof src, 'string');
  assert.match(src, new RegExp(`^assets/[a-z0-9-]+\\.(?:${extensions})$`));
  assert.ok(fs.statSync(path.join(root, 'dist', src)).size > 0, `Missing treatment asset: ${src}`);
  return e(src);
}
function image(item, className, { decorative = false, priority = false } = {}) {
  for (const size of [item.width, item.height]) assert.ok(Number.isInteger(size) && size > 0);
  return `<img class="${className}" src="${localAsset(item.src)}" width="${item.width}" height="${item.height}" alt="${decorative ? '' : e(item.alt)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} draggable="false">`;
}
function renderMethod(method) {
  const video = method.video;
  const videoSrc = video.src ? ` data-video-src="${localAsset(video.src, 'mp4|webm')}"` : '';
  const explanation = method.preparation
    ? `<div class="calm-detail"><h3>Подготовка и завершение</h3><p>${e(method.preparation)}</p></div><div class="calm-detail"><h3>Безопасность</h3><p>${e(method.safety)}</p></div>`
    : `<div class="calm-disclosures"><details name="calm-sleep-details"><summary>Как проходит лечение<img src="assets/calm-disclosure.svg" alt=""></summary><div class="calm-disclosure-copy">${list(method.steps, 'ol')}</div></details><div class="calm-disclosure-rule" aria-hidden="true"><img src="assets/calm-disclosure-rule.svg" alt=""></div><details name="calm-sleep-details"><summary>Безопасность<img src="assets/calm-disclosure.svg" alt=""></summary><div class="calm-disclosure-copy"><p>${e(method.safety)}</p></div></details></div>`;
  return `<section class="calm-section calm-method${method.id === 'sleep' ? ' calm-method--sleep' : ''}" id="${e(method.id)}" aria-labelledby="${e(method.id)}-title">
        <div class="calm-method-media">
          ${image(method.image, 'calm-method-photo')}
          <button class="calm-video-preview" type="button" data-video-review data-video-title="${e(video.title)}"${videoSrc} aria-label="${e(video.title)}${video.src ? '' : ' — видео пока недоступно'}" aria-haspopup="dialog" aria-controls="video-review-dialog">
            ${image(video.poster, 'calm-video-poster', { decorative: true })}
            <span class="calm-video-play" aria-hidden="true"><img src="assets/calm-video-play.svg" alt=""></span>
          </button>
        </div>
        <div class="calm-method-copy">
          <h2 id="${e(method.id)}-title">${e(method.title)}</h2>
          <div class="calm-description">${method.description.map(text => `<p>${e(text)}</p>`).join('\n')}</div>
          <div class="calm-detail"><h3>В каких случаях применяется</h3>${list(method.indications)}</div>
          ${explanation}
        </div>
      </section>`;
}

export function renderCalmPage(template, data) {
  assert.deepEqual(data.methods.map(method => method.id), ['sedation', 'sleep']);
  assert.equal(new Set(data.cases.map(item => item.id)).size, data.cases.length);
  assert.equal(new Set(data.reviews.map(item => item.id)).size, data.reviews.length);
  const values = {
    TITLE: e(data.title), LEAD: e(data.lead), HERO: image(data.hero, 'calm-hero-photo', { priority: true }),
    METHODS: data.methods.map(renderMethod).join('\n'),
    RECOVERY_TITLE: e(data.recovery.title), RECOVERY_ITEMS: list(data.recovery.items), RECOVERY_IMAGE: image(data.recovery.image, 'calm-recovery-photo'),
    CASES: data.cases.map((item, index) => {
      assert.match(item.id, /^calm-case-[a-z0-9-]+$/);
      return `<figure class="calm-comparison" id="${item.id}" style="--compare-position:46%">
          <div class="calm-case-layer calm-case-before">${image(item.image, 'calm-case-source', { decorative: true })}</div>
          <div class="calm-case-layer calm-case-after">${image(item.image, 'calm-case-source', { decorative: true })}</div>
          <span class="calm-compare-divider" aria-hidden="true"><img src="assets/calm-compare-handle.svg" width="41" height="41" alt=""></span>
          <input class="calm-compare-control" type="range" min="0" max="100" value="46" aria-label="Сравнить фото до и после лечения — ${index + 1}" aria-describedby="${item.id}-caption" data-calm-compare>
          <figcaption class="sr-only" id="${item.id}-caption">${e(item.image.alt)}. Слева — после лечения, справа — до. Переместите разделитель, чтобы сравнить фотографии.</figcaption>
        </figure>`;
    }).join('\n'),
    REVIEWS: data.reviews.map((item, index) => `<a class="calm-review-image${item.sourceImage ? ' calm-review-image--source' : ''}" href="${localAsset(item.image.src)}" data-calm-review data-review-title="Отзыв об услуге — ${index + 1}" aria-label="Увеличить отзыв об услуге — ${index + 1}" aria-haspopup="dialog" aria-controls="calm-image-dialog">${image(item.image, 'calm-review-screenshot')}</a>`).join('\n'),
  };
  const html = template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    assert.ok(Object.hasOwn(values, key), `Unknown template key: ${key}`);
    return values[key];
  });
  assert.ok(!html.includes('{{'), 'Unfilled calm page template');
  return html;
}

export function generateCalm({ check = false } = {}) {
  const html = renderCalmPage(read('templates/calm-treatment.html'), JSON.parse(read('data/calm-treatment.json')));
  for (const name of ['lechenie-vo-sne.html', 'sedatsiya-i-narkoz.html']) {
    const file = path.join(root, 'dist', name);
    if (check) assert.equal(fs.readFileSync(file, 'utf8'), html, `Regenerate ${name}: npm run build`);
    else fs.writeFileSync(file, html);
  }
  console.log(`${check ? 'Verified' : 'Generated'} treatment page from Figma 619:260.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(arg => arg === '--check'));
  generateCalm({ check: process.argv.includes('--check') });
}
