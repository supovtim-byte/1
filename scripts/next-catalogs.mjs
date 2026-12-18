import fs from 'node:fs';
import {loadDoctors, renderCatalog, escapeHtml} from './next-doctors.mjs';

const read = name => fs.readFileSync(new URL('../'+name, import.meta.url), 'utf8');
const json = name => JSON.parse(read('data/'+name+'.json'));
const esc = s => escapeHtml(s).replaceAll('&#39;', '&#x27;');
const pages = json('metelitsa-2-pages');
const services = json('services').services;
const doctors = loadDoctors();
const serviceLinks = services.map(s => ({title:s.title,href:s.slug,kind:'Услуга'}));
const doctorLinks = doctors.filter(d => d.publication.catalog)
  .map(d => ({title:d.name,href:'doctor-'+d.id+'.html',kind:'Врач'}));

export function searchEntries() {
  const prices = json('metelitsa-2-prices').flatMap(g => g.rows.map(row => ({
    title:row.label.replace(/<[^>]+>/g,' ').replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&').replace(/\s+/g,' ').trim(),
    href:g.id==='sedation' && /^Седация закисью азота/i.test(row.label) ? 'sedaciya.html' : 'uslugi-i-ceny.html#'+g.id, kind:'Цена'
  })));
  return [...pages,...serviceLinks,...doctorLinks,...prices];
}

function serviceCard(s) {
  const title = esc(s.title), slug = esc(s.slug), id = esc(s.id);
  const lis = s.items.map(i => `<li><a href="${slug}#${esc(i.anchor ?? i.id)}">${esc(i.title)}</a></li>`).join('\n');
  return `<article class="direction-card" id="${id}" aria-labelledby="${id}-title"><a class="direction-image-link" href="${slug}" aria-label="Подробнее: ${title}"><img class="direction-photo" src="assets/${esc(s.image)}" width="110" height="110" alt="" loading="lazy"></a><div class="direction-copy"><h2 id="${id}-title"><a href="${slug}">${title}</a></h2><p>${esc(s.description)}</p><details class="direction-details"><summary>Что входит <img class="direction-chevron" src="assets/services-direction-chevron.svg" alt=""></summary><ul>${lis}</ul></details></div></article>`;
}

const listing = items => items.filter(i => i.href !== 'sitemap.html')
  .map(i => `<li><a href="${esc(i.href)}">${esc(i.title)}</a></li>`).join('\n');

export function catalogMarkup(source) {
  switch (source) {
    case 'doctors.html': return renderCatalog(doctors, read('templates/next/doctors.html'));
    case 'uslugi.html': return read('templates/next/services-catalog.html')
      .replace('{{CATALOG}}', () => services.map(serviceCard).join('\n'));
    case 'sitemap.html': return read('templates/next/sitemap.html')
      .replace('{{PAGES}}', () => listing(pages))
      .replace('{{SERVICES}}', () => listing(serviceLinks))
      .replace('{{DOCTORS}}', () => listing(doctorLinks));
    default: throw Error('Unknown catalogue: '+source);
  }
}

