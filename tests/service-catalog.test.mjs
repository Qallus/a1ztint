import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';import ts from 'typescript';
import * as catalog from '../lib/services/catalog.mjs';
import {SERVICES} from '../lib/operations/defaults.mjs';
import {portalCatalog} from '../lib/portal/model.ts';
const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8');
const bookingCode=ts.transpileModule(read('lib/bookings/catalog.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replaceAll('@/lib/services/catalog.mjs',new URL('lib/services/catalog.mjs',root).href);
const bookings=await import('data:text/javascript;base64,'+Buffer.from(bookingCode).toString('base64'));

test('dashboard, portal and booking all use the one service catalog',()=>{
  assert.deepEqual(catalog.services.map(s=>catalog.servicePath(s)),['/services/automotive','/services/residential','/services/commercial']);
  assert.deepEqual(SERVICES,catalog.serviceNames);
  assert.deepEqual(portalCatalog.filter(i=>i.kind==='service').map(i=>i.name),catalog.serviceNames);
  assert.deepEqual(portalCatalog.filter(i=>i.kind==='product').map(i=>i.name),catalog.filmTiers.map(t=>t.name));
  for(const name of catalog.serviceChoices)assert.ok(bookings.appointmentBySlug(catalog.bookingSlugForChoice(name)),`${name} has a booking type`);
  assert.equal(catalog.bookingSlugForChoice('Wall wraps'),undefined);
  const slugs=bookings.appointments.map(a=>a.slug);assert.equal(new Set(slugs).size,slugs.length);
});

test('unknown specs and prices stay as placeholders',()=>{
  for(const tier of catalog.filmTiers)assert.match(tier.price,/^\[.*\]$/);
  assert.deepEqual(catalog.filmTiers.filter(t=>t.popular).map(t=>t.id),['nano-ceramic']);
});

test('public pages have no LFX wording and no links to Wall Studio or the wall-wrap test',()=>{
  const files=['app/page.tsx','app/layout.tsx','app/sitemap.ts',...['about','book','contact','inspiration','opt-in','opt-out','privacy','services','terms'].flatMap(dir=>readdirSync(new URL(`app/${dir}/`,root),{recursive:true}).filter(f=>f.endsWith('.tsx')).map(f=>`app/${dir}/${f.split(String.fromCharCode(92)).join('/')}`)),
    ...readdirSync(new URL('components/a1z/',root)).filter(f=>/\.tsx?$/.test(f)).map(f=>`components/a1z/${f}`),'lib/services/catalog.mjs','lib/contact/consent.ts','lib/business/profile.ts','lib/blog/launch.ts','lib/blog/launch-posts.json'];
  for(const file of files){
    const visible=read(file).replace(/layeredfx.css/g,'').replace(/@?\/?(components|lib)\/layeredfx\//g,'');
    assert.doesNotMatch(visible,/layered ?fx|LFX|scottsdale|\/studio|\/labs|wallpaper|roman clay|cabinet/i,file);
  }
  assert.deepEqual(JSON.parse(read('lib/blog/launch-posts.json')),[]);
});

test('legal pages and opt-in forms are marked as drafts',()=>{
  assert.match(read('components/a1z/legal-page.tsx'),/Draft for legal review/);
  for(const page of ['privacy','terms'])assert.match(read(`app/${page}/page.tsx`),/LegalPage/);
  for(const page of ['opt-in','opt-out'])assert.match(read(`app/${page}/page.tsx`),/<DraftNotice/);
});
