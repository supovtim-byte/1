"""Render static service pages and selections from data/services.json. No browser fetch required."""
from pathlib import Path
import json,re,sys,subprocess
from html import escape as esc, unescape
ROOT=Path(__file__).resolve().parents[1]
def read(p): return (ROOT/p).read_text()
def e(s): return esc(s,quote=True)
def render(template,values):
 for key,value in values.items(): template=template.replace('{{'+key+'}}',value)
 if '{{' in template: raise ValueError('Unfilled template variable')
 return template

def price_groups():
 groups={}
 for m in re.finditer(r'<section class="prices-category" id="([^"]+)"[\s\S]*?</section>',read('dist/uslugi-i-ceny.html')):
  rows=[]
  for row in re.finditer(r'<dt><a[^>]*>(.*?)</a></dt><dd>(.*?)</dd>',m[0]):
   clean=lambda t:unescape(re.sub(r'<[^>]+>','',t))
   rows.append(dict(title=clean(row[1]),amount=clean(row[2])))
  groups[m[1]]=rows
 return groups

def starting_price(section,rows,selected):
 candidates=[row for n,row in enumerate(rows) if n in section.get('fromRows',range(len(rows))) and row in selected]
 assert candidates, 'No primary price rows'
 values=[]
 for row in candidates:
  # A range starts with its lower bound; preserve the original units in the detail rows.
  match=re.search(r'\d[\d\s\u00a0\u202f]*',row['amount'])
  assert match, row['amount']
  value=int(re.sub(r'\D','',match[0]))
  if value>0: values.append(value)
 assert values, 'No positive starting prices'
 return 'от '+format(min(values),',').replace(',', '\u00a0')+'\u00a0₽'

def render_prices(service,data,groups):
 blocks=[]
 for section in service['priceSections']:
  group=section['group']; rows=groups[group]
  selected=[row for n,row in enumerate(rows) if n in section.get('rows',range(len(rows))) and n not in section.get('exclude',[])]
  assert selected, group
  from_price=starting_price(section,rows,selected)
  dl=''.join('<div><dt>'+e(row['title'])+'</dt><dd>'+e(row['amount'])+'</dd></div>' for row in selected)
  if len(service['priceSections']) == 1:
   blocks.append(f'<section class="service-static-prices" id="price-group-{e(group)}" aria-labelledby="static-{e(group)}"><h3 id="static-{e(group)}">{e(data["priceLabels"][group])}</h3><dl>{dl}</dl></section>')
   continue
  blocks.append(f'<details data-smooth-disclosure name="treatment-prices" id="price-group-{e(group)}"><summary><span>{e(data["priceLabels"][group])}</span><span class="treatment-price">{e(from_price)}</span><span class="treatment-price-chevron" aria-hidden="true"><img src="assets/price-caries-chevron.svg" width="22" height="13" alt=""></span></summary><div class="treatment-price-body"><dl>{dl}</dl><a class="text-link treatment-price-book" href="#appointment" data-book="{e(service["title"])}">Записаться на приём</a></div></details>')
 return '\n'.join(blocks)

