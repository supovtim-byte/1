import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const home=read('dist/index.html');
test('first version keeps its header popovers and receives only the requested intro',()=>{
 assert.match(home, /class="legacy-hero-video cover"/);
 assert.match(home, /id="home-care-title"/);
 assert.doesNotMatch(home, /id="about-title"|data-gallery-image/);
 assert.match(home, /src="site.js\?v=20261204-drawers-r2"/);
 assert.match(home, /assets\/header-phone-chevron.svg/);
 assert.match(home, /id="more-panel"/);
 const css=read('dist/legacy-home-intro.css');assert.doesNotMatch(css,/\.home-care-copy h2[^{}]*\{[^{}]*font-size/);
});
test('generated drawer adapter uses isolated styles and the real source data',()=>{
 const script=read('dist/legacy-next-ui.js');assert.match(script,/attachShadow/);
 assert.match(script,/label:'Врач'/);assert.match(script,/label:'Услуга'/);
 assert.match(script,/header-book/);assert.match(script,/select.disabled=!context/);
 assert.match(script,/Сизонец Александра Игоревна/);
 const css=read('dist/legacy-next-ui.css');assert.doesNotMatch(css,/\.site-header|\.more-menu|\.phone-popover|\.doctor-card/);
 assert.match(css,/\.phone-control[^{}]*\{[^{}]*inline-size: 100%/);
});

test('the archived homepage and its CSS/JS remain frozen before the transfer',()=>{
 const manifest=JSON.parse(read('dist/archive/metelitsa-1-before-transfer/manifest.json'));
 for(const [file,hash] of Object.entries(manifest.files)) assert.equal(createHash('sha256').update(fs.readFileSync(new URL('../dist/'+file,import.meta.url))).digest('hex'),hash,file);
 const archive=read('dist/index-before-transfer.html');assert.match(archive,/Лечим с заботой/);assert.doesNotMatch(archive,/legacy-hero-video|legacy-home-intro/);assert.match(archive,/archive\/metelitsa-1-before-transfer\/site.js/);
});

test('phone parsing accepts a complete number pasted after the automatic prefix',()=>{
 const script=read('dist/next-common.js');const start=script.indexOf('function parsePhone(raw)');const end=script.indexOf('for (const form of',start);
 // This suite exercises the first-version adapter; provide its browser context.
 const document={documentElement:{classList:{contains:()=>false}}};
 const parse=runInNewContext(script.slice(start,end)+';parsePhone',{document});
 for(const number of ['89991234567','+7 999 123 45 67','9991234567','+7 89991234567','+7 +79991234567'])assert.equal(parse(number),'9991234567',number);
});

test('active homepage starts loading video immediately and has no snow',()=>{
 assert.match(home, /<video[^>]*autoplay muted loop playsinline preload="auto"/);
 assert.doesNotMatch(home, /<video[^>]*poster=|src="snow\.js/);
 const script=read('dist/legacy-home-intro.js');
 assert.match(script,/video\.muted = true/);
 assert.match(script,/observe\(video\.parentElement\)/);
 assert.doesNotMatch(script,/observe\(video\)/);
});
