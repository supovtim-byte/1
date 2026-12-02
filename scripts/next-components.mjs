import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const template = name => fs.readFileSync(path.join(root, 'templates/next', `${name}.html`), 'utf8').trim();

// Shared next-version markup. Content continues to come from the existing
// data/template pipeline; every future next page uses these same components.
export function nextComponents(home) {
  const section = id => home.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`))?.[0] ?? '';
  return {
    HEADER: template('header'),
    FOOTER: template('footer'),
    DOCTORS: section('doctors'),
    REVIEWS: section('reviews'),
    APPOINTMENT: section('appointment')
      .replace('<span class="phone-mask" aria-hidden="true">', '<span class="phone-mask">')
      .replace('<span data-mask-prefix>', '<span data-mask-prefix aria-hidden="true">')
      .replace('<span data-mask-tail>', '<span data-mask-tail aria-hidden="true">').replace(
      'data-required-hint="Обязательное поле"',
      'data-required-hint="Обязательное поле" tabindex="0" role="note" aria-label="Обязательное поле"'
    ),
    DIALOGS: home.slice(home.indexOf('  <div class="mobile-actions mobile-dock"'), home.indexOf('</body>')).trimEnd(),
  };
}
