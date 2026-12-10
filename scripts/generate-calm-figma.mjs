import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { serviceDoctorDeck } from './next-service-content.mjs';
import { homeServiceImage } from './next-service-images.mjs';
import { renderNextServicePage, serviceMethod, serviceSection, servicePrices, serviceCases, serviceReviews, serviceVideo, serviceImage, noOrphans } from './next-service-components.mjs';
import { escapeHtml as esc } from './generate-doctors.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const data=()=>JSON.parse(read('data/metelitsa-2-calm.json'));
function doctorDeck(){return serviceDoctorDeck('comfort');}
export function renderCalmFigma(){
  const d=data();
  const blocks={
    methods:()=>d.methods.map(serviceMethod).join('\n'),
    prices:()=>serviceSection({id:'prices',title:'Стоимость лечения',aside:`<p>${noOrphans(esc(d.priceNote))}</p>`,body:servicePrices(d.prices,'auto','calm')}),
    cases:()=>serviceCases(d.cases),reviews:()=>serviceReviews(d.reviews),doctors:doctorDeck,
    recovery:()=>serviceSection({id:'recovery',title:d.recovery.title,body:`<div class="service-rich-copy">${serviceImage(d.recovery.image,'service-rich-image')}<div class="service-method-copy"><ul class="service-signs">${d.recovery.items.map(s=>`<li>${noOrphans(esc(s))}</li>`).join('')}</ul></div></div>`}),
  };
  for(const key of d.enabledBlocks)assert.ok(blocks[key],`Unknown service block ${key}`);
  const image = homeServiceImage('lechenie-vo-sne.html');
  return renderNextServicePage({...d,hero:d.pageHero ?? (image ? {src:image,alt:d.title} : d.hero)},d.enabledBlocks.map(key=>blocks[key]()).join('\n'));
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
  const outputs={'lechenie-vo-sne-figma.html':renderCalmFigma(),'service-template-figma.html':renderServicePrototypes()};
  for(const [name,html] of Object.entries(outputs)){const file=path.join(root,'dist',name);if(check)assert.equal(fs.readFileSync(file,'utf8'),html,`Regenerate ${name}`);else fs.writeFileSync(file,html);}
  console.log(`${check?'Verified':'Generated'} Metelitsa 2 calm treatment and service prototypes.`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){assert.ok(process.argv.slice(2).every(arg=>arg==='--check'));generateCalmFigma({check:process.argv.includes('--check')});}
