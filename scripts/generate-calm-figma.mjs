import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { serviceDoctorDeck } from './next-service-content.mjs';
import { homeServiceImage } from './next-service-images.mjs';
import { renderNextServicePage, serviceSection, servicePrices, serviceControls, serviceReviews, serviceVideo, serviceImage, noOrphans } from './next-service-components.mjs';
import { allReviews } from './next-review-data.mjs';
import { readImportedReviews, escapeHtml as esc } from './next-doctors.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const data=()=>JSON.parse(read('data/metelitsa-2-calm.json'));
const copy = value => noOrphans(esc(value));
const photo = (src,alt) => serviceImage({src:'assets/'+src,alt});
const gallery = (first,second) => `<div class="calm-gallery">${first}${second}</div>`;

function sedationReviews() {
  const imported = readImportedReviews(JSON.parse(read('dist/reviews.json')));
  const selected = ['6e05ecky22260mdmv0pektag98','#review335929'];
  return allReviews(imported).filter(r=>selected.some(key=>r.url.endsWith(key)))
    .map((r,i)=>({...r,id:'sedation-review-'+i,type:'text'}));
}

function results(cases) {
  return `<section class="section deck section-shell service-results" id="results" aria-labelledby="results-title" data-carousel>
    <div class="section-heading"><h2 id="results-title">Результаты лечения</h2>${serviceControls('результатов лечения')}</div>
    <div class="carousel calm-results" tabindex="0" aria-label="До и после лечения во сне">${cases.map(c=>`<article aria-label="${esc(c.title)}">${[c.before,c.after].map(item=>`<button type="button" data-service-image="${esc(item.src)}" data-image-title="${esc(item.alt)}">${serviceImage(item)}<span aria-hidden="true">${esc(item.alt)}</span></button>`).join('')}</article>`).join('')}</div>
  </section>`;
}

export function renderCalmFigma(kind='sleep'){
  const d=data();
  const sleep=kind==='sleep';
  const method=d.methods.find(m=>m.id===kind);
  const sleepHero={src:homeServiceImage('lechenie-vo-sne.html'),alt:'Ребёнок знакомится с маской перед лечением'};
  const sedationHero=d.methods.find(m=>m.id==='sedation').image;
  const lead=sleep
    ? 'Лечим зубы под общей анестезией, когда обычный стоматологический приём затруднён из-за сильного страха, особенностей здоровья или большого объёма лечения'
    : 'Седация закисью азота помогает расслабиться во время лечения. Пациент остаётся в сознании, слышит врача и может отвечать на его вопросы.';
  const intro=sleep ? [
    'Лечение зубов не всегда удаётся провести на обычном приёме. Иногда даже при бережном подходе пациенту сложно справиться с тревогой или долго находиться в стоматологическом кресле.',
    'В таких ситуациях врач может предложить лечение под общей анестезией.'
  ] : [
    'Иногда пациент готов лечить зубы, но тревога мешает спокойно сидеть в кресле. Так бывает, например, после неприятного опыта лечения.',
    'Врач может предложить седацию закисью азота в следующих случаях.'
  ];
  const signs=sleep ? ['Выраженный страх стоматологического лечения','Повышенный рвотный рефлекс','Большой объём необходимого лечения','Сложности с установлением контакта с врачом','Особенности развития или состояния здоровья'] : method.indications.slice(0,3);
  const note=sleep ? 'Решение о проведении лечения под общей анестезией принимается индивидуально после консультации специалистов.' : 'На консультации стоматолог обсудит с вами, подходит ли этот способ и как будет проходить приём.';
  const steps=sleep ? ['Консультация стоматолога','Подготовка к лечению','Лечение во сне','Пробуждение','После лечения']
    : ['Врач обсуждает с пациентом план лечения','Пациент надевает носовую маску','Через маску поступает смесь кислорода и закиси азота','Стоматолог проводит лечение','Врач оценивает самочувствие пациента'];
  const prices=sleep ? d.prices[1] : {...d.prices[0],rows:d.prices[0].rows.map((r,i)=>({...r,label:'Седация закисью азота, '+(i?'1 час':'30 минут')}))};
  const sections=[
    serviceSection({id:kind,title:sleep?'Когда стоит рассмотреть лечение во сне':'Когда стоит рассмотреть седацию',
      body:`<div class="service-prose">${intro.map(p=>`<p>${copy(p)}</p>`).join('')}<ul class="service-signs">${signs.map(s=>`<li>${copy(s)}</li>`).join('')}</ul><p>${copy(note)}</p></div>`}),
    serviceSection({id:'procedure',title:sleep?'Что происходит, пока вы или ребёнок спите':'Как действует седация',
      body:sleep ? gallery(photo('next-sleep-1.jpg','Лечение зубов под общей анестезией'),photo('next-sleep-2.jpg','Анестезиологическое оборудование'))+
        `<p class="calm-copy">${copy('Пока стоматолог занимается лечением зубов, анестезиологическая команда непрерывно наблюдает за состоянием пациента, контролируя дыхание, сердечный ритм, артериальное давление и другие жизненно важные показатели.')}</p>`
        : `<div class="calm-video">${serviceVideo(method.video)}<div class="service-prose"><p>${copy(method.description[1])}</p><p>${copy(method.description[2])}</p></div></div>`}),
    serviceSection({id:'steps',title:sleep?'Как проходит лечение зубов под наркозом':'Как проходит лечение под седацией',
      body:`<ol class="calm-steps">${steps.map(s=>`<li>${copy(s)}</li>`).join('')}</ol>`}),
    serviceSection({id:'recovery',title:sleep?'Просыпаться в спокойной обстановке':'После седации',
      body:sleep ? gallery(photo('next-sleep-3.jpg','Комната пробуждения'),photo('next-sleep-4.jpg','Специалист клиники'))+
        `<p class="calm-copy">${copy('После завершения лечения пациент восстанавливается в отдельной комнате пробуждения. Медицинская команда наблюдает за его состоянием и определяет, когда можно возвращаться домой.')}</p>`
        : `<p class="service-prose">${copy('После завершения лечения и оценки состояния врачом пациент может идти домой.')}</p>`}),
    serviceSection({id:'prices',title:'Стоимость лечения',body:`<div class="service-open-price calm-prices" id="calm-price-${sleep?1:0}">${servicePrices([prices])}<p>${copy('Здесь указана стоимость '+(sleep?'общей анестезии':'седации')+'. Лечение зубов оплачивается отдельно. Актуальные цены уточняйте у администратора.')}</p></div>`}),
    sleep ? results(d.cases) : '',
    `<section class="section-shell calm-other" id="${sleep?'sedation':'sleep'}" aria-labelledby="other-title"><div>
      <h2 id="other-title">${sleep?'Лечение без погружения в сон':'Лечение зубов во сне'}</h2>
      <p>${copy(sleep?'В некоторых случаях справиться со страхом и тревогой помогает седация закисью азота. Пациент расслабляется, оставаясь в сознании и сохраняя контакт с врачом.':'Если пациенту сложно перенести приём в сознании, врач может предложить общую анестезию. Во время лечения пациент спит.')}</p>
      <a class="text-link" href="${sleep?'sedaciya':'lechenie-vo-sne'}.html">${sleep?'подробнее о седации':'подробнее о лечении во сне'}</a></div>${serviceImage(sleep?sedationHero:sleepHero)}</section>`,
    serviceReviews(sleep?d.reviews:sedationReviews()),
    serviceDoctorDeck('comfort')
  ];
  return renderNextServicePage({title:method.title,titleHtml:sleep?'Лечение зубов<br>во&nbsp;сне':undefined,lead,hero:sleep?sleepHero:sedationHero,priceLabel:'цены',pageClass:'calm-page'},sections.join('\n'));
}

