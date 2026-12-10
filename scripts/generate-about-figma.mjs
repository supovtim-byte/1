import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const routeChrome = html => html.replaceAll('href="#top"', 'href="index-figma.html"').replaceAll('href="#about"', 'href="index-figma.html#about"').replaceAll('href="#appointment"', 'href="#booking-dialog"');
const html = nextServiceRoutes(fill(read('templates/about-figma.html'), {
  APPOINTMENT:common.APPOINTMENT, HEADER:routeChrome(common.HEADER), FOOTER:common.FOOTER, DIALOGS:routeChrome(common.DIALOGS),
}));
if (process.argv.includes('--check')) assert.equal(read('dist/about-figma.html'), html, 'Regenerate about page');
else fs.writeFileSync(new URL('dist/about-figma.html', root), html);
console.log('About Figma page ' + (process.argv.includes('--check') ? 'verified.' : 'generated.'));

// Keep the new destination in previously generated Metelitsa 2 menus.
for (const file of fs.readdirSync(new URL('dist/', root)).filter(f => f.endsWith('-figma.html'))) {
 const target = 'dist/' + file;
 const previous = read(target);
 const updated = previous.replace(/(<nav\b[^>]*class="(?:more-links|mobile-menu-links)"[^>]*>)([\s\S]*?)(<\/nav>)/g, (_, open, links, close) => open + (links.includes('about-figma.html') ? links : links.replace(/<a href="[^"]*">О клинике<\/a>/g, '') + '<a href="about-figma.html">О клинике</a>') + close);
 if (process.argv.includes('--check')) assert.equal(previous, updated, 'Update About menu in ' + file);
 else if (previous !== updated) fs.writeFileSync(new URL(target, root), updated);
}
