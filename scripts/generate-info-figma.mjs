import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fill, nextComponents } from './next-components.mjs';
import { nextServiceRoutes } from './next-routes.mjs';
import { renderDocumentsPage } from './generate-documents.mjs';
import { escapeHtml as e } from './generate-doctors.mjs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const common = nextComponents(JSON.parse(read('data/metelitsa-2-media.json')));
const componentRoutes = html => html.replaceAll('href="#top"', 'href="index-figma.html"')
  .replaceAll('href="#about"', 'href="index-figma.html#about"')
  .replaceAll('href="#appointment"', 'href="#booking-dialog"');
const page = (title, description, pageClass, content) => nextServiceRoutes(fill(read('templates/info-figma.html'), {
  HEADER:componentRoutes(common.HEADER), FOOTER:common.FOOTER, DIALOGS:componentRoutes(common.DIALOGS),
  TITLE:title, DESCRIPTION:description, PAGE_CLASS:pageClass, CONTENT:content,
}));

// Retain the validated files and full document titles without legacy metadata.
export function renderDocumentsFigma() {
  const data = JSON.parse(read('data/documents.json'));
  renderDocumentsPage('{{DOCUMENTS}}', data); // Validate original document links and checksums.
  const card = (title, href, id = '') => `<li${id ? ` id="${e(id)}"` : ''}><a class="documents-link" href="${e(href)}" target="_blank" rel="noopener"><span>${e(title)}</span></a></li>`;
  const cards = data.groups.flatMap(group => {
    const items = group.documents.flatMap((item, index) => [
      card(item.title, item.href, index === 0 ? group.id : ''),
      ...(item.relatedDocuments || []).map(doc => card(
        group.id === 'other' ? 'Изменения в территориальную программу от 23.10.2026 № 602-99' : doc.title.replace(/ \(PDF\)$/, ''),
        doc.href)),
    ]);
    // Keep the archived source as a document, explicitly identified as an annulment.
    for (const notice of group.notices || []) {
      if (notice.source) items.push(card('Сведения об отмене перечня лекарственных препаратов, назначаемых по решению врачебных комиссий', notice.source.href));
    }
    return items;
  }).join('\n');
  const groups = `<ul class="documents-list">\n${cards}\n</ul>`;
  // Founders are disclosed in the unchanged EGRUL extract above.
  const fields = [...data.organization.fields.filter(field => field.label !== 'Учредители').map(field => ({...field,
    value:field.label.includes('адрес') || field.label.startsWith('Адрес')
      ? field.value.replace('проспект Обуховской Обороны, д. 271, литера Ж', 'пр. Обуховской Обороны, 271, лит. Ж').replaceAll('помещ.', 'пом.')
      : field.value,
  })), {
    label:'Источник сведений',
    value:data.organization.sourceNote.replace(/^Сведения приведены по выпискам/, 'Выписки'),
  }];
  const organization = `<div class="organization-information"><dl class="organization-details">${fields.map(field => `<div><dt>${e(field.label)}</dt><dd>${e(field.value)}</dd></div>`).join('\n')}</dl></div>`;
  const content = `    <section class="info-section" aria-labelledby="documents-title">
      <h1 id="documents-title">Документы</h1>
      <div class="info-content document-groups">${groups}</div>
    </section>
    <section class="info-section info-license" aria-labelledby="license-heading">
      <h2 id="license-heading">Лицензия</h2>
      <div class="info-content">${organization}</div>
    </section>`;
  return page('Документы и лицензия', 'Документы клиники, реквизиты и сведения о лицензии.', 'next-documents-page', content);
}

export function renderVacanciesFigma() {
  const content = `    <section class="info-section" aria-labelledby="vacancies-title">
      <h1 id="vacancies-title">Вакансии</h1>
      <div class="info-content vacancies-list">
        <div class="vacancy-row"><span>Врач-стоматолог-терапевт</span><span class="vacancy-salary">по договорённости</span></div>
        <div class="vacancy-row"><span>Врач-стоматолог-терапевт</span><span class="vacancy-salary">от 50 000 ₽</span></div>
      </div>
    </section>
    <section class="info-section" aria-labelledby="conditions-title">
      <h2 id="conditions-title">Условия труда и&nbsp;требования</h2>
      <div class="info-content vacancy-conditions">
        <div><h3>Условия</h3><ul><li>Оформление по ТК</li><li>Сменный график</li><li>Молодой дружный коллектив</li><li>Работа в Невском районе</li></ul></div>
        <div><h3>Опыт</h3><p>От 1 года</p></div>
      </div>
    </section>
    <section class="info-section" aria-labelledby="work-title">
      <h2 id="work-title">О работе с нами</h2>
      <div class="info-content info-copy">
        <p>Уважаемые коллеги, настоящий профессионал – это редкость, и мы возьмем всех, кто соответствует нашим требованиям.</p>
        <p>Персонал – это душа клиники. Профессиональные навыки приобрести легко, но этого мало, так как важна сама личность, которая способна выполнять свою работу гармонично и профессионально, завоевать доверие взыскательного клиента, создать для него комфортные условия, поддержать разговор. За профессиональным успехом стоит большая работа над собой, развитие своего мастерства и себя как личности. Также важна работоспособность и понимание того, что клиент требует внимания независимо от того, первый он посетитель за день или пятый. Во время обслуживания надо уметь поддержать тему разговора приятную и интересную клиенту.</p>
        <p>Ваш внешний вид не должен давать посетителям повод сомневаться в вашем профессионализме. В нашей команде не уживаются люди с позицией «и так сойдет». Мы приглашаем тех, кто разделяет наши взгляды на дело и профессию. Искренне принимая такую позицию, вы сможете добиться успеха, доверия клиентов и, как следствие, финансового благополучия.</p>
        <p>Ждем тех, кто увидел в этом обращении свой шанс на успех, не жалуется на трудности, хочет честно и плодотворно работать в достойных условиях с руководством, заинтересованном в росте его благосостояния, мастерства и личности.</p>
        <p>С уважением, Стоматологическая клиника «Метелица»</p>
      </div>
    </section>`;
  return page('Вакансии', 'Вакансии, условия работы и требования клиники Метелица.', 'next-vacancies-page', content);
}
for (const [name, render] of [['documents', renderDocumentsFigma], ['vacancies', renderVacanciesFigma]]) {
  const target = 'dist/' + name + '-figma.html';
  const html = render();
  if (process.argv.includes('--check')) assert.equal(read(target), html, 'Regenerate ' + target);
  else fs.writeFileSync(new URL(target, root), html);
}
