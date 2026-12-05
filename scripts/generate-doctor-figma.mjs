import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { escapeHtml as esc, readImportedReviews, yearWord } from './generate-doctors.mjs';
import { fill, nextComponents, renderBookingForm } from './next-components.mjs';
import { noOrphans, nextServiceRoutes, serviceSection, serviceReviews, serviceDialogs } from './next-service-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
export function renderDoctorFigma() {
  const d = json('data/doctors/hodykina.json');
  const content = json('data/metelitsa-2-doctor.json');
  const common = nextComponents(json('data/metelitsa-2-media.json'));
  const cards = readImportedReviews(fs.existsSync(path.join(root,'dist/reviews.json')) ? json('dist/reviews.json') : null).get(d.id) || [];
  const reviews = serviceReviews(cards.map((r,i)=>({id:`${d.id}-${i}`, author:r.author || 'Пациент',date:r.date,text:r.text || r.excerpt})),{title:'Отзывы о враче'}).replace('aria-label="Отзывы об услуге"','aria-label="Отзывы о враче"');
  // Follow the existing doctor profile rules: a consultation alone does not
  // establish a list of clinical procedures for the work-directions block.
  const directions = d.directions.map(g=>({...g,items:g.items.filter(item=>item.kind!=='consultation')})).filter(g=>g.items.length);
  const body = fill(read('templates/doctor-figma.html'), {
    NAME:esc(d.name), SPECIALTY:esc(d.specialties.join(', ')),
    EXPERIENCE:d.experience ? `<p class="doctor-experience">Опыт работы — ${d.experience.years} ${yearWord(d.experience.years)}</p>` : '',
    ABOUT:serviceSection({id:'about-doctor',title:'О враче',className:'doctor-about',body:`<div class="doctor-prose">${content.about.map(p=>`<p>${noOrphans(esc(p))}</p>`).join('')}</div>`}),
    EDUCATION:serviceSection({id:'education',title:'Образование',body:`<dl class="doctor-education">${d.education.map(e=>`<div><dt>${e.year}</dt><dd>${noOrphans(esc(e.text))}</dd></div>`).join('')}</dl>`}),
    DIRECTIONS:directions.length ? serviceSection({id:'directions',title:'Направления работы',body:`<div class="service-disclosures doctor-directions">${directions.map(g=>`<details data-smooth-disclosure name="doctor-directions"><summary><span>${esc(g.title)}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy"><ul>${g.items.map(item=>`<li><a class="text-link" href="${esc(item.href)}">${noOrphans(esc(item.label))}</a></li>`).join('')}</ul></div></details>`).join('')}</div>`}) : '',
    REVIEWS:reviews,
  });
  const form = renderBookingForm('doctor-appointment').replace('<p class="appointment-selection" id="doctor-appointment-selection" hidden></p>',`<input type="hidden" name="doctor" value="${esc(d.name)}">`).replace('<span class="button-label">записаться</span>','<span class="button-label">позвоните мне</span>');
  const appointment = serviceSection({id:'appointment',title:'Запись на приём',className:'doctor-appointment',body:`<div class="doctor-appointment-layout">${form}<div class="doctor-appointment-photo"><img src="assets/next-doctor-hodykina.png" width="785" height="785" alt="" loading="lazy"></div></div>`});
  const result = fill(read('templates/service-figma.html'),{
    ...common,TITLE:esc(d.name),DESCRIPTION:esc(`${d.name} — ${d.specialties.join(', ')}. Образование, направления работы, отзывы и запись на приём в стоматологии Метелица.`),ROBOTS:'',PAGE_CLASS:'next-doctor-page',
    HEADER:common.HEADER.replace('href="#top"','href="index-figma.html"').replace('href="#about"','href="index-figma.html#about"'),
    DIALOGS:common.DIALOGS.replace('href="#about"','href="index-figma.html#about"'),HERO:'',SECTIONS:body,APPOINTMENT:appointment,SERVICE_DIALOGS:serviceDialogs,
  }).replace('</head>','  <link rel="stylesheet" href="next-doctor.css?v=20261204">\n</head>');
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result));
  return nextServiceRoutes(result).replace(/[ \t]+$/gm,'');
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(a=>a==='--check'));
  const target = path.join(root,'dist/doctor-hodykina-figma.html');
  const result = renderDoctorFigma();
  if (process.argv.includes('--check')) assert.equal(read('dist/doctor-hodykina-figma.html'),result,'Regenerate doctor page');
  else fs.writeFileSync(target,result);
  console.log(`${process.argv.includes('--check')?'Verified':'Generated'} Metelitsa 2 doctor page.`);
}
