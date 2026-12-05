import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {loadDoctors} from './generate-doctors.mjs';
import {nextComponents} from './next-components.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const check=process.argv.includes('--check');
function write(file,text){ if(check)assert.equal(read(file),text,`Regenerate ${file}: npm run build`);else fs.writeFileSync(path.join(root,file),text); }
const between=(text,start,end)=>{const a=text.indexOf(start),b=text.indexOf(end,a);assert(a>=0&&b>a,`Missing UI source boundary: ${start}`);return text.slice(a,b);};
// Parse rule boundaries rather than copying unrelated page/header/card styles.
function rules(css,accept){let result='',cursor=0;while(cursor<css.length){const open=css.indexOf('{',cursor);if(open<0)break;let end=open+1,depth=1;while(depth&&end<css.length){if(css[end]==='{')depth++;if(css[end]==='}')depth--;end++;}const selector=css.slice(cursor,open).trim(),body=css.slice(open+1,end-1);cursor=end;if(/^@(?:scope|media)/.test(selector)){const child=rules(body,accept);if(child)result+=`${selector} {\n${child}}\n`;}else if(accept(selector))result+=`${selector} {${body}}\n`;}return result;}
const common=read('dist/next-common.css').replace(/\/\*[\s\S]*?\*\//g,'');
const uiClasses=/\.(?:drawer|menu-tool|accessibility-dialog|booking|field|phone-(?:field|mask|control)|required-mark|consent|appointment-selection|dialog|mobile-(?:menu|accessibility|search)|site-search|sr-only|text-link|button)(?:[\s.:>#\[-]|$)/;
let css=rules(common,s=>s.startsWith('html.metelitsa-next')&&!s.includes(':has') ||s.startsWith('@font-face')||s.startsWith('@keyframes next-drawer')||(!s.startsWith('@')&&!/site-header|navigation|carousel|doctor-card|appointment-photo|section-heading|header-actions|compact-menu/.test(s)&&(uiClasses.test(s)||/^(?:\*|body,|img\b|a\b|button(?:[, ]|$)|h[123]\b|address\b|\[hidden\]|\[id\]|:is\(a,)/.test(s))));
css=css.replaceAll('html.metelitsa-next.high-contrast',':host(.high-contrast)').replaceAll('html.metelitsa-next.mobile-large-text',':host(.mobile-large-text)').replaceAll('html.metelitsa-next.accessibility-mode',':host(.accessibility-mode)').replaceAll('html.metelitsa-next',':host');
css=css.replace(/(-?(?:\d*\.)?\d+)rem\b/g,(_,n)=>`calc(${Number(n)*16} * var(--next-unit))`);
css=`/* Generated from next-common.css. Edit the source components and run npm run build. */\n:host { --next-unit:calc(100vw / 1920); }\n${css}\n.metelitsa-next { font-size:var(--body); line-height:1.5; }\n@media(max-width:600px) { :host { --next-unit:1px; } }\n@scope (.metelitsa-next) {\n.context-field .field-caption { opacity:1; }\n.context-field select { appearance:none; inline-size:100%; min-inline-size:0; padding:calc(32 * var(--next-unit)) calc(42 * var(--next-unit)) calc(12 * var(--next-unit)) calc(30 * var(--next-unit)); border:0; border-radius:inherit; background:transparent url('assets/Большая стрелка раскрытия.svg') right calc(20 * var(--next-unit)) center / calc(12 * var(--next-unit)) auto no-repeat; font:inherit; color:inherit; }\n@media(max-width:600px) { .context-field select { padding:25px 35px 11px 20px; } }\n}\n`;
write('dist/legacy-next-ui.css',css);
const source=read('dist/next-common.js').replace(/\r\n/g,'\n');
const lifecycle=between(source,'const drawerStates =','const mobileMenu =');
const forms=between(source,'function parsePhone(raw)','function enableReviewDialog()');
let search=between(source,"const mobileMenuButton =","\n\n}");
const media=json('data/metelitsa-2-media.json');
// Keep the first version's two supported accessibility controls in its adapter.
const legacyDialogs=nextComponents(media, {legacy:true}).DIALOGS.replace(/<div class="accessibility-dialog-controls">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/dialog>/, '<div class="accessibility-dialog-controls"><button type="button" data-large-text aria-pressed="false">Крупный текст</button><button type="button" data-accessibility aria-pressed="false">Высокий контраст</button></div></div></div></dialog>');
const config={html:legacyDialogs,doctors:loadDoctors().filter(d=>d.publication.bookable).map(d=>({id:d.id,name:d.name,aliases:d.aliases})),services:json('data/services.json').services.map(s=>({id:s.id,name:s.title,url:s.slug}))};
const scoped=text=>text.replaceAll('document.querySelector(', 'ui.querySelector(').replaceAll('document.querySelectorAll(', 'ui.querySelectorAll(');
const finalCode=read('scripts/legacy-ui/runtime.js').replace('/* CONFIG */',JSON.stringify(config)).replace('/* DRAWER SOURCE */',scoped(lifecycle)).replace('/* FORM SOURCE */',scoped(forms)).replace('/* SEARCH SOURCE */',scoped(search));
write('dist/legacy-next-ui.js',`// Generated adapter. Shared behavior comes from next-common.js; adapter source: scripts/legacy-ui/runtime.js.\n${finalCode}`);
// Only the hero medium changes. Preserve the first version's complete header and hero layout.
let home=read('dist/index.html');
const image=home.match(/<img class="hero-photo cover"[^>]*>/)?.[0];assert(image,'Missing first-version hero photo');
const videoMarkup=`<video class="legacy-hero-video cover" autoplay muted loop playsinline preload="auto" fetchpriority="high" aria-label="Интерьер клиники Метелица"><source src="${media.hero.video}" type="video/mp4"></video>`;
if(home.includes('class="legacy-hero-video'))home=home.replace(/<video class="legacy-hero-video[\s\S]*?<\/video>/,videoMarkup);
else home=home.replace(image,`${image}\n        ${videoMarkup}`);
// Snow is paused on the active homepage; the frozen archive keeps its old assets.
home=home.replace(/\s*<script src="snow\.js[^>]*><\/script>/,'');
const care=read('templates/home-figma.html').match(/<section class="section home-care"[\s\S]*?<\/section>/)?.[0];assert(care,'Missing shared care section');
home=home.replace(/<section\b[^>]*id="about"[^>]*>[\s\S]*?<\/section>/,care.replace('{{AWARD}}',media.care.award));
if(!home.includes('href="legacy-home-intro.css'))home=home.replace('</head>','  <link rel="stylesheet" href="legacy-home-intro.css?v=20261204">\n  <script src="legacy-home-intro.js?v=20261204" defer></script>\n</head>');
home=home.replace(/(legacy-home-intro\.(?:css|js)\?v=)[^"\s]+/g,'$120261204-corners');
write('dist/index.html',home);
const pageCss=read('dist/next-home.css').replace(/\/\*[\s\S]*?\*\//g,'');
let careCss=rules(pageCss,s=>s.includes('.home-care')||s.includes('.care-'));
careCss=careCss.replaceAll('@scope (.home-figma-page)','@scope (body.home-page:not(.home-new-page))').replace(/(-?(?:\d*\.)?\d+)rem\b/g,(_,n)=>`calc(${Number(n)*16} * var(--care-unit))`);
const intro=`/* Generated from next-home.css. The heading intentionally inherits Metelitsa 1 typography. */\nbody.home-page:not(.home-new-page) .home-care { --care-unit:calc(100vw / 1920); --content-edge:calc(70 * var(--care-unit)); }\n${careCss}\nbody.home-page:not(.home-new-page) .home-care-card { margin:0; border-radius:var(--radius); }\n@media(max-width:600px) { body.home-page:not(.home-new-page) .home-care { --care-unit:1px; --content-edge:25px; } }\nbody.home-page:not(.home-new-page) .legacy-hero-video { z-index:-1; opacity:1; background:var(--panel); } body.home-page:not(.home-new-page) .legacy-hero-video.is-failed { opacity:0; }\n`;
const contactFix=`/* The mobile arrival panel continues behind the complete map. */
@media(max-width:600px) {
body.home-page:not(.home-new-page) #contacts { isolation:isolate; }
body.home-page:not(.home-new-page) #contacts::before { content:''; grid-column:1; grid-row:2 / 4; border-radius:var(--radius); background:var(--arrival-panel); z-index:0; }
body.home-page:not(.home-new-page) #contacts .map { grid-column:1; }
body.home-page:not(.home-new-page) #contacts address { position:relative; z-index:1; grid-column:1; margin-block-start:0; padding-block-start:20px; background:transparent; }
body.home-page:not(.home-new-page) .home-care .care-entrance { display:block; order:4; }
}
`;
write('dist/legacy-home-intro.css',intro+contactFix);
const homeScript=between(read('dist/next-home.js'),'const reduced =', '// Change exactly one eligible stack');
const videoScript=between(read('dist/next-home.js'),'// Start the hero video immediately', '// The mobile frame').replace("'.hero-video'","'.legacy-hero-video'");
write('dist/legacy-home-intro.js',`// Generated from the second version's bounded photo strip and video controller.\n{\n${homeScript}\n${videoScript}\n}\n`);
console.log(`${check?'Verified':'Generated'} isolated first-version drawers and home intro.`);
