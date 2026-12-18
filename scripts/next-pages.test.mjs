import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadDoctors, readImportedReviews } from './next-doctors.mjs';
import { renderDoctorFigma } from './generate-doctor-figma.mjs';
import { servicePage, doctorPage, nextHref } from './next-routes.mjs';
import { selectedPrices, priceGroups } from './generate-services-figma.mjs';
import { serviceDoctors } from './next-service-content.mjs';
const read = name => fs.readFileSync(new URL('../'+name, import.meta.url), 'utf8');
const services = JSON.parse(read('data/services.json')).services;
const serviceCopy = JSON.parse(read('data/metelitsa-2-service-copy.json'));
const doctors = loadDoctors();
const normalize = s => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const hasText = (html, value, label=value) => assert.ok(normalize(html).includes(normalize(value)), label);

test('all 13 service and 30 doctor pages use the shared templates and assets', () => {
  assert.equal(services.length,13); assert.equal(doctors.length,30);
  for (const name of [...services.map(servicePage), ...doctors.map(doctorPage)]) {
    const html=read('dist/'+name);
    assert.match(html,/class="metelitsa-next"/);
    assert.match(html,/src="search-index-figma.js/);
    assert.match(html,/href="next-common.css/);
    assert.match(html,/href="next-service.css/);
    assert.doesNotMatch(html, /class="service-back"/);
    assert.doesNotMatch(html,/\{\{[A-Z_]+\}\}|(?:undefined|null)<|<style\b/);
    assert.equal([...html.matchAll(/<h1\b/g)].length,1,name);
    assert.doesNotMatch(html,/<details[^>]*\sopen(?:[\s=>])/);
  }
});
test('doctor biographies, education, directions, experience, own photos and availability survive migration', () => {
  for (const d of doctors) {
    const html=read('dist/'+doctorPage(d));
    hasText(html,d.name); hasText(html,d.specialties.join(', '));
    for (const p of d.about) hasText(html,p.text);
    for (const e of d.education) {hasText(html,e.text);hasText(html,String(e.year));}
    for (const g of d.directions) for (const item of g.items.filter(i=>i.kind!=='consultation')) {
      hasText(html,item.label); assert.ok(html.includes(`href="${nextHref(item.href)}"`));
    }
    if(d.experience) hasText(html,`Опыт работы — ${d.experience.years}`);
    const sourcePhoto = d.id==='hodykina'?'assets/next-doctor-hodykina.png':d.photo.path;
    const doctorPhotos = JSON.parse(read('data/metelitsa-2-doctor-images.json'));
    assert.ok(html.includes(doctorPhotos[sourcePhoto] || sourcePhoto));
    if(!d.publication.bookable) {
      assert.ok(!html.includes(`data-book="${d.name}"`));
      assert.ok(!html.includes(`name="doctor" value="${d.name}"`));
      hasText(html,d.availabilityLabel);
    }
  }
  const empty={...doctors[0],about:[],education:[],directions:[],reviews:{links:[]}};
  // Use a physician with no personal reviews in the imported snapshot.
  empty.id='empty-fixture'; empty.photo=null;
  const html=renderDoctorFigma(empty);
  assert.doesNotMatch(html,/id="(?:about-doctor|education|directions|reviews)"|doctor-portrait|doctor-appointment-photo/);
});
test('Metelitsa 2 renders only the supplied biography, including Hodykina', () => {
  for (const id of ['hodykina', 'novakovskaya']) {
    const d = structuredClone(doctors.find(d => d.id === id));
    d.about = [{text:'Проверка единого источника <текста>.',sourceRefs:['staff']}];
    const html = renderDoctorFigma(d);
    const prose = html.match(/<div class="doctor-prose">([\s\S]*?)<\/div>/)[1];
    assert.equal((prose.match(/<p>/g)||[]).length,1);
    hasText(prose,'Проверка единого источника');
    assert.match(prose,/&lt;текста&gt;/);
    assert.ok(!prose.includes('<текста>'));
    assert.ok(!prose.includes('sourceRefs'));
  }
});
test('education groups display every item once, without empty groups or invented courses', () => {
  for (const d of doctors) {
    const html=renderDoctorFigma(d);
    const section=html.match(/<section[^>]*id="education"[\s\S]*?<\/section>/)?.[0];
    if (!d.education.length) { assert.equal(section,undefined); continue; }
    assert.ok(section);
    if(d.education.some(e=>e.kind==='accreditation')) hasText(section,'Образование и квалификация');
    const groups=[...section.matchAll(/<div class="doctor-education-group"><h3>(.*?)<\/h3><dl class="doctor-education">([\s\S]*?)<\/dl>/g)];
    const expected=[
      ['Основное образование',d.education.filter(e=>!e.kind)],
      ['Дополнительное обучение',d.education.filter(e=>e.kind==='continuing_education')],
      ['Аккредитация',d.education.filter(e=>e.kind==='accreditation')],
    ].filter(([,items])=>items.length);
    assert.equal(groups.length,expected.length);
    groups.forEach((group,i)=>{
      hasText(group[1],expected[i][0]);
      assert.equal((group[2].match(/<dd>/g)||[]).length,expected[i][1].length);
      for(const e of expected[i][1]) hasText(group[2],e.text);
    });
    assert.equal((section.match(/<dd>/g)||[]).length,d.education.length);
  }
  const d=structuredClone(doctors.find(d=>d.id==='hodykina'));
  d.education=[];
  assert.doesNotMatch(renderDoctorFigma(d),/id="education"/);
});
test('all available personal review texts remain on the correct physician without visible external review platform links', () => {
  const snapshotURL=new URL('../dist/reviews.json',import.meta.url);
  const imported=readImportedReviews(fs.existsSync(snapshotURL)?JSON.parse(read('dist/reviews.json')):null);
  for(const d of doctors) {
    const html=read('dist/'+doctorPage(d));
    for(const review of imported.get(d.id)||[]) hasText(html,review.text||review.excerpt);
    // Links inside an opened review may remain; general review-platform profile links are not displayed.
    const visible=html.replace(/<(template|dialog)\b[\s\S]*?<\/\1>/gi,'');
    assert.doesNotMatch(visible,/Отзывы на (?:ПроДокторов|Startsmile|НаПоправку)/i);
    for(const {sourceRef} of d.reviews.links) assert.ok(!visible.includes(`href="${d.sources[sourceRef].url.replaceAll('&','&amp;')}"`));
    if(!(imported.get(d.id)||[]).length) assert.doesNotMatch(html,/id="reviews"/);
  }
});
test('new services preserve all source copy, items and selected price rows without clinic-wide review decks', () => {
  for(const s of services.filter(s=>s.id!=='children' && !s.dedicatedPage)) {
    const html=read('dist/'+servicePage(s));
    if(s.id === 'adaptation') {
      assert.doesNotMatch(html,/noindex|adaptacionnyy-priem-preview/i);
      assert.match(html,/id="price-group-consultations"/);
      for(const price of ['1 000 ₽','2 300 ₽']) hasText(html,price);
      assert.equal((html.match(/data-service-review="/g)||[]).length,5);
      assert.equal((html.match(/<details data-smooth-disclosure name="visit-faq"/g)||[]).length,7);
      assert.match(html,/id="faq"[\s\S]*id="doctors"[\s\S]*id="reviews"[\s\S]*data-prev[\s\S]*data-next[\s\S]*id="appointment"/);
      assert.deepEqual([...html.matchAll(/<article class="doctor-card" id="doctor-([^"]+)"/g)].map(m=>m[1]),serviceDoctors(s).map(d=>d.id));
      continue;
    }
    const copy = serviceCopy[s.id];
    const expectedSteps = copy.steps ?? s.steps.map(([,text])=>text);
    for(const text of [s.title,s.description,copy.about,...copy.indications,...expectedSteps]) hasText(html,text);
    assert.match(html,/id="treatment-indications"/);
    assert.doesNotMatch(html,/id="directions"/);
    if(expectedSteps.length) {
      const steps=html.match(/<ol class="service-steps">([\s\S]*?)<\/ol>/)?.[1];
      assert.ok(steps, `${s.id}: numbered steps`);
      assert.equal((steps.match(/<li>/g)||[]).length,expectedSteps.length);
      assert.doesNotMatch(steps,/<h[3-6]\b/);
    }
    for(const group of selectedPrices(s)) for(const row of group.rows) {hasText(html,row.label);hasText(html,row.price);}
    assert.doesNotMatch(html,/id="reviews"|home-review-photo/);
    const expected=serviceDoctors(s).map(d=>d.id);
    const actual=[...html.matchAll(/<article class="doctor-card" id="doctor-([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actual,expected,s.id);
    if(!expected.length) assert.doesNotMatch(html,/id="doctors"/);
  }
  const milk=read('dist/lechenie-molochnyh-zubov-figma.html');
  assert.doesNotMatch(milk,/id="reviews"/);
  for(const row of selectedPrices(services.find(s=>s.id==='children'))[0].rows) {hasText(milk,row.label);hasText(milk,row.price);}
  const calm=read('dist/lechenie-vo-sne-figma.html');
  const sedation=read('dist/sedaciya-figma.html');
  const catalog=read('dist/uslugi-figma.html');
  const sleepCard=catalog.match(/<article class="direction-card" id="comfort"[\s\S]*?<\/article>/)[0];
  const sedationCard=catalog.match(/<article class="direction-card" id="sedation"[\s\S]*?<\/article>/)[0];
  assert.doesNotMatch(sleepCard,/седац|sedaciya/i);
  assert.match(sedationCard,/href="sedaciya-figma.html">Седация<\/a>/);
  assert.doesNotMatch(sedationCard,/price-rows|#prices|calm-price/);
  assert.equal(nextHref('lechenie-vo-sne.html?price-rows=0,1#calm-price-0'),'sedaciya-figma.html');
  for(const id of ['sleep','recovery','results']) assert.ok(calm.includes(`id="${id}"`),id);
  for(const html of [calm,sedation]) {
    for(const id of ['prices','doctors','reviews','faq']) assert.ok(html.includes(`id="${id}"`),id);
  }
  for(const html of [calm,sedation]) assert.equal((html.match(/name="calm-faq"/g)||[]).length,7);
  assert.match(calm,/id="steps"/);
  assert.deepEqual([...calm.matchAll(/<li><span aria-hidden="true">(\d+)<\/span>/g)].map(m=>m[1]),['1','2','3','4','5']);
  assert.doesNotMatch(sedation,/id="(steps|recovery)"/);
  assert.match(sedation,/id="stories"[\s\S]*data-service-kinescope[\s\S]*data-service-vk=[^>]*456240486/);
  assert.match(calm,/href="sedaciya-figma.html"/);
  assert.match(sedation,/href="lechenie-vo-sne-figma.html"/);
  assert.doesNotMatch(sedation,/id="results"|next-case-|next-sleep-/);
  assert.equal(nextHref('lechenie-vo-sne.html#sedation'),'sedaciya-figma.html');
});
test('Metelitsa 2 links and both search surfaces use new routes with valid file and anchor targets', () => {
  const context={window:{}};
  vm.runInNewContext(read('dist/search-index-figma.js'),context);
  const entries=context.window.METELITSA_SEARCH_INDEX;
  const names=['index-figma.html','uslugi-i-ceny-figma.html',...services.map(servicePage),...doctors.map(doctorPage)];
  for(const name of names) {
    const html=read('dist/'+name);
    assert.match(html,/id="site-search"/);assert.match(html,/id="accessibility-dialog"/);assert.match(html,/class="site-search-form"/);assert.doesNotMatch(html,/id="mobile-search-form"/);
    for(const [,href] of html.matchAll(/href="([^"]+)"/g)) assert.equal(nextHref(href),href,`${name}: ${href}`);
  }
  for(const href of entries.map(e=>e.href)) {
    assert.equal(nextHref(href),href);
    const [file,anchor]=href.split('#'); const html=read('dist/'+file);
    if(anchor) assert.ok(html.includes(`id="${anchor}"`),href);
  }
  for(const name of [...services.map(servicePage),...doctors.map(doctorPage)]) assert.ok(entries.some(e=>e.href===name),name);
});

test('service and doctor sections have straight dividers and an asymmetric first gap', () => {
  const css=read('dist/next-section-divider.css');
  assert.ok(read('templates/service-figma.html').includes('next-section-divider.css?v='));
  assert.doesNotMatch(css,/::after|border-block-end/);
  assert.ok(css.includes('.next-service-page #main > section + section::before'));
  for (const doctor of doctors) {
    const html=read('dist/'+doctorPage(doctor));
    assert.match(html,/<body class="next-page next-service-page next-doctor-page"/);
    assert.match(html,/href="next-section-divider\.css/);
    assert.match(html,/<\/main>\s*<footer class="site-footer/);
  }
  assert.ok(css.includes('top:calc(var(--section-spacing) * -.75)'));
  for (const gap of ['9.375rem','8.125rem','80px']) assert.ok(css.includes('--section-spacing:'+gap));
  assert.ok(css.includes('margin-block-start:calc(var(--section-spacing) - var(--hero-bottom))'));
  assert.ok(css.includes('margin-block-start:var(--section-spacing)'));
  const preview=read('dist/service-adaptacionnyy-priem-figma.html');
  assert.match(preview,/href="doctor-[^"]+-figma\.html"/);
  assert.doesNotMatch(preview,/href="doctor-(?![^"]*-figma\.html)[^"]+\.html/);
});

test('doctor portrait fit follows the panel aspect ratio instead of viewport width', () => {
  const css=read('dist/next-doctor.css');
  assert.match(css,/\.doctor-portrait \{[^}]*container:doctor-portrait \/ size;/);
  assert.match(css,/\.doctor-portrait img \{[^}]*object-fit:cover;/);
  assert.match(css,/@container doctor-portrait \(min-aspect-ratio: 1\/1\)\s*\{[\s\S]*?\.doctor-portrait > img \{ object-fit:contain; object-position:center bottom;/);
});

test('featured service photos match on the homepage, in the catalog and on the service pages', () => {
  const featured = JSON.parse(read('data/metelitsa-2-home.json')).services;
  const catalog = read('dist/uslugi-figma.html');
  const home = read('dist/index-figma.html');
  const homePhotos = JSON.parse(read('data/metelitsa-2-home-images.json'));
  const sitePhotos = {...homePhotos,...JSON.parse(read('data/metelitsa-2-children-images.json')),...JSON.parse(read('data/metelitsa-2-doctor-images.json')),...JSON.parse(read('data/metelitsa-2-site-images.json'))};
  for (const item of featured) {
    const service = services.find(s => s.slug === item.href);
    assert.ok(service, item.href);
    const card = catalog.match(new RegExp('<article class="direction-card" id="' + service.id + '"[\\s\\S]*?</article>'))?.[0];
    assert.ok(card?.includes('class="direction-photo" src="' + (sitePhotos[item.image] || item.image) + '"'), service.id);
    const hero = read('dist/' + servicePage(service)).match(/<div class="service-hero-photo">[\s\S]*?<\/div>/)?.[0];
    const heroSrc = service.id === 'adaptation' ? 'assets/next-adaptation-about-2.jpg' : (sitePhotos[item.image] || item.image);
    assert.ok(hero?.includes('src="' + heroSrc + '"'), service.id);
    assert.ok(home.includes('data-service-image="' + item.id + '" data-src="' + (homePhotos[item.image] || item.image) + '"'), service.id + ' homepage photo');
    assert.ok(home.includes('data-service="' + item.id + '"><img class="service-card-photo" data-src="' + (homePhotos[item.image] || item.image) + '"'), service.id + ' mobile homepage photo');
  }
});

test('prosthetics and aesthetics keep six requested price groups and original fee conditions', () => {
  const source = priceGroups();
  const config = JSON.parse(read('data/metelitsa-2-service-prices.json'));
  for (const id of ['prosthetics','aesthetics']) {
    const service = services.find(s=>s.id===id);
    const groups = selectedPrices(service);
    assert.equal(groups.length,6,id);
    assert.deepEqual(groups.map(g=>g.title),serviceCopy[id].catalogItems.map(item=>item.title));
    const html = read('dist/'+servicePage(service));
    const prices = html.match(/<section[^>]*id="prices"[\s\S]*?<\/section>/)[0];
    assert.equal((prices.match(/<details\b/g)||[]).length,6);
    assert.equal((prices.match(/class="treatment-price">от\s/g)||[]).length,6);
    assert.match(html,/id="restoration-options"/);
    for (const item of serviceCopy[id].comparison.items) { hasText(html,item.title); hasText(html,item.text); }
    for (const [n,group] of groups.entries()) {
      const section = config[id][n];
      const expected = [section,...(section.additionalSources||[])].flatMap(s=>source.get(s.group).filter((_,n)=>s.rows.includes(n)));
      assert.deepEqual(group.rows,expected);
      for(const row of expected) { hasText(prices,row.label); hasText(prices,row.price); }
    }
  }
  const prostheticRows=selectedPrices(services.find(s=>s.id==='prosthetics')).flatMap(g=>g.rows);
  const key=row=>row.label+'|'+row.price;
  assert.deepEqual(prostheticRows.map(key).sort(),[...source.get('crowns'),...source.get('dentures')].map(key).sort());
  const aestheticRows=selectedPrices(services.find(s=>s.id==='aesthetics')).flatMap(g=>g.rows);
  for(const row of source.get('restoration')) assert.ok(aestheticRows.some(actual=>key(actual)===key(row)));
});

test('internal information pages no longer render back navigation links', () => {
  for (const name of ['contacts','documents','vacancies','kontroliruyushchie-organy']) {
    const html = read('dist/' + name + '-figma.html');
    assert.doesNotMatch(html, /class="(?:contacts|info|authorities)-back"/, name);
  }
});

test('Metelitsa 2 doctor catalogue and profiles use the shared optimized portraits', () => {
  const photos = JSON.parse(read('data/metelitsa-2-doctor-images.json'));
  const catalog = read('dist/doctors-figma.html');
  for (const d of doctors) {
    const source = d.id === 'hodykina' ? 'assets/next-doctor-hodykina.png' : d.photo?.path;
    if (source && photos[source]) assert.ok(read('dist/' + doctorPage(d)).includes('src="' + photos[source] + '"'), d.id);
    if (d.publication.catalog && d.photo && photos[d.photo.path]) assert.ok(catalog.includes('src="' + photos[d.photo.path] + '"'), d.id);
  }
});