// Examples are a separate noindex page, never injected into a patient's service page.
export function renderServicePrototypes(){
  const d=data();
  const blocks=[
    serviceSection({id:'prices',title:'Одна категория цен',body:servicePrices([d.prices[0]],'auto','prototype-one')}),
    serviceSection({id:'example-open-prices',title:'Небольшие группы цен',body:servicePrices(d.prices,'auto','prototype-open')}),
    serviceSection({id:'example-accordion-prices',title:'Раскрывающиеся группы цен',body:servicePrices(d.prices,'accordion','prototype-accordion')}),
    serviceSection({id:'example-rich',title:'Варианты контентного блока',aside:`${serviceVideo(d.methods[0].video)}<p>${noOrphans(esc(d.methods[1].description[0]))}</p>`,body:`<div class="service-rich-copy"><h3>Текст и изображение</h3>${d.methods[1].description.map(p=>`<p>${noOrphans(esc(p))}</p>`).join('')}${serviceImage(d.methods[1].image,'service-rich-image')}<h3>Видео о лечении</h3><div class="service-video-grid">${d.methods.map(m=>serviceVideo(m.video)).join('')}</div><details class="service-rich-more"><summary>Показать ещё</summary><p>${noOrphans(esc(d.methods[1].safety))}</p></details></div>`}),
    serviceReviews([{...d.reviews[0],id:'prototype-text',type:'text',screenshots:[]},{...d.reviews[1],id:'prototype-mixed'},{id:'prototype-screenshot',type:'screenshot',screenshots:d.reviews[2].screenshots},{id:'prototype-video',type:'video',video:d.methods[0].video}],{id:'example-reviews',title:'Варианты отзывов'}),
  ];
  return renderNextServicePage({title:'Шаблон страницы услуги',lead:'Заготовки блоков для других направлений лечения.',hero:d.hero},blocks.join('\n'),{prototypes:true});
}
export function generateCalmFigma({check=false}={}){
  const outputs={'lechenie-vo-sne-figma.html':renderCalmFigma(),'sedaciya-figma.html':renderCalmFigma('sedation'),'service-template-figma.html':renderServicePrototypes()};
  for(const [name,html] of Object.entries(outputs)){const file=path.join(root,'dist',name);if(check)assert.equal(fs.readFileSync(file,'utf8'),html,`Regenerate ${name}`);else fs.writeFileSync(file,html);}
  console.log(`${check?'Verified':'Generated'} Metelitsa 2 calm treatment and service prototypes.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){assert.ok(process.argv.slice(2).every(arg=>arg==='--check'));generateCalmFigma({check:process.argv.includes('--check')});}
