// Service videos are mounted only after an explicit click; previews stay still.
(() => {
  const mobile=matchMedia('(max-width:1200px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  // Only the left column of a split section can stick; wide decks never stick.
  const sections=[...document.querySelectorAll('main > section.service-split')];
  const rails=sections.flatMap(section=>{
    let rail=section.querySelector(':scope > [data-sticky-heading]');
    if(!rail){const h=section.querySelector(':scope > h2,:scope > .section-heading h2');if(!h)return [];rail=document.createElement('div');rail.className='service-heading-rail';rail.dataset.stickyHeading='';h.before(rail);rail.append(h);}
    const slot=document.createElement('div');slot.className='service-heading-slot';rail.before(slot);slot.append(rail);
    return [{section,slot,rail,body:[...section.children].find(e=>e!==slot),extra:rail.querySelector('[data-sticky-extra]'),origin:0,height:0,release:0}];
  });
  let frame=0,measureNext=true;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  let base=60,toolbar=0;
  function update(){
    frame=0;const scroll=scrollY,viewport=innerHeight;
    if(mobile.matches){
      if(measureNext)rails.forEach(r=>{r.section.style.removeProperty('min-block-size');r.slot.style.removeProperty('block-size');r.rail.style.removeProperty('--service-header-shift');r.rail.classList.remove('is-service-pinned');if(r.extra){r.extra.style.opacity='1';r.extra.inert=false;}});
      measureNext=false;return;
    }
    if(measureNext){
      const style=getComputedStyle(document.documentElement),raw=style.getPropertyValue('--content-edge');
      const edge=parseFloat(raw)*(raw.includes('rem')?parseFloat(style.fontSize):1);
      toolbar=parseFloat(style.getPropertyValue('--accessibility-toolbar-height'))||0;
      base=Math.max(10,edge-10*innerWidth/1920)+toolbar;
      // Natural row heights are read only on resize/content changes, not every scroll.
      // Clear the previous sticky geometry before measuring natural content heights.
      // Otherwise a collapsed disclosure can leave its old row/slot height in place.
      rails.forEach(r=>{
        r.section.style.removeProperty('min-block-size');
        r.slot.style.removeProperty('block-size');
      });
      rails.forEach(r=>{
        const body=r.body;
        const extra=r.extra?r.extra.offsetHeight+parseFloat(getComputedStyle(r.extra).marginBlockStart):0;
        r.height=r.rail.offsetHeight;r.row=Math.max(r.height+extra,body?.getBoundingClientRect().height||0);
        r.section.style.minBlockSize=r.row+'px';r.rail.style.setProperty('--service-sticky-top',base+'px');
      });
      rails.forEach(r=>{
        r.origin=r.slot.getBoundingClientRect().top+scroll;
        const next=r.section.nextElementSibling,nextY=next?next.getBoundingClientRect().top+scroll:r.origin+r.row;
        const height=clamp(nextY-r.origin-viewport*.55+base+r.height,r.height,r.row);
        r.slot.style.blockSize=height+'px';r.release=r.origin+height-r.height-base;
      });
      measureNext=false;
    }
    const header=document.querySelector('.site-header'),rect=header?.getBoundingClientRect();
    const visibleHeader=rect?clamp(rect.bottom-toolbar,0,rect.height):0;
    // Follow the actual header position throughout its transition, even after scroll stops.
    if(header?.getAnimations().some(animation=>animation.playState==='running'))schedule();
    rails.forEach(r=>{
      const naturalTop=r.origin-scroll,offset=clamp(base+visibleHeader-naturalTop,0,visibleHeader);
      r.rail.style.setProperty('--service-header-shift',offset+'px');
      r.rail.classList.toggle('is-service-pinned',scroll+base>=r.origin&&scroll<=r.release);
      if(r.extra){const travel=Math.max(0,scroll+base+offset-r.origin),fade=clamp(travel/Math.max(60,Math.min(viewport*.25,180*innerWidth/1920)),0,1);r.extra.style.opacity=String(reduced.matches?(fade>0?0:1):1-fade);r.extra.inert=fade>.95;}
    });
  }
  function schedule(measure=false){measureNext ||= measure;if(!frame)frame=requestAnimationFrame(update);}
  addEventListener('scroll',()=>schedule(),{passive:true});addEventListener('resize',()=>schedule(true),{passive:true});
  document.fonts.ready.then(()=>schedule(true));const resize=new ResizeObserver(()=>schedule(true));sections.forEach(s=>resize.observe(s));
  // Observe the actual content too: a retained section minimum can mask its shrinkage.
  rails.forEach(r=>{if(r.body)resize.observe(r.body);resize.observe(r.rail);if(r.extra)resize.observe(r.extra);});
  const header=document.querySelector('.site-header');if(header)new MutationObserver(()=>schedule()).observe(header,{attributes:true,attributeFilter:['class']});schedule(true);
  // Deep links from the catalogue retain the selected price group and matching rows.
  let contextTimer, contextRun=0, contextNodes=[];
  function clearPriceContext(){
    clearTimeout(contextTimer);
    contextNodes.forEach(node=>node.classList.remove('is-price-context-group','is-price-context-row'));
    contextNodes=[];
  }
  async function revealPriceContext(){
    const run=++contextRun;
    clearPriceContext();
    let anchor;
    try { anchor=decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target=document.getElementById(anchor);
    if(!target || !target.closest('#prices')) return;
    const group=target.closest('details,.service-open-price') || (target.matches('[id^="price-group-"]') ? target : null);
    if(!group) return;
    const details=group.matches('details') ? group : null;
    if(details && !details.open){
      // Use the same disclosure control as a manual click, preserving its animation and named group.
      details.querySelector('summary').click();
      if(!details.open) details.open=true;
      await Promise.allSettled(details.getAnimations().map(animation=>animation.finished));
    }
    if(run!==contextRun) return;
    const query=new URLSearchParams(location.search).get('price-rows');
    const allRows=[...group.querySelectorAll('dl > div')];
    const chosen=query===null ? [] : [...new Set(query.split(',').filter(n=>/^\d+$/.test(n)).map(Number))].map(i=>allRows[i]).filter(Boolean);
    group.classList.add('is-price-context-group');
    chosen.forEach(row=>row.classList.add('is-price-context-row'));
    contextNodes=[group,...chosen];
    // For long lists, bring the first matching row into view instead of hiding it below the fold.
    const first=chosen[0];
    const scrollTarget=first && first.getBoundingClientRect().top-group.getBoundingClientRect().top>innerHeight*.60 ? first : group;
    scrollTarget.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    contextTimer=setTimeout(clearPriceContext,3900);
  }
  addEventListener('hashchange',revealPriceContext);
  // Deferred scripts are ready before DOMContentLoaded; do not wait for offscreen images.
  if(location.hash) addEventListener('DOMContentLoaded',()=>requestAnimationFrame(revealPriceContext),{once:true});
  function connectComparison(range){
    const comparison=range.closest('[data-comparison]');
    const sync=()=>{const n=clamp(Number(range.value),0,100);comparison.style.setProperty('--compare-position',n+'%');range.setAttribute('aria-valuetext',`До лечения: ${n}%, после: ${100-n}%`);};
    range.addEventListener('input',sync);range.addEventListener('pointerdown',e=>e.stopPropagation());sync();
  }
  document.querySelectorAll('[data-compare-control]').forEach(connectComparison);
  const excerpts=document.querySelectorAll('.service-review-excerpt');
  function fitExcerpt(excerpt){const p=excerpt.querySelector('p'),line=parseFloat(getComputedStyle(excerpt).lineHeight);if(p&&line>0)p.style.webkitLineClamp=String(Math.max(1,Math.floor(excerpt.clientHeight/line)));}
  const excerptResize=new ResizeObserver(entries=>entries.forEach(({target})=>fitExcerpt(target)));
  excerpts.forEach(excerpt=>{excerptResize.observe(excerpt);fitExcerpt(excerpt);});
  document.fonts.ready.then(()=>excerpts.forEach(fitExcerpt));
  const dialog=document.querySelector('#service-media-dialog');if(!dialog)return;
  const title=dialog.querySelector('h2'),body=dialog.querySelector('[data-service-media-content]');let opener,videoRatio=16/9;
  function fitPlayer(){
    if(!dialog.open || !dialog.classList.contains('is-service-video'))return;
    const panel=dialog.querySelector('.drawer-panel'),style=getComputedStyle(dialog);
    const availableWidth=dialog.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const availableHeight=dialog.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    const width=Math.max(1,Math.min(1120,availableWidth,availableHeight*videoRatio));
    panel.style.setProperty('--service-video-width',width+'px');
    panel.style.setProperty('--service-video-height',(width/videoRatio)+'px');
  }
  const playerResize=new ResizeObserver(fitPlayer);playerResize.observe(dialog);
  function open(label,content,button,ratio=null){opener=button;title.textContent=label;dialog.classList.toggle('is-service-video',ratio!==null);videoRatio=Number.isFinite(ratio)&&ratio>0?ratio:16/9;body.replaceChildren(content);if(!dialog.open)dialog.showModal();dialog.classList.remove('is-settled');if(ratio){fitPlayer();content.focus({preventScroll:true});}else title.focus({preventScroll:true});}
  for(const button of document.querySelectorAll('[data-service-kinescope],[data-service-video-src]')){
   button.addEventListener('pointerdown',event=>event.stopPropagation());
   button.addEventListener('click',()=>{
    const label=button.dataset.videoTitle||'Видео о лечении';let player;
    if(button.dataset.serviceKinescope){player=document.createElement('iframe');player.src='https://kinescope.io/embed/'+encodeURIComponent(button.dataset.serviceKinescope)+'?autoplay=1&muted=0&background=0&controls=1&playsinline=1&loop=0';player.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';player.allowFullscreen=true;player.title=label;}
    else{player=document.createElement('video');player.src=button.dataset.serviceVideoSrc;player.controls=true;player.autoplay=true;player.playsInline=true;player.muted=false;player.volume=1;}
    const ratio=Number(button.dataset.videoRatio)||16/9;
    player.className='service-player';open(label,player,button,ratio);
    if(player.tagName==='VIDEO'){
      player.addEventListener('loadedmetadata',()=>{if(player.videoWidth&&player.videoHeight){videoRatio=player.videoWidth/player.videoHeight;fitPlayer();}},{once:true});
      player.play().catch(error=>{if(error.name==='NotAllowedError'&&dialog.open&&player.isConnected){player.muted=true;player.play().catch(()=>{});}});
    }
   });
  }
  for(const button of document.querySelectorAll('[data-service-image]'))button.addEventListener('click',()=>{if(button.closest('.service-review-card')?.querySelector('[data-service-review-text]'))return;const image=document.createElement('img');image.src=button.dataset.serviceImage;image.alt=button.dataset.imageTitle||'Отзыв';image.className='service-full-image';open(image.alt,image,button);});
  for(const card of document.querySelectorAll('.service-review-card:has([data-service-review-text])'))card.addEventListener('click',event=>{
    if(event.target.closest('[data-service-kinescope],[data-service-video-src]'))return;
    const button=card.querySelector('[data-service-review]')||card,content=document.createElement('div');content.className='service-full-review';
    const p=document.createElement('p');p.textContent=card.querySelector('[data-service-review-text]')?.content.textContent||'';content.append(p);
    for(const img of card.querySelectorAll('.service-review-screenshots img')){const copy=img.cloneNode();copy.loading='eager';content.append(copy);}
    open(card.querySelector('h3')?.textContent.trim()||'Отзыв об услуге',content,button);
  });
  for(const button of document.querySelectorAll('[data-service-case]')){
    button.addEventListener('pointerdown',event=>event.stopPropagation());
    button.addEventListener('click',()=>{
      const card=button.closest('.service-case-card'),content=document.createElement('div');content.className='service-case-detail';
      const comparison=card.querySelector('[data-comparison]').cloneNode(true);content.append(comparison);
      comparison.querySelectorAll('[data-compare-control]').forEach(connectComparison);
      open(card.querySelector('h3').textContent.trim(),content,button);
    });
  }
  dialog.addEventListener('close',()=>{body.querySelectorAll('video').forEach(player=>{player.pause();player.removeAttribute('src');player.load();});body.replaceChildren();opener?.focus({preventScroll:true});});
})();

