import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { renderHomeFigma, renderOptimizedHomeFigma } from './generate-home-figma.mjs';
import { renderBookingForm, mergeRatingSnapshot } from './next-components.mjs';

const html = renderHomeFigma();
test('Figma homepage has its own assets and does not require previous homepages', () => {
  assert.match(html, /class="metelitsa-next"/);
  const styles = [...html.matchAll(/rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
  assert.deepEqual(styles, ['next-form-compat.css', 'next-common.css', 'next-home.css']);
  const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  assert.deepEqual(scripts, ['search-index-figma.js', 'next-common.js', 'next-home.js']);
  assert.ok(!fs.existsSync(new URL('../dist/index.html', import.meta.url)));
  assert.ok(!fs.existsSync(new URL('../dist/index-new.html', import.meta.url)));
  for (const id of ['top', 'about', 'services', 'doctors', 'reviews', 'faq', 'contacts', 'appointment']) {
    assert.ok(html.includes(`id="${id}"`), `Missing ${id}`);
  }
  assert.match(html, /assets\/hero-video.mp4.mp4/);
  assert.match(html, /href="doctor-sizonec-figma.html/);
  assert.match(html, /Онлайн-отправка заявки пока не подключена/);
});

test('review cards have full-text data and optional original VK post links', () => {
  for (const [card] of html.matchAll(/<article class="review-card\b[\s\S]*?<\/article>/g)) {
    for (const [, url] of card.matchAll(/href="([^"]+)"/g)) assert.match(url, /^https:\/\/vk\.com\/wall-18568294_\d+$/);
    assert.match(card, /<template data-review-text>/);
    assert.match(card, /^<article[^>]*>\s*<h3>/);
    assert.doesNotMatch(card, /home-review-photo|<img\b/);
  }
  const config = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-shared-reviews.json', import.meta.url), 'utf8'));
  const sourceCards = [...html.matchAll(/<div class="review-meta review-meta--source">([\s\S]*?)<\/div>/g)].map(match => match[1]);
  const linked = config.curatedReviews.filter(card => card.sourceUrl);
  assert.equal(sourceCards.length, linked.length);
  sourceCards.forEach((meta, i) => {
    const card = linked[i];
    assert.ok(meta.includes(`<time datetime="${card.date}">${card.dateLabel.replace(/^Опубликовано\s+/iu, '')}</time>`));
    assert.match(meta, /<\/time> <span class="review-source"><span aria-hidden="true">·<\/span> <a href="[^"]+" target="_blank" rel="noopener noreferrer">ВКонтакте<\/a><\/span>$/);
    assert.ok(meta.includes(`href="${card.sourceUrl}"`));
  });
  assert.doesNotMatch(html, /<time[^>]*>Опубликовано\s/);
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
  assert.match(html, /novalidate/);
  assert.match(html, /data-incomplete="true"/);
  assert.match(html, /assets\/VK\.svg/);
  assert.match(html, /assets\/TG\.svg/);
});

test('home uses identical FAQ questions and answers on desktop and mobile', () => {
  const generator = fs.readFileSync(new URL('./generate-home-figma.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(generator, /renderHomeNew|read\(['"]dist\/index(?:-new)?\.html/);
  const desktop = html.match(/class="faq-list faq-list-desktop">([\s\S]*?)<\/div>/)[1];
  const mobile = html.match(/class="faq-list faq-list-mobile">([\s\S]*?)<\/div>/)[1];
  assert.equal([...desktop.matchAll(/<details\b/g)].length, 6);
  assert.equal(desktop.replaceAll('clinic-faq-desktop', 'clinic-faq-mobile'), mobile);
  assert.match(mobile, /href="nalogovyy-vychet-figma.html"/);
  assert.match(html, /data-book="Сизонец Александра Игоревна"/);
});
test('home uses the seven curated reviews in the approved order, including author roles', () => {
  const cards = [...html.matchAll(/<article class="review-card review-card--imported">[\s\S]*?<h3>(.*?)<\/h3>[\s\S]*?<time datetime="([^"]+)"/g)].map(match => [match[1], match[2]]);
  const config = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-shared-reviews.json', import.meta.url), 'utf8'));
  assert.equal(cards.length, 7);
  assert.deepEqual(cards, config.curatedReviews.map(card => [card.author, card.date]));
  assert.ok(cards.every(([author]) => author.trim()));
  assert.match(html, /Некоторые наши пациенты впервые пришли к нам ещё детьми/);
});

test('appointment gallery renders only supplied images and explicit alternatives', () => {
  const media = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-media.json', import.meta.url), 'utf8'));
  assert.equal(media.appointment.stacks.length, 3);
  assert.deepEqual(media.appointment.sequence, [0, 2, 1]);
  assert.equal(media.appointment.intervalMs, 8000);
  assert.match(html, /data-appointment-gallery data-interval="8000"/);
  const rendered = [...html.matchAll(/<div class="appointment-stack">([\s\S]*?)<\/div>/g)].map(match => match[1]);
  assert.equal(rendered.length, media.appointment.stacks.length);
  media.appointment.stacks.forEach((stack, index) => {
    assert.ok(Array.isArray(stack.alternatives) && stack.alternatives.length <= 3);
    const images = [stack, ...stack.alternatives];
    assert.equal(new Set(images.map(image => image.image)).size, images.length);
    for (const image of images) {
      assert.ok(fs.statSync(new URL('../dist/' + image.image, import.meta.url)).size > 0);
      assert.ok(typeof image.alt === 'string' && image.alt.trim());
    }
    const sources = [...rendered[index].matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(sources, images.map(image => image.image));
    const alternatives = rendered[index].match(/<template data-gallery-alternatives>([\s\S]*?)<\/template>/);
    assert.ok(alternatives);
    assert.deepEqual([...alternatives[1].matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]), stack.alternatives.map(image => image.image));
  });
  assert.match(html, /<video[^>]+autoplay muted loop playsinline/);
  assert.doesNotMatch(html, /mobile-dock/);
});


test('appointment photos support timed and manual changes without moving the form', async () => {
  const source = fs.readFileSync(new URL('../dist/next-home.js', import.meta.url), 'utf8');
  const start = source.indexOf('// Change exactly one eligible stack');
  const end = source.indexOf('// Keep the still image', start);
  const img = (src, alt) => ({src, alt, width:427, height:780, getAttribute:() => src});
  const makeStack = (index) => {
    const current = img('first-' + index, 'First');
    const alternate = img('next-' + index, 'Next');
    return {
      current, dataset:{}, handlers:{}, attrs:{},
      querySelector(selector) {
        return selector === 'template' ? {content:{querySelectorAll:() => [alternate]}} : current;
      },
      append() {}, setAttribute(key, value) { this.attrs[key] = value; },
      addEventListener(name, fn) { this.handlers[name] = fn; }
    };
  };
  const stacks = [makeStack(0),makeStack(1),makeStack(2)];
  const gallery = {dataset:{sequence:'0,2,1',interval:'8000'},querySelectorAll:() => stacks};
  let visibleCallback, timeout, wait;
  const reduced = {matches:false,addEventListener() {}};
  const document = {
    hidden:false, activeElement:null,
    querySelector:selector => selector === '[data-appointment-gallery]' ? gallery : null,
    querySelectorAll:() => [], addEventListener() {},
    createElement:() => ({decode:async () => {}, animate:() => ({finished:Promise.resolve()}),remove() {}})
  };
  vm.runInNewContext(source.slice(start,end), {
    document,reduced, IntersectionObserver:class {
      constructor(fn) { visibleCallback=fn; }
      observe() {}
    },
    setTimeout: (fn,ms) => {timeout=fn;wait=ms;return 1;},
    clearTimeout: () => {timeout=null;}
  });
  assert.equal(stacks[1].attrs.role,'button');
  assert.equal(stacks[1].tabIndex,0);
  visibleCallback([{isIntersecting:true}]);
  assert.equal(wait,8000);
  timeout();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stacks[0].current.src,'next-0');
  stacks[1].handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stacks[1].current.src,'next-1');
  assert.equal(wait,8000);
  reduced.matches=true;
  stacks[1].handlers.keydown({key:'Enter',preventDefault() {}});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stacks[1].current.src,'first-1');
  assert.equal(timeout,null);
});

test('rating totals update without losing source names and URLs or accepting older totals', () => {
  const sources = [{id:'yandex', name:'Яндекс Карты', url:'https://yandex.ru/maps/', rating:5, reviewCount:674, checkedAt:'2026-11-27'}];
  const updated = mergeRatingSnapshot(sources, {version:1, sources:[{id:'yandex', rating:4.9, reviewCount:680, checkedAt:'2026-12-04'}]});
  assert.equal(updated[0].name, sources[0].name);
  assert.equal(updated[0].url, sources[0].url);
  assert.equal(updated[0].reviewCount, 680);
  assert.equal(updated[0].rating, 4.9);
  assert.equal(mergeRatingSnapshot(updated, {version:1, sources})[0].reviewCount, 680);
  assert.doesNotMatch(html, /(?:href|alt)="undefined"/);
});

test('requested service link and phone mask retain compact interactive areas', () => {
  const link = html.match(/<a class="text-link service-more"[^>]*>([\s\S]*?)<\/a>/)[1];
  assert.equal(link, 'Все услуги');
  for (const prefix of ['appointment', 'booking']) {
    const form = renderBookingForm(prefix);
    assert.match(form, /<span data-mask-tail[^>]*><\/span><span class="required-mark"/);
  }
  assert.match(html, /class="hero-fallback cover" src="assets\/home-hero-013.jpg"/);
  const care = html.match(/<div class="home-care-strip" data-care-expanded>([\s\S]*?)<\/div>/)[1];
  const cards = [...care.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(m => m[0]);
  const type = card => card.includes('home-care-stat') ? 'stat' : 'photo';
  assert.deepEqual(cards.map(type), ['photo','photo','stat','photo','photo','stat','photo','photo','stat','photo','photo']);
  assert.deepEqual(cards.filter(card => !card.includes('data-care-desktop-only')).map(type), ['photo','stat','photo','stat','photo','stat','photo']);
  assert.deepEqual(cards.filter(card => type(card) === 'stat').map(card => card.match(/<strong>(.*?)<\/strong>/)[1]), ['1 место','ТОП 10','85%']);
  assert.match(care, /<strong>ТОП 10<\/strong>[\s\S]*?Startsmile Top, 2026/);
  const featured = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-home.json', import.meta.url), 'utf8')).services;
  for (const id of ['sleep', 'hygiene', 'ortho', 'prosthetics']) {
    const image = featured.find(service => service.id === id)?.image;
    assert.ok(image, id + ' configured photo');
    assert.ok(html.includes(`data-service="${id}"><img class="service-card-photo" data-src="${image}"`));
    assert.ok(html.includes(`data-service-image="${id}" data-src="${image}"`));
    assert.ok(fs.statSync(new URL(`../dist/${image}`, import.meta.url)).size > 0);
  }
});

test('mobile burger returns only on upward scroll, opens the existing drawer and stays hidden on desktop', () => {
  const source = fs.readFileSync(new URL('../dist/next-common.js', import.meta.url), 'utf8');
  const start = source.indexOf('function enableReturningMobileMenu()');
  const end = source.indexOf('const mobileMenuButton =', start);
  const css = fs.readFileSync(new URL('../dist/next-common.css', import.meta.url), 'utf8');
  assert.match(css, /--mobile-menu-first-screen-bg:transparent/);
  assert.match(css, /\.returning-burger \{ position:fixed;[^}]*inline-size:56px; block-size:56px;[^}]*background:var\(--panel\)/);
  const listeners = {};
  const classes = new Set();
  const attrs = {};
  const button = {
    removeAttribute() {}, setAttribute(k, v) { attrs[k] = v; },
    classList: { toggle(k, v) { v ? classes.add(k) : classes.delete(k); } },
    addEventListener(k, fn) { listeners[k] = fn; },
  };
  const window = { scrollY: 0, innerHeight: 780, addEventListener(k, fn) { listeners[k] = fn; } };
  const original = { cloneNode: () => button, getBoundingClientRect: () => ({bottom: 69 - window.scrollY}) };
  const mobileLayout = { matches: true, addEventListener(k, fn) { listeners[k] = fn; } };
  const mobileMenu = { open: false, addEventListener(k, fn) { listeners[k] = fn; } };
  const document = { documentElement: {scrollHeight: 3000}, querySelector: s => s === '.skip-link' ? {after() {}} : original };
  let opener;
  const openDrawer = (drawer, trigger) => { drawer.open = true; opener = trigger; };
  vm.runInNewContext(source.slice(start, end), {window, document, mobileLayout, mobileMenu, openDrawer});
  const scroll = y => { window.scrollY = y; listeners.scroll(); };
  const visible = () => classes.has('is-visible');
  assert.equal(visible(), false);
  scroll(400); assert.equal(visible(), false);
  scroll(395); assert.equal(visible(), false);
  scroll(380); assert.equal(visible(), true);
  assert.equal(button.inert, false);
  listeners.click(); assert.equal(opener, button); assert.equal(attrs['aria-expanded'], 'true');
  mobileMenu.open = false; listeners.close(); assert.equal(attrs['aria-expanded'], 'false');
  scroll(383); assert.equal(visible(), true);
  scroll(400); assert.equal(visible(), false);
  scroll(350); assert.equal(visible(), true);
  scroll(60); assert.equal(visible(), false); assert.equal(button.inert, true);
  scroll(0); assert.equal(visible(), false);
  mobileLayout.matches = false; listeners.change();
  scroll(400); scroll(350); assert.equal(visible(), false);
});

test('scroll entrances stagger visible cards and rows once, keeping offscreen cards available', () => {
  const source = fs.readFileSync(new URL('../dist/next-home.js', import.meta.url), 'utf8');
  const start = source.indexOf('function enableHomeSectionReveals()');
  const end = source.indexOf('enableHomeSectionReveals();', start) + 'enableHomeSectionReveals();'.length;
  const listeners = {};
  const make = (left=0, right=100, visible=true) => ({
    dataset:{}, style:{setProperty(k,v) {this[k]=v;}, removeProperty(k) {delete this[k];}},
    getClientRects:() => visible ? [{}] : [], getBoundingClientRect:() => ({left,right}),
    addEventListener() {}, removeEventListener() {}
  });
  const strip = make(0,300), services = make(), content = make(), media = make();
  const cards = [make(0,100), make(110,210), make(220,320), make(330,430)];
  const rows = [make(), make(), make()];
  const list = make(), more = make();
  strip.querySelectorAll = () => cards;
  list.querySelectorAll = () => rows;
  list.firstElementChild = rows[0];
  services.querySelector = selector => ({'.service-content h2':content,'.service-media':media,'.service-list':list,'.service-more':more})[selector];
  const doctorDeck = make(), doctorHeading = make(), doctorTitle = make(), doctorTrack = make(0,300), doctorCards = [make(0,100), make(110,210), make(330,430)], doctorFooter = make();
  doctorDeck.querySelector = selector => ({'.section-heading':doctorHeading,'.doctor-track':doctorTrack,'.home-deck-footer':doctorFooter})[selector];
  doctorHeading.querySelector = selector => selector === 'h2' ? doctorTitle : undefined;
  doctorTrack.querySelectorAll = () => doctorCards;
  const reviewDeck = make(), reviewHeading = make(), reviewTitle = make(), reviewTrack = make(0,300), reviewCards = [make(0,100),make(110,210)], ratings = make(0,300), ratingCards = [make(),make()], reviewFooter = make();
  reviewDeck.querySelector = selector => ({'.section-heading':reviewHeading,'.review-track':reviewTrack,'.home-deck-footer':reviewFooter})[selector];
  reviewHeading.querySelector = selector => ({h2:reviewTitle,'.home-review-ratings':ratings})[selector];
  ratings.querySelectorAll = () => ratingCards;
  reviewTrack.querySelectorAll = () => reviewCards;
  const faq = make(), faqTitle = make(), faqRows = [make(), make(0,100,false)], faqHelp = make();
  faq.querySelector = selector => ({'#faq-title':faqTitle,'.faq-help':faqHelp})[selector];
  faq.querySelectorAll = () => faqRows;
  const contacts = make(), contactTitle = make(), map = make(), address = make(), routeHeading = make(), routes = [make(),make()];
  contacts.querySelector = selector => ({'.map':map,'#contacts-title':contactTitle,'.contact-address':address,'.next-routes h3':routeHeading})[selector];
  contacts.querySelectorAll = () => routes;
  const appointment = make(), appointmentContent = make(), appointmentHeading = make(), form = make(), gallery = make(), stacks = [make(),make(),make()], tablet = make(0,100,false);
  appointment.querySelector = selector => ({'.appointment-content':appointmentContent,'.appointment-gallery':gallery,'.home-appointment-tablet':tablet})[selector];
  appointmentContent.querySelector = selector => ({h2:appointmentHeading,'.booking-form':form})[selector];
  gallery.querySelectorAll = () => stacks;
  const watched = new Set();
  let callback;
  class IntersectionObserver {
    constructor(fn) { callback = fn; }
    observe(target) { watched.add(target); }
    unobserve(target) { watched.delete(target); }
  }
  const reduced = {matches:false, addEventListener(name, fn) {listeners[name]=fn;}};
  vm.runInNewContext(source.slice(start,end), {reduced,mobile:{matches:false},window:{IntersectionObserver},IntersectionObserver,document:{querySelector:selector => ({'.home-care-window':strip,'#services':services,'#doctors':doctorDeck,'#reviews':reviewDeck,'#faq':faq,'#contacts':contacts,'#appointment':appointment})[selector]}});
  assert.equal(cards[0].dataset.homeReveal, 'up');
  assert.equal(content.dataset.homeReveal, 'right');
  assert.equal(media.dataset.homeReveal, 'left');
  callback([{target:strip,isIntersecting:true,intersectionRatio:.1}]);
  assert.equal(cards[0].dataset.homeRevealState, 'pending');
  callback([{target:strip,isIntersecting:true,intersectionRatio:.2}]);
  assert.deepEqual(cards.slice(0,3).map(card => card.style['--home-reveal-delay']), ['0ms','120ms','240ms']);
  assert.equal(cards[3].dataset.homeRevealState, undefined);
  assert.equal(watched.has(strip), false);
  callback([{target:services,isIntersecting:true,intersectionRatio:.2}]);
  assert.deepEqual([media,content,...rows,more].map(node => node.style['--home-reveal-delay']), ['0ms','120ms','240ms','360ms','480ms','600ms']);
  const enter = target => callback([{target,isIntersecting:true,intersectionRatio:.2}]);
  const delays = nodes => nodes.map(node => node.style['--home-reveal-delay']);
  enter(doctorHeading); enter(doctorTrack); enter(doctorFooter);
  assert.deepEqual(delays(doctorCards), ['0ms','120ms',undefined]);
  // Functional sections stay static; the appointment photos alone reveal.
  for (const node of [reviewHeading,reviewTrack,reviewFooter,reviewTitle,...ratingCards,...reviewCards,faq,faqTitle,...faqRows,faqHelp,contacts,map,contactTitle,address,routeHeading,...routes,appointmentContent,appointmentHeading,form]) {
    assert.equal(watched.has(node), false);
    assert.equal(node.dataset.homeRevealState, undefined);
  }
  enter(gallery); enter(tablet);
  assert.deepEqual(delays(stacks), ['0ms','120ms','240ms']);
  assert.equal(tablet.dataset.homeRevealState,undefined);
  assert.equal(watched.size, 0);
  reduced.matches = true;
  listeners.change();
  assert.equal(cards[0].dataset.homeRevealState, undefined);
  assert.equal(content.dataset.homeRevealState, undefined);
});

test('hero title and info enter through opacity only', () => {
  const css = fs.readFileSync(new URL('../dist/next-home.css', import.meta.url), 'utf8');
  assert.match(css, /@keyframes next-hero-title-in\s*\{\s*from \{ opacity:0; \}\s*to \{ opacity:1; \}/);
  assert.match(css, /next-hero-title-in 1100ms ease-in-out 500ms backwards/);
  assert.match(css, /next-hero-info-in 1100ms ease-in-out 650ms backwards/);
});

test('About retains the homepage section and links to the clinic page from both menus', () => {
  assert.match(html, /id="about"/);
  for (const name of ['more-links','mobile-menu-links']) {
    const nav = html.match(new RegExp('<nav class="' + name + '"[^>]*>[\\s\\S]*?</nav>'))[0];
    assert.match(nav, /<a href="about-figma\.html">О клинике<\/a>/);
    assert.match(nav, /<a href="contacts-figma\.html">Контакты<\/a>/);
  }
});

test('quality survey is linked from the footer and has five mandatory 1–5 choices per question', () => {
  assert.match(html, /href="#quality-dialog" data-quality-open aria-haspopup="dialog">Оценить качество услуг/);
  const dialog = html.match(/<dialog[^>]*id="quality-dialog"[\s\S]*?<\/dialog>/)[0];
  const groups = [...dialog.matchAll(/<fieldset class="quality-question">[\s\S]*?<\/fieldset>/g)];
  assert.equal(groups.length, 5);
  for (const [group] of groups) {
    assert.deepEqual([...group.matchAll(/type="radio" name="[^"]+" value="([1-5])" required/g)].map(m=>Number(m[1])), [1,2,3,4,5]);
  }
  assert.match(dialog, /Отправка ответов в клинику пока не подключена/);
});

test('published homepage uses smaller WebP versions of the original photos only', () => {
  const photos = JSON.parse(fs.readFileSync(new URL('../data/metelitsa-2-home-images.json', import.meta.url), 'utf8'));
  const optimized = renderOptimizedHomeFigma();
  assert.ok(Object.keys(photos).length > 0);
  for (const [original, replacement] of Object.entries(photos)) {
    assert.ok(replacement.endsWith('.webp'));
    assert.ok(fs.statSync(new URL('../dist/' + replacement, import.meta.url)).size < fs.statSync(new URL('../dist/' + original, import.meta.url)).size);
    assert.ok(html.includes('src="' + original + '"'));
    assert.ok(optimized.includes('src="' + replacement + '"'));
    assert.ok(!optimized.includes('src="' + original + '"'));
  }
  const reverse = Object.fromEntries(Object.entries(photos).map(([a,b]) => [b,a]));
  assert.equal(optimized.replace(/\bsrc="([^"]+)"/g, (attr, src) => reverse[src] ? `src="${reverse[src]}"` : attr), html);
});