def outputs():
 data=json.loads(read('data/services.json')); services=data['services']; by_id={s['id']:s for s in services}
 assert len(by_id)==len(services) and len({s['slug'] for s in services})==len(services)
 shared=json.loads(subprocess.check_output(['node',str(ROOT/'scripts/render-milk-service.mjs'),'--shared'],text=True))
 result={}; cards=[]
 for s in services:
  assert re.fullmatch(r'service-[a-z0-9-]+\.html',s['slug']) or s.get('preservedPage') or s.get('dedicatedPage')
  assert len({i['id'] for i in s['items']})==len(s['items'])
  assert all((ROOT/'dist/assets'/s[k]).is_file() for k in ['image','heroImage'])
  if s.get('dedicatedPage'):
   pass
  elif s.get('layout')=='milk':
   page=subprocess.check_output(['node',str(ROOT/'scripts/render-milk-service.mjs')],text=True)
   result['dist/'+s['slug']]=page
   result['dist/service-lechenie-molochnyh-zubov.html']=page.replace('</head>','<link rel="canonical" href="lechenie-molochnyh-zubov.html"></head>')
  elif s.get('preservedPage'):
   page=read('dist/'+s['slug'])
   result['dist/service-lechenie-molochnyh-zubov.html']=page.replace('</head>','<link rel="canonical" href="lechenie-molochnyh-zubov.html"></head>')
  else:
   faq='\n'.join(f'<details name="clinic-faq"><summary>{e(q)}<span class="faq-icon" aria-hidden="true"></span></summary><p>{e(a)}</p></details>' for q,a in data['faq'])
   result['dist/'+s['slug']]=render(read('templates/service.html'),dict(DOCTORS=shared['DOCTORS'],REVIEWS=shared['REVIEWS'],APPOINTMENT=shared['APPOINTMENT'],TITLE=e(s['title']),DESCRIPTION=e(s['description']),HERO=e(s['heroImage']),HERO_ALT=e(s['heroAlt']),ABOUT='\n'.join('<p>'+e(p)+'</p>' for p in [s['description']]+s['about']),ITEMS=render_prices(s,data,price_groups()),FAQ=faq))
  if 'dist/'+s['slug'] in result and s.get('layout')!='milk':
   result['dist/'+s['slug']]=subprocess.check_output(['node',str(ROOT/'scripts/service-home-decks.mjs'),'--apply'],input=result['dist/'+s['slug']],text=True)
  lis='\n'.join(f'<li><a href="{e(s["slug"])}#{e(i.get("anchor",i["id"]))}">{e(i["title"])}</a></li>' for i in s['items'])
  cards.append(f'''<article class="direction-card" id="{e(s['id'])}" aria-labelledby="{e(s['id'])}-title"><a class="direction-image-link" href="{e(s['slug'])}" aria-label="Подробнее: {e(s['title'])}"><img class="direction-photo" src="assets/{e(s['image'])}" width="110" height="110" alt="" loading="lazy"></a><div class="direction-copy"><h2 id="{e(s['id'])}-title"><a href="{e(s['slug'])}">{e(s['title'])}</a></h2><p>{e(s['description'])}</p><details class="direction-details"><summary>Что входит <img class="direction-chevron" src="assets/services-direction-chevron.svg" alt=""></summary><ul>{lis}</ul></details></div></article>''')
 result['dist/uslugi.html']=render(read('templates/services-catalog.html'),dict(CATALOG='\n'.join(cards)))
 for collection,name in [('home','index.html'),('children','detyam.html')]:
  links=[]; media=[]
  for n,entry in enumerate(data[collection]):
   s=by_id[entry['service']]; title=s['title']; url=s['slug']
   if entry.get('item'):
    item=next(i for i in s['items'] if i['id']==entry['item']);title=item.get('shortTitle',item['title']);url+='#'+item.get('anchor',item['id'])
   current=' is-current' if n==0 else '';key=e(entry['key']);img=e(entry['image'])
   links.append(f'<li><a class="service-option{current}" href="{e(url)}" id="service-{key}" data-service="{key}"><img class="service-card-photo" src="assets/{img}" alt="" loading="lazy"><span>{e(title)}</span><img class="service-arrow" src="assets/service-arrow.svg" alt=""></a></li>')
   media.append(f'<img class="cover{current}" data-service-image="{key}" src="assets/{img}" alt="" loading="lazy">')
  page=read('dist/'+name)
  page=re.sub(r'(<ul class="service-list"[^>]*>)[\s\S]*?</ul>',lambda m:m[1]+'\n'+'\n'.join(links)+'\n</ul>',page,count=1)
  page=re.sub(r'(<div class="service-media"[^>]*>)[\s\S]*?</div>',lambda m:m[1]+'\n'+'\n'.join(media)+'\n</div>',page,count=1)
  result['dist/'+name]=page
 return result

if __name__=='__main__':
 check='--check' in sys.argv; stale=[]
 for name,content in outputs().items():
  path=ROOT/name
  if check:
   if not path.exists() or path.read_text()!=content: stale.append(name)
  else: path.write_text(content)
 if stale: raise SystemExit('Regenerate services: '+', '.join(stale))
 print('Verified service pages and selections.' if check else 'Generated service pages and selections.')
