import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml as esc } from './generate-doctors.mjs';
import { fill, nextComponents } from './next-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
export const noOrphans = text => String(text).replace(/(^|[\s>])(в|во|и|а|с|со|к|у|о|об|от|до|на|не|по|за|из) /gim, '$1$2\u00a0').replace(/(\d) (?=\d{3}|₽)/g, '$1\u00a0');
import { nextServiceRoutes } from './next-routes.mjs';
export { nextServiceRoutes } from './next-routes.mjs';
export const serviceControls = label => `<div class="carousel-controls" aria-label="Прокрутка ${esc(label)}"><button class="icon-button" type="button" data-prev aria-label="Назад"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button><button class="icon-button" type="button" data-next aria-label="Вперёд"><img src="assets/Стрелка промотать вперёд (Stroke).svg" width="13" height="23" alt=""></button></div>`;
export const serviceImage = (item, cls = '', eager = false) => `<img class="${cls}" src="${esc(item.src)}"${item.width ? ` width="${item.width}" height="${item.height}"` : ''} alt="${esc(item.alt || '')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} draggable="false">`;
export function serviceHero(data) {
  return `<section class="service-hero section-shell" id="top" aria-labelledby="service-title">
    <div class="service-mobile-toolbar"><a href="index-figma.html" aria-label="Метелица — на главную"><img src="assets/лого.svg" width="241" height="41" alt="Метелица"></a><button type="button" data-mobile-menu aria-label="Открыть меню" aria-haspopup="dialog" aria-expanded="false" aria-controls="mobile-navigation"><span class="menu-icon" aria-hidden="true"></span></button></div>
    <a class="service-back" href="uslugi.html"><span class="service-back-icon" aria-hidden="true"></span>Услуги</a>
    <div class="service-hero-copy"><h1 id="service-title">${data.titleHtml || noOrphans(esc(data.title))}</h1>${data.lead ? `<p class="service-hero-lead">${noOrphans(esc(data.lead))}</p>` : ''}<div class="service-hero-actions"><a class="button button-service" href="#appointment" data-book="${esc(data.title)}"><span class="button-label">записаться</span></a><a class="text-link" href="#prices">Цены</a></div></div>
    <div class="service-hero-photo">${serviceImage(data.hero, '', true)}</div>
  </section>`;
}
export function serviceSection({id, title, titleHtml, aside = '', body, className = ''}) {
  return `<section class="service-split service-content-section section-shell ${className}" id="${id}" aria-labelledby="${id}-title"><div class="service-heading-rail" data-sticky-heading><h2 id="${id}-title">${titleHtml || noOrphans(esc(title))}</h2>${aside ? `<div class="service-heading-extra" data-sticky-extra>${aside}</div>` : ''}</div><div class="service-section-body">${body}</div></section>`;
}
export function serviceVideo(video, badge = '') {
  if (!video?.kinescope && !video?.src) return '';
  const ratio = video.aspectRatio || (video.poster?.width && video.poster?.height ? video.poster.width/video.poster.height : 16/9);
  const attrs = (video.kinescope ? `data-service-kinescope="${esc(video.kinescope)}"` : `data-service-video-src="${esc(video.src)}"`) + ` data-video-ratio="${ratio}"`;
  return `<button type="button" class="service-video-card" ${attrs} data-video-title="${esc(video.title)}" aria-label="Смотреть видео: ${esc(video.title)}">${serviceImage(video.poster, 'service-video-poster')}${badge ? `<span class="service-video-badge">${esc(badge)}</span>` : ''}<span class="service-video-play" aria-hidden="true"></span></button>`;
}
export function serviceMethod(method) {
  const parts = [
    {label:'В каких случаях применяется', html:`<ul class="service-signs">${method.indications.map(s=>`<li>${noOrphans(esc(s))}</li>`).join('')}</ul>`},
    ...(method.preparation ? [{label:'Подготовка и завершение',html:`<p>${noOrphans(esc(method.preparation))}</p>`}] : []),
    ...(method.steps ? [{label:'Как проходит лечение',html:`<ol>${method.steps.map(s=>`<li>${noOrphans(esc(s))}</li>`).join('')}</ol>`}] : []),
    {label:'Безопасность',html:`<p>${noOrphans(esc(method.safety))}</p>`},
  ];
  return serviceSection({id:method.id,title:method.title,className:'service-method',body:`<div class="service-method-media"><div class="service-method-image">${serviceImage(method.image)}</div>${serviceVideo(method.video,method.id==='sedation'?'Отзыв':'Процесс')}</div><div class="service-method-copy">${method.description.map(p=>`<p>${noOrphans(esc(p))}</p>`).join('')}</div><div class="service-disclosures">${parts.map((p,i)=>`<details data-smooth-disclosure name="${method.id}-details"><summary><span>${p.label}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy">${p.html}</div></details>`).join('')}</div>`});
}
export function servicePriceRows(rows) {
  return `<dl class="service-static-rows">${rows.map(row=>{
    const price = row.price.replace(/^([\d\s]+)\s*([–—-])\s*([\d\s]+₽)$/, (_,a,d,b)=>`<span class="price-range"><span class="price-range-bound">${a.trim()} ${d}</span> <span class="price-range-bound">${b.trim()}</span></span>`);
    return `<div><dt>${noOrphans(esc(row.label))}</dt><dd>${row.previousPrice?`<del>${noOrphans(esc(row.previousPrice))}</del> `:''}${noOrphans(price)}</dd></div>`;
  }).join('')}</dl>`;
}
export function servicePriceFrom(rows) {
  const amounts = rows.map(row => {
    const value = row.price.replace(/<del\b[^>]*>[\s\S]*?<\/del>/g, '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').match(/\d[\d\s\u00a0\u202f]*/)?.[0];
    return value ? Number(value.replace(/\s/g, '')) : NaN;
  }).filter(Number.isFinite);
  return amounts.length ? `от ${new Intl.NumberFormat('ru-RU').format(Math.min(...amounts))} ₽` : '';
}
// Price display follows the service's content, with an explicit override for editors.
export function servicePrices(groups, mode = 'auto', prefix = 'service') {
  if (!groups.length) return '';
  const layout = mode === 'auto' ? groups.length===1?'plain':groups.length<=2 && groups.every(g=>g.rows.length<=4)?'open':'accordion' : mode;
  if (layout==='plain') return `<div class="service-prices-plain">${groups.map(g=>servicePriceRows(g.rows)).join('')}</div>`;
  return `<div class="service-price-groups service-price-groups--${layout}">${groups.map((g,i)=> layout==='open' ? `<section class="service-open-price" aria-labelledby="${prefix}-price-${i}"><h3 id="${prefix}-price-${i}">${noOrphans(esc(g.title))}</h3>${servicePriceRows(g.rows)}</section>` : `<details data-smooth-disclosure name="${prefix}-prices"><summary><span>${noOrphans(esc(g.title))}</span><span class="treatment-price">${noOrphans(esc(g.fromPrice || servicePriceFrom(g.rows)))}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy">${g.description?`<p>${noOrphans(esc(g.description))}</p>`:''}${servicePriceRows(g.rows)}</div></details>`).join('')}</div>`;
}
export function serviceCases(cases, prefix='results') {
  if (!cases.length) return '';
  return `<section class="section deck section-shell service-results" id="${prefix}" aria-labelledby="${prefix}-title" data-carousel><div class="section-heading"><h2 id="${prefix}-title">Что можно вылечить во&nbsp;сне</h2>${serviceControls('результатов лечения')}</div><div class="carousel service-case-track" tabindex="0" aria-label="Результаты лечения до и после">${cases.map((c,i)=>`<article class="service-case-card"><div class="service-comparison" data-comparison style="--compare-position:50%"><div class="service-comparison-after">${serviceImage(c.after)}</div><div class="service-comparison-before">${serviceImage(c.before)}</div><span class="service-comparison-label service-comparison-label--before">До</span><span class="service-comparison-label service-comparison-label--after">После</span><span class="service-comparison-handle" aria-hidden="true"><img src="assets/next-compare-handle.svg" width="34" height="34" alt=""></span><input type="range" min="0" max="100" value="50" class="service-comparison-range" data-compare-control aria-label="Сравнить фотографии до и после лечения, случай ${i+1}"></div><h3>${noOrphans(esc(c.title || 'Результат лечения во сне'))}</h3><button class="text-link service-case-more" type="button" data-service-case aria-haspopup="dialog" aria-controls="service-media-dialog">подробнее</button></article>`).join('')}</div></section>`;
}
export function serviceReviewCards(reviews) {
  return reviews.map((r,i)=>`<article class="service-review-card service-review-card--${r.type||'text'}">${r.author?`<h3><button type="button" data-service-review="${esc(r.id)}" aria-haspopup="dialog" aria-label="Читать отзыв: ${esc(r.author)}">${esc(r.author)}</button></h3>`:''}${r.date?`<time datetime="${r.date}">${new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date))}</time>`:''}${r.text?`<div class="service-review-excerpt"><p>${noOrphans(esc(r.text))}</p></div><template data-service-review-text>${esc(r.text)}</template>`:''}${r.video?serviceVideo(r.video):''}${r.screenshots?.length?`<div class="service-review-screenshots">${r.screenshots.map((image,n)=>`<button type="button" data-service-image="${esc(image.src)}" data-image-title="${esc(r.author ? `Отзыв: ${r.author}` : 'Отзыв об услуге')}" aria-label="Увеличить скриншот отзыва${r.screenshots.length>1?`, часть ${n+1}`:''}">${serviceImage(image)}</button>`).join('')}</div>`:''}</article>`).join('');
}
export function serviceReviews(reviews, {id='reviews',title='Отзывы об услуге'}={}) {
  if (!reviews.length) return '';
  return `<section class="section deck section-shell service-reviews" id="${id}" aria-labelledby="${id}-title" data-carousel><div class="section-heading"><h2 id="${id}-title">${esc(title)}</h2>${serviceControls('отзывов')}</div><div class="carousel service-review-track" tabindex="0" aria-label="Отзывы об услуге">${serviceReviewCards(reviews)}</div><div class="home-deck-footer"><a class="text-link" href="reviews.html">Все отзывы</a></div></section>`;
}
export const serviceDialogs = `<dialog class="drawer service-media-dialog" id="service-media-dialog" aria-labelledby="service-media-title"><div class="drawer-panel"><button class="drawer-close" type="button" data-drawer-close aria-label="Закрыть"></button><div class="drawer-body"><h2 id="service-media-title" tabindex="-1"></h2><div class="service-media-dialog-content" data-service-media-content></div></div></div></dialog>`;
export function renderNextServicePage(data, sections, {prototypes=false}={}) {
  const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
  const result = fill(read('templates/service-figma.html'), {
    TITLE:esc(data.title), DESCRIPTION:esc(data.description||data.lead||data.title), ROBOTS:prototypes?'<meta name="robots" content="noindex, nofollow">':'',PAGE_CLASS:prototypes?'service-prototypes-page':'',
    ...common, HEADER:common.HEADER.replace('href="#top"','href="index-figma.html"').replace('href="#about"','href="index-figma.html#about"'),
    DIALOGS:common.DIALOGS.replace('href="#about"','href="index-figma.html#about"'), HERO:serviceHero(data), SECTIONS:sections, SERVICE_DIALOGS:serviceDialogs,
  });
  return nextServiceRoutes(result).replace(/[ \t]+$/gm,'');
}
