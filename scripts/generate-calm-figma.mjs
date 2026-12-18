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
  const reviews = allReviews(imported).filter(r=>selected.some(key=>r.url.endsWith(key)))
    .map((r,i)=>({...r,id:'sedation-review-'+i,type:'text'}));
  // VK-6650, R-6650-118. The year of the original review is unknown.
  reviews.push({id:'sedation-vk-6650',author:'Родитель пациента',type:'text',
    text:'Пациент - мой ребенок 3,8 лет. Лечение проходили под седацией, никаких страхов и сомнений не было. Консультации исчерпывающие, ни один вопрос не остался без ответа, лечение прошло согласно предварительного плана лечения. После лечения тоже все прошло хорошо. В клинике шикарная детская комната. Выражаю благодарность всем сотрудникам клиники и конечно рекомендую всем маленьким пациентам'});
  return reviews;
}

function questions(sleep) {
  // AAPD, Use of Nitrous Oxide for Pediatric Dental Patients. NHS, Northern Care Alliance, dental GA.
  const items = sleep ? [
    ['Чем лечение во сне отличается от седации?', 'Во время общей анестезии пациент без сознания и не реагирует на обращение. При седации закисью азота он остаётся в сознании и может разговаривать с врачом.'],
    ['Когда врач может предложить лечение во сне?', 'Например, если ребёнку нужно вылечить много зубов, а сильная тревога или особенности здоровья мешают провести лечение в сознании. Врач обсудит с вами возможные варианты, их преимущества и риски.'],
    ['Что рассказать анестезиологу до лечения?', 'Расскажите о заболеваниях, аллергиях, лекарствах и о том, как вы или ребёнок переносили анестезию раньше. Упомяните, если у близких родственников были осложнения при наркозе.'],
    ['Можно ли есть и пить перед лечением?', 'Перед общей анестезией важно выдержать перерыв в еде и питье. Для еды, молока и прозрачных жидкостей сроки разные. Заранее уточните их у анестезиолога. Если вы или ребёнок поели или попили позже указанного времени, обязательно скажите об этом врачу.'],
    ['Что делать, если ребёнок простудился?', 'Если появились насморк, кашель или температура, свяжитесь с клиникой до визита. При инфекции дыхательных путей риск осложнений со стороны дыхания выше. Анестезиолог оценит, стоит ли перенести лечение.'],
    ['Кто следит за состоянием пациента во время лечения?', 'Пока стоматолог лечит зубы, анестезиологическая команда следит за дыханием, уровнем кислорода в крови, пульсом и давлением. Наблюдение продолжается и во время пробуждения.'],
    ['Когда можно отправляться домой?', 'После пробуждения врач оценит дыхание, самочувствие и степень восстановления пациента. Уехать можно, когда врач разрешит. Заранее договоритесь, кто из взрослых сопроводит вас или ребёнка домой и побудет рядом после лечения.']
  ] : [
    ['Чем седация отличается от лечения во сне?', 'При седации закисью азота вы остаётесь в сознании, слышите врача и можете попросить сделать паузу. Лечение во сне проходит под общей анестезией. В это время пациент без сознания и не реагирует на обращение.'],
    ['Заменяет ли седация местную анестезию?', 'Нет. Закись азота помогает справиться с тревогой. Если процедура может быть болезненной, стоматолог дополнительно обезболит область лечения.'],
    ['С какого возраста можно применять седацию?', 'Врач учитывает возраст и то, как ребёнок общается с ним на приёме. Важно, чтобы ребёнок соглашался надеть маску, мог дышать через нос и выполнять простые просьбы. Готовность к этому у детей появляется в разное время.'],
    ['Как подготовиться к приёму?', 'Расскажите врачу о заболеваниях, аллергиях и лекарствах, которые принимаете вы или ребёнок. Заранее уточните рекомендации по еде и питью. Ребёнку можно предложить дома потренироваться спокойно дышать носом.'],
    ['Можно ли проводить седацию при насморке?', 'При заложенном носе трудно вдыхать смесь через маску. Если появился насморк, кашель или поднялась температура, свяжитесь с клиникой до приёма. Врач подскажет, нужно ли перенести визит.'],
    ['Какие существуют противопоказания?', 'Седация закисью азота может быть противопоказана при острой инфекции дыхательных путей, некоторых заболеваниях лёгких или после недавней операции на среднем ухе. Сообщите врачу, если у вас или ребёнка выявлен дефицит витамина B12. Врач оценит риски с учётом состояния здоровья.'],
    ['Когда можно отправляться домой?', 'Действие закиси азота обычно проходит за несколько минут. Уйти можно, когда вы или ребёнок снова чувствуете себя как обычно, а врач проверил состояние и разрешил отправляться домой.']
  ];
  return serviceSection({id:'faq',title:'Ответы на вопросы',body:`<div class="service-disclosures">${items.map(([q,a])=>`<details data-smooth-disclosure name="calm-faq"><summary><span>${copy(q)}</span><span class="service-disclosure-arrow" aria-hidden="true"></span></summary><div class="service-disclosure-copy"><p>${copy(a)}</p></div></details>`).join('')}</div>`});
}

