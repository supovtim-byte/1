const config = /* CONFIG */;
export async function createLegacyUi(options = {}) {
  const host = document.createElement('div');
  host.id = 'metelitsa-shared-drawers';
  const root = host.attachShadow({mode:'open'});
  const sheet = document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('legacy-next-ui.css?v=20261204-focus-copy',import.meta.url);
  const loaded=new Promise((resolve,reject)=>{sheet.onload=resolve;sheet.onerror=reject;});
  root.append(sheet);
  const wrapper=document.createElement('div');wrapper.className='metelitsa-next';wrapper.innerHTML=config.html;root.append(wrapper);document.body.append(host);
  await loaded;
  document.querySelectorAll('[data-book], [data-mobile-menu]').forEach(button=>button.setAttribute('aria-controls',host.id));
  // Query only the isolated component, except for the existing page's triggers.
  const ui={querySelector:s=>s==='[data-mobile-menu]'?document.querySelector(s):root.querySelector(s),querySelectorAll:s=>s==='[data-open-site-search]'?document.querySelectorAll(s):root.querySelectorAll(s)};
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const mobileLayout=matchMedia('(max-width: 600px)');
  const closePopover=()=>options.beforeOpen?.();
  /* DRAWER SOURCE */
  const mobileMenu=root.querySelector('#mobile-navigation');
  const bookingDialog=root.querySelector('#booking-dialog');
  const appointmentDialog=root.querySelector('#appointment-dialog');
  /* FORM SOURCE */
  /* SEARCH SOURCE */
  const selection=bookingDialog.querySelector('.appointment-selection');
  const form=bookingDialog.querySelector('form');
  const field=document.createElement('label');field.className='field context-field';field.hidden=true;
  const caption=document.createElement('span');caption.className='field-caption';
  const select=document.createElement('select');select.id='booking-context';field.htmlFor=select.id;field.append(caption,select);
  form.querySelector('.name-field').after(field);
  const normalize=s=>s.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  function contextFor(link){
    if(link.classList.contains('header-book')||(!link.dataset.book&&!link.matches('.doctor-book')))return null;
    const value=link.dataset.book?.trim()||'';
    const href=link.getAttribute('href')||'';
    const doctor=config.doctors.find(d=>href.split('#')[0].endsWith(`doctor-${d.id}.html`)||[d.name,...d.aliases].some(n=>normalize(n)===normalize(value)));
    if(doctor)return {kind:'doctor',item:doctor,items:config.doctors,label:'Врач'};
    if(!value)return null;
    const service=config.services.find(s=>normalize(s.name)===normalize(value));
    const item=service||{id:value,name:value};
    return {kind:'service',item,items:service?config.services:[item,...config.services],label:'Услуга'};
  }
  function bookFromTrigger(link){
    closePopover();selection.hidden=true;const context=contextFor(link);field.hidden=!context;select.disabled=!context;select.replaceChildren();
    if(context){caption.textContent=context.label;select.name=context.kind;select.setAttribute('aria-label',context.label);for(const item of context.items){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);}select.value=context.item.id;}
    openDrawer(bookingDialog, link);
  }
  // Doctor cards traditionally linked to a profile; their booking action now
  // opens the drawer with the actual bookable doctor selected.
  document.addEventListener('click',event=>{const link=event.target.closest?.('.doctor-book:not([data-book])');if(!link||!contextFor(link))return;event.preventDefault();bookFromTrigger(link);});
  const about=mobileMenu.querySelector('a[href="#about"]');if(about)about.href='index.html#about';
  root.querySelector('[data-large-text]').addEventListener('click',event=>{const active=document.documentElement.classList.toggle('mobile-large-text');event.currentTarget.setAttribute('aria-pressed',String(active));});
  root.querySelector('[data-accessibility]').addEventListener('click',event=>{options.accessibility?.();event.currentTarget.setAttribute('aria-pressed',String(document.documentElement.classList.contains('high-contrast')));});
  const mirror=()=>{host.className=[...document.documentElement.classList].filter(c=>/accessibility|high-contrast|mobile-large-text/.test(c)).join(' ');};mirror();new MutationObserver(mirror).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  let locked=false, previousOverflow='', previousOverscroll='';
  const lock=()=>{const open=!!root.querySelector('.drawer[open]');if(open&&!locked){previousOverflow=document.documentElement.style.overflow;previousOverscroll=document.documentElement.style.overscrollBehavior;document.documentElement.style.overflow='hidden';document.documentElement.style.overscrollBehavior='none';locked=true;}else if(!open&&locked){document.documentElement.style.overflow=previousOverflow;document.documentElement.style.overscrollBehavior=previousOverscroll;locked=false;}};
  new MutationObserver(lock).observe(root,{subtree:true,attributes:true,attributeFilter:['open']});
  // Old containers are removed only after their replacement is ready.
  for(const id of ['mobile-navigation','mobile-booking','appointment-dialog'])document.getElementById(id)?.remove();
  return {bookFromTrigger,openMessage:()=>openDrawer(appointmentDialog),root};
}
