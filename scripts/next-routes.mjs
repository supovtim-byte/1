import fs from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const services = JSON.parse(fs.readFileSync(new URL('data/services.json', root), 'utf8')).services;
export const servicePage = s => s.slug.replace(/\.html$/, '-figma.html');
export const doctorPage = d => `doctor-${d.id}-figma.html`;
export const nextRoutes = new Map(services.map(s => [s.slug, servicePage(s)]));
for (const file of fs.readdirSync(new URL('data/doctors/', root)).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(new URL(`data/doctors/${file}`, root), 'utf8'));
  nextRoutes.set(`doctor-${d.id}.html`, doctorPage(d));
}
for (const alias of ['sedatsiya-i-narkoz.html', 'service-sedaciya-i-lechenie-vo-sne.html']) nextRoutes.set(alias, 'lechenie-vo-sne-figma.html');
nextRoutes.set('service-lechenie-molochnyh-zubov.html', 'lechenie-molochnyh-zubov-figma.html');
nextRoutes.set('index.html', 'index-figma.html');
nextRoutes.set('kontroliruyushchie-organy.html', 'kontroliruyushchie-organy-figma.html');
nextRoutes.set('uslugi-i-ceny.html', 'uslugi-i-ceny-figma.html');
nextRoutes.set('nalogovyy-vychet.html', 'nalogovyy-vychet-figma.html');
// Standalone route identity is permanent; only the temporary flag changes
// when a dedicated Figma generator replaces a temporary page.
const standalonePages = [
  'contacts', 'detyam', 'doctors', 'reviews', 'sitemap', 'uslugi'
].map(name => ({source: name + '.html', target: name + '-figma.html', temporary: !['contacts','detyam'].includes(name)}));
standalonePages.push({source:'documents.html', target:'documents-figma.html', temporary:false});
for (const {source, target} of standalonePages) nextRoutes.set(source, target);
export const temporaryRoutes = new Map(standalonePages.filter(page => page.temporary).map(({source, target}) => [source, target]));
export function nextHref(href) {
  if (href === 'https://metelitsa-dent.ru/about/vacancies/') return 'vacancies-figma.html';
  const [, file, suffix = ''] = href.match(/^([^?#]*)(.*)$/);
  if (suffix.endsWith('#calm-price-0') && nextRoutes.get(file) === 'lechenie-vo-sne-figma.html') return 'sedaciya-figma.html';
  if (suffix === '#sedation' && nextRoutes.get(file) === 'lechenie-vo-sne-figma.html') return 'sedaciya-figma.html';
  return (nextRoutes.get(file) || nextRoutes.get(file.replace(/^\.\//, '')) || file) + suffix;
}
const mobileToolbar = fs.readFileSync(new URL('templates/next/mobile-toolbar.html', root), 'utf8').trim();
const revision = file => createHash('sha256').update(fs.readFileSync(new URL('dist/' + file, root))).digest('hex').slice(0,12);
const serviceCssVersion = revision('next-service.css');
const doctorCssVersion = revision('next-doctor.css');
const dividerCssVersion = revision('next-section-divider.css');
const serviceJsVersion = revision('next-service.js');
const commonCssVersion = revision('next-common.css');
const commonJsVersion = revision('next-common.js');
const formCompatVersion = revision('next-form-compat.css');
const homeJsVersion = revision('next-home.js');
const homeCssVersion = revision('next-home.css');
const primaryFonts = ['geologica-regular.woff2', 'geologica-medium.woff2'];

// Insert before the first stylesheet, including compact single-line heads.
function prepareHead(html) {
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
    const links = [];
    if (!head.includes('href="next-form-compat.css')) {
      links.push('  <link rel="stylesheet" href="next-form-compat.css?v=' + formCompatVersion + '">');
    }
    for (const file of primaryFonts) {
      if (!head.includes('href="assets/' + file + '"')) {
        links.push('  <link rel="preload" href="assets/' + file + '" as="font" type="font/woff2" crossorigin>');
      }
    }
    if (!links.length) return head;
    const stylesheet = /[ \t]*<link\b[^>]*\brel=["']stylesheet["'][^>]*>/i;
    if (!stylesheet.test(head)) throw Error('Missing stylesheet in page head');
    return head.replace(stylesheet, match => links.join('\n') + '\n' + match);
  });
}
const readImageMap = name => JSON.parse(fs.readFileSync(new URL('data/metelitsa-2-' + name + '-images.json', root), 'utf8'));
const doctorPhotos = readImageMap('doctor');
const nextPhotos = {...readImageMap('home'), ...readImageMap('children'), ...doctorPhotos, ...readImageMap('site')};
export const nextDoctorPhoto = src => doctorPhotos[src] || src;
export function nextPhotoPath(src) {
  if (nextPhotos[src]) return nextPhotos[src];
  try {
    const decoded = decodeURIComponent(src.replaceAll('&amp;', '&').replace(/^\.\//, ''));
    return nextPhotos[decoded] || src;
  } catch { return src; }
}
export function optimizeNextImages(html) {
  return html.replace(/\b(src|poster)="([^"]+)"/g, (attr, name, src) => `${name}="${nextPhotoPath(src)}"`)
    .replace(/\bsrcset="([^"]+)"/g, (attr, set) => 'srcset="' + set.split(',').map(part => part.replace(/^(\s*)(.*?)(\s+\d+(?:\.\d+)?[wx])?(\s*)$/, (_, lead, src, descriptor = '', tail) => lead + nextPhotoPath(src) + descriptor + tail)).join(',') + '"');
}
export function nextServiceRoutes(html, {optimizeDoctors = true} = {}) {
  if (optimizeDoctors) html = optimizeNextImages(html);

  return prepareHead(html).replace(/<!-- next-mobile-toolbar:([\w -]+) -->/g, (_, placement) => mobileToolbar.replace('{{PLACEMENT}}', placement))
    .replace(/href="next-home\.css(?:\?[^"]*)?"/g, 'href="next-home.css?v=' + homeCssVersion + '"')
    .replace(/src="next-home\.js(?:\?[^"]*)?"/g, 'src="next-home.js?v=' + homeJsVersion + '"')
    .replace(/href="next-service\.css(?:\?[^"]*)?"/g, 'href="next-service.css?v=' + serviceCssVersion + '"')
    .replace(/href="next-doctor\.css(?:\?[^"]*)?"/g, 'href="next-doctor.css?v=' + doctorCssVersion + '"')
    .replace(/href="next-section-divider\.css(?:\?[^"]*)?"/g, 'href="next-section-divider.css?v=' + dividerCssVersion + '"')
    .replace(/src="next-service\.js(?:\?[^"]*)?"/g, 'src="next-service.js?v=' + serviceJsVersion + '"')
    .replace(/href="next-common\.css(?:\?[^"]*)?"/g, 'href="next-common.css?v=' + commonCssVersion + '"')
    .replace(/src="next-common\.js(?:\?[^"]*)?"/g, 'src="next-common.js?v=' + commonJsVersion + '"')
    .replace(/\bhref="([^"]+)"/g, (_, href) => `href="${nextHref(href)}"`)
    .replace(/\bsrc="search-index\.js(?:\?[^"]*)?"/g, 'src="search-index-figma.js?v=20261205-pages"');
}
