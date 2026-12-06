import fs from 'node:fs';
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
].map(name => ({source: name + '.html', target: name + '-figma.html', temporary: name !== 'contacts'}));
standalonePages.push({source:'documents.html', target:'documents-figma.html', temporary:false});
for (const {source, target} of standalonePages) nextRoutes.set(source, target);
export const temporaryRoutes = new Map(standalonePages.filter(page => page.temporary).map(({source, target}) => [source, target]));
export function nextHref(href) {
  if (href === 'https://metelitsa-dent.ru/about/vacancies/') return 'vacancies-figma.html';
  const [, file, suffix = ''] = href.match(/^([^?#]*)(.*)$/);
  return (nextRoutes.get(file) || nextRoutes.get(file.replace(/^\.\//, '')) || file) + suffix;
}
// Apply only to Metelitsa 2 output; the legacy index and UI stay independent.
export function nextServiceRoutes(html) {
  return html.replace(/\bhref="([^"]+)"/g, (_, href) => `href="${nextHref(href)}"`)
    .replace(/\bsrc="search-index\.js(?:\?[^"]*)?"/g, 'src="search-index-figma.js?v=20261205-pages"');
}
