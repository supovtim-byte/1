// Service videos are mounted only after an explicit click; previews stay still.
(() => {
  const mobile=matchMedia('(max-width:600px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sections=[...document.querySelectorAll('main > section:not(.service-hero):not(.appointment)')];
  const rails=sections.flatMap(section=>{
    let rail=section.querySelector(':scope > [data-sticky-heading]');
    if(!rail){const h=section.querySelector(':scope > h2,:scope > .section-heading h2');if(!h)return [];rail=document.createElement('div');rail.className='service-heading-rail';rail.dataset.stickyHeading='';h.before(rail);rail.append(h);}
    return [{section,rail,extra:rail.querySelector('[data-sticky-extra]'),origin:0,shift:0}];
  });
  let frame=0,measureNext=true;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function update(){
    frame=0;const scroll=scrollY,viewport=innerHeight,style=getComputedStyle(document.documentElement);
    const rawEdge=style.getPropertyValue('--content-edge'),edge=parseFloat(rawEdge)*(rawEdge.includes('rem')?parseFloat(style.fontSize):1);
    const base=Math.max(10,edge-(mobile.matches?10:10*innerWidth/1920));
    const toolbar=parseFloat(style.getPropertyValue('--accessibility-toolbar-height'))||0,header=document.querySelector('.site-header.is-pinned');
    const top=toolbar+Math.max(base,header&&!mobile.matches?header.getBoundingClientRect().height+10:0);
    if(measureNext){rails.forEach(r=>{r.origin=r.rail.getBoundingClientRect().top+scroll-r.shift;});measureNext=false;}
    rails.forEach((r,i)=>{
      const next=rails[i+1],end=next?next.origin-viewport*.55:r.section.getBoundingClientRect().bottom+scroll-viewport*.45;
      const shift=clamp(scroll+top-r.origin,0,Math.max(0,end+top-r.origin));r.shift=shift;
      r.rail.style.setProperty('--sticky-shift',shift+'px');r.rail.classList.toggle('is-service-pinned',shift>1);
      if(r.extra){const travel=Math.max(0,scroll+top-r.origin),fade=clamp(travel/Math.max(60,Math.min(viewport*.25,180*innerWidth/1920)),0,1);r.extra.style.opacity=String(reduced.matches?(fade>0?0:1):1-fade);r.extra.inert=fade>.95;}
    });
  }
  function schedule(measure=false){measureNext ||= measure;if(!frame)frame=requestAnimationFrame(update);}
  addEventListener('scroll',()=>schedule(),{passive:true});addEventListener('resize',()=>schedule(true),{passive:true});
  document.fonts.ready.then(()=>schedule(true));const resize=new ResizeObserver(()=>schedule(true));sections.forEach(s=>resize.observe(s));
  const header=document.querySelector('.site-header');if(header)new MutationObserver(()=>schedule()).observe(header,{attributes:true,attributeFilter:['class']});schedule(true);
  for(const range of document.querySelectorAll('[data-compare-control]')){
    const comparison=range.closest('[data-comparison]');
    const sync=()=>{const n=clamp(Number(range.value),0,100);comparison.style.setProperty('--compare-position',n+'%');range.setAttribute('aria-valuetext',`До лечения: ${n}%, после: ${100-n}%`);};
    range.addEventListener('input',sync);range.addEventListener('pointerdown',e=>e.stopPropagation());sync();
  }
  const dialog=document.querySelector('#service-media-dialog');if(!dialog)return;
  const title=dialog.querySelector('h2'),body=dialog.querySelector('[data-service-media-content]');let opener;
  function open(label,content,button){opener=button;title.textContent=label;body.replaceChildren(content);if(!dialog.open)dialog.showModal();dialog.classList.remove('is-settled');title.focus({preventScroll:true});}
  for(const button of document.querySelectorAll('[data-service-kinescope],[data-service-video-src]'))button.addEventListener('click',()=>{
    const label=button.dataset.videoTitle||'Видео о лечении';let player;
    if(button.dataset.serviceKinescope){player=document.createElement('iframe');player.src='https://kinescope.io/embed/'+encodeURIComponent(button.dataset.serviceKinescope);player.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';player.allowFullscreen=true;player.title=label;}
    else{player=document.createElement('video');player.src=button.dataset.serviceVideoSrc;player.controls=true;player.playsInline=true;}
    player.className='service-player';open(label,player,button);
  });
  for(const button of document.querySelectorAll('[data-service-image]'))button.addEventListener('click',()=>{const image=document.createElement('img');image.src=button.dataset.serviceImage;image.alt=button.dataset.imageTitle||'Отзыв';image.className='service-full-image';open(image.alt,image,button);});
  for(const button of document.querySelectorAll('[data-service-review]'))button.addEventListener('click',()=>{
    const card=button.closest('.service-review-card'),content=document.createElement('div');content.className='service-full-review';
    const p=document.createElement('p');p.textContent=card.querySelector('[data-service-review-text]')?.content.textContent||'';content.append(p);
    for(const img of card.querySelectorAll('.service-review-screenshots img')){const copy=img.cloneNode();copy.loading='eager';content.append(copy);}
    open(button.textContent.trim(),content,button);
  });
  dialog.addEventListener('close',()=>{body.replaceChildren();opener?.focus({preventScroll:true});});
})();
