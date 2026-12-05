import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { escapeHtml as esc, readImportedReviews, yearWord, loadDoctors } from './generate-doctors.mjs';
import { fill, nextComponents, renderBookingForm } from './next-components.mjs';
import { noOrphans, nextServiceRoutes, serviceSection, serviceReviews, serviceDialogs } from './next-service-components.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(read(file));
export function renderDoctorFigma(d = json('data/doctors/hodykina.json')) {
  const content = d.id === 'hodykina' ? json('data/metelitsa-2-doctor.json') : {about:d.about.map(p=>p.text)};
  const photo = d.id === 'hodykina' ? {path:'assets/next-doctor-hodykina.png',width:785,height:785} : d.photo;
  const about = [...new Set([...content.about, ...d.about.map(p=>p.text)])];
  const common = nextComponents(json('data/metelitsa-2-media.json'));
  const cards = readImportedReviews(fs.existsSync(path.join(root,'dist/reviews.json')) ? json('dist/reviews.json') : null).get(d.id) || [];
  let reviews = serviceReviews(cards.map((r,i)=>({id:`${d.id}-${i}`, author:r.author || 'Пациент',date:r.date,text:r.text || r.excerpt})),{title:'Отзывы о враче'}).replace('aria-label="Отзывы об услуге"','aria-label="Отзывы о враче"');
  const sources = d.reviews.links.map(({sourceRef})=>d.sources[sourceRef]);
  if (sources.length) {
    const links = `<div class="home-deck-footer">${sources.map(source=>`<a class="text-link" href="${esc(source.url)}" target="_blank" rel="noopener">Отзывы на ${esc(source.label)}</a>`).join(' ')}</div>`;
    reviews = reviews ? reviews.replace('</section>', `${links}</section>`) : serviceSection({id:'reviews',title:'Отзывы о враче',body:links});
  }
  // Follow the existing doctor profile rules: a consultation alone does not
  // establish a list of clinical procedures for the work-directions block.
  const directions = d.directions.map(g=>({...g,items:g.items.filter(item=>item.kind!=='consultation')})).filter(g=>g.items.length);
  const body = fill(read('templates/doctor-figma.html'), {
    PORTRAIT:photo ? `<div class="service-hero-photo doctor-portrait"><img src="${esc(photo.path)}" width="${photo.width}" height="${photo.height}" alt="${esc(d.name)}" fetchpriority="high"></div>` : '',
    BOOKING_SUBJECT:d.publication.bookable ? esc(d.name) : '', BOOKING_LABEL:d.publication.bookable ? 'записаться к врачу' : 'связаться с клиникой',
    AVAILABILITY:d.availabilityLabel ? `<p class="doctor-experience">${esc(d.availabilityLabel)}</p>` : '',
    NAME:esc(d.name), SPECIALTY:esc(d.specialties.join(', ')),
    EXPERIENCE:d.experience ? `<p class="doctor-experience">Опыт работы — ${d.experience.years} ${yearWord(d.experience.years)}</p>` : '',
    ABOUT:about.length ? serviceSection({id:'about-doctor',title:'О враче',className:'doctor-about',body:`<div class="doctor-prose">${about.map(p=>`<p>${noOrphans(esc(p))}</p>`).join('')}</div>`}) : '',
    EDUCATION:d.education.length ? serviceSection({id:'education',title:'Образование',body:`<dl class="doctor-education">${d.education.map(e=>`<div><dt>${e.year}</dt><dd>${noOrphans(esc(e.text))}</dd></div>`).join('')}</dl>`}) : '',
    DIRECTIONS:directions.length ? serviceSection({id:'directions',title:'Направления работы',body:`<div class="service-disclosures doctor-directions">${directions.map(g=>`<details data-smooth-disclosure name="doctor-directions"><summary><span>${esc(g.title)}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy"><ul>${g.items.map(item=>`<li><a class="text-link" href="${esc(item.href)}">${noOrphans(esc(item.label))}</a></li>`).join('')}</ul></div></details>`).join('')}</div>`}) : '',
    REVIEWS:reviews,
  });
  const form = renderBookingForm('doctor-appointment').replace('<p class="appointment-selection" id="doctor-appointment-selection" hidden></p>',d.publication.bookable ? `<input type="hidden" name="doctor" value="${esc(d.name)}">` : '').replace('<span class="button-label">записаться</span>','<span class="button-label">позвоните мне</span>');
  const appointment = serviceSection({id:'appointment',title:d.publication.bookable ? 'Запись на приём' : 'Связаться с клиникой',className:'doctor-appointment',body:`<div class="doctor-appointment-layout">${form}${photo ? `<div class="doctor-appointment-photo"><img src="${esc(photo.path)}" width="${photo.width}" height="${photo.height}" alt="" loading="lazy"></div>` : ''}</div>`});
  const result = fill(read('templates/service-figma.html'),{
    ...common,TITLE:esc(d.name),DESCRIPTION:esc(`${d.name} — ${d.specialties.join(', ')}. Образование, направления работы, отзывы и запись на приём в стоматологии Метелица.`),ROBOTS:'',PAGE_CLASS:'next-doctor-page',
    HEADER:common.HEADER.replace('href="#top"','href="index-figma.html"').replace('href="#about"','href="index-figma.html#about"'),
    DIALOGS:common.DIALOGS.replace('href="#about"','href="index-figma.html#about"'),HERO:'',SECTIONS:body,APPOINTMENT:appointment,SERVICE_DIALOGS:serviceDialogs,
  }).replace('</head>','  <link rel="stylesheet" href="next-doctor.css?v=20261205-1200-r2">\n</head>');
  assert.ok(!/\{\{[A-Z_]+\}\}/.test(result));
  return nextServiceRoutes(result).replace(/[ \t]+$/gm,'');
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  assert.ok(process.argv.slice(2).every(a=>a==='--check'));
  for (const d of loadDoctors()) {
    const name = `doctor-${d.id}-figma.html`;
    const result = renderDoctorFigma(d);
    if (process.argv.includes('--check')) assert.equal(read(`dist/${name}`),result,`Regenerate ${name}`);
    else fs.writeFileSync(path.join(root,'dist',name),result);
  }
  console.log(`${process.argv.includes('--check')?'Verified':'Generated'} 30 Metelitsa 2 doctor pages.`);
}