function stories(video) {
  const cards = [
    {kinescope:video.kinescope,aspectRatio:464/848,title:'Первый приём без страха',
      description:'Никита боялся лечить зубы. Когда началось воспаление, в «Метелице» ему удалили зуб под седацией закисью азота. Мама Никиты рассказывает, как прошёл его первый визит в клинику.'},
    {vk:'https://vk.ru/video_ext.php?oid=-18568294&id=456240486&hash=8763343538974f10',aspectRatio:16/9,title:'Ребёнок сам захотел вернуться',
      description:'Шестилетний Максим очень переживал перед лечением зубов. Во время приёма под седацией он спокойно смотрел мультфильмы и общался с врачом. После лечения Максим сам захотел снова прийти к стоматологу.'}
  ];
  return serviceSection({id:'stories',title:'Когда лечение перестаёт пугать',body:`<div class="calm-stories">${cards.map((card,i)=>`<article>${serviceVideo({...card,poster:{src:'assets/next-sedation-story-'+(i+1)+'.png',alt:''}})}<h3>${copy(card.title)}</h3><p>${copy(card.description)}</p></article>`).join('')}</div>`});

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
  const steps=['Консультация стоматолога','Подготовка к лечению','Лечение во сне','Пробуждение','После лечения'];
  const prices=sleep ? d.prices[1] : {...d.prices[0],rows:d.prices[0].rows.map((r,i)=>({...r,label:'Седация закисью азота, '+(i?'1 час':'30 минут')}))};
  const sections=[
    serviceSection({id:kind,title:sleep?'Когда стоит рассмотреть лечение во сне':'Когда стоит рассмотреть седацию',
      body:`<div class="service-prose">${intro.map(p=>`<p>${copy(p)}</p>`).join('')}<ul class="service-signs">${signs.map(s=>`<li>${copy(s)}</li>`).join('')}</ul><p>${copy(note)}</p></div>`}),
    serviceSection({id:'procedure',title:sleep?'Что происходит, пока вы или ребёнок спите':'Как действует седация',
      body:sleep ? gallery(photo('next-sleep-1.jpg','Лечение зубов под общей анестезией'),photo('next-sleep-2.jpg','Анестезиологическое оборудование'))+
        `<p class="calm-copy">${copy('Пока стоматолог занимается лечением зубов, анестезиологическая команда непрерывно наблюдает за состоянием пациента, контролируя дыхание, сердечный ритм, артериальное давление и другие жизненно важные показатели.')}</p>`
        : `<div class="service-prose">${[
          'Вы дышите через небольшую маску на носу. Через неё поступает смесь кислорода и закиси азота. Обычно через несколько минут становится спокойнее.',
          'Во время лечения вы слышите стоматолога, можете отвечать на вопросы и попросить о перерыве. Если зуб нужно обезболить, врач использует местную анестезию.',
          'В конце приёма врач прекращает подачу закиси азота. Некоторое время вы дышите через маску чистым кислородом. Затем врач проверяет ваше самочувствие.'
        ].map(p=>`<p>${copy(p)}</p>`).join('')}</div>`}),
    sleep ? serviceSection({id:'steps',title:'Как проходит лечение зубов под наркозом',
      body:`<ol class="calm-steps">${steps.map((s,i)=>`<li><span aria-hidden="true">${i+1}</span>${copy(s)}</li>`).join('')}</ol>`}) : stories(method.video),
    sleep ? serviceSection({id:'recovery',title:'Просыпаться в спокойной обстановке',
      body:gallery(photo('next-sleep-3.jpg','Комната пробуждения'),photo('next-sleep-4.jpg','Специалист клиники'))+
        `<p class="calm-copy">${copy('После завершения лечения пациент восстанавливается в отдельной комнате пробуждения. Медицинская команда наблюдает за его состоянием и определяет, когда можно возвращаться домой.')}</p>`}) : '',
    serviceSection({id:'prices',title:'Стоимость лечения',body:`<div class="service-open-price calm-prices" id="calm-price-${sleep?1:0}">${servicePrices([prices])}<p>${copy('Здесь указана стоимость '+(sleep?'общей анестезии':'седации')+'. Лечение зубов оплачивается отдельно. Актуальные цены уточняйте у администратора.')}</p></div>`}),
    sleep ? results(d.cases) : '',
    `<section class="section-shell calm-other" id="${sleep?'sedation':'sleep'}" aria-labelledby="other-title"><div>
      <h2 id="other-title">${sleep?'Лечение без погружения в сон':'Лечение зубов во сне'}</h2>
      <p>${copy(sleep?'В некоторых случаях справиться со страхом и тревогой помогает седация закисью азота. Пациент расслабляется, оставаясь в сознании и сохраняя контакт с врачом.':'Если пациенту сложно перенести приём в сознании, врач может предложить общую анестезию. Во время лечения пациент спит.')}</p>
      <a class="text-link" href="${sleep?'sedaciya':'lechenie-vo-sne'}.html">${sleep?'подробнее о седации':'подробнее о лечении во сне'}</a></div>${serviceImage(sleep?sedationHero:sleepHero)}</section>`,
    serviceReviews(sleep?d.reviews:sedationReviews()),
    questions(sleep),
    serviceDoctorDeck(sleep?'comfort':'sedation',sleep ? ['nikitenok','chernyh','sizonec','novakovskaya','ilina','barmashev'] : ['cvirko','sizonec'])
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
