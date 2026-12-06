import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
const html = nextServiceRoutes(fill(read('templates/contacts-figma.html'), {
  HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
}));
if (process.argv.includes('--check')) assert.equal(read('dist/contacts-figma.html'), html, 'Regenerate contacts page');
else fs.writeFileSync(new URL('dist/contacts-figma.html', root), html);
console.log('Contacts Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));
