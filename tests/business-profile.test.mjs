import test from 'node:test';import assert from 'node:assert/strict';import ts from 'typescript';import {readFileSync} from 'node:fs';
const moduleUrl=source=>`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const transpile=(path,options={})=>ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,...options}}).outputText;
const profileUrl=moduleUrl(transpile('../lib/business/profile.ts'));
const {business,businessAddressLine}=await import(profileUrl);
const jsxStub=moduleUrl(`export const jsx=(type,props)=>({type,props});export const jsxs=(type,props)=>({type,props});`);
let jsonLdCode=transpile('../components/layeredfx/business-json-ld.tsx',{jsx:ts.JsxEmit.ReactJSX});
jsonLdCode=jsonLdCode.replaceAll('@/lib/business/profile',profileUrl).replaceAll('react/jsx-runtime',jsxStub);
const {businessJsonLd,BusinessJsonLd}=await import(moduleUrl(jsonLdCode));

test('business profile holds A1Z contact details and both locations',()=>{
  assert.equal(business.name,'A1Z Tint');
  assert.equal(business.phone.href,'tel:4803434281');assert.equal(business.sms.href,'sms:4803434281');
  assert.equal(businessAddressLine,'916 E Baseline Rd, Suite 117, Mesa, AZ 85204');
  assert.deepEqual(business.locations.map(l=>[l.id,l.status]),[['mesa','open'],['queen-creek','opening-soon']]);
  assert.ok(business.description.length<=750,'Google allows at most 750 characters');
  assert.doesNotMatch(business.description,/https?:|best|#1|award/i);
});

test('structured data lists the open shop only and leaves out unknown values',()=>{
  const data=businessJsonLd('https://example.test');
  assert.equal(data.telephone,business.phone.e164);
  assert.deepEqual(data.location.map(l=>l.address.postalCode),['85204']);
  const json=JSON.stringify(data);
  assert.equal(/\[[A-Z ]+\]/.test(json),false,'placeholders must not be published');
  assert.deepEqual(data.location.map(l=>l.openingHours),['Mo-Fr 09:00-16:00']);
  assert.doesNotMatch(json,/LayeredFX|Scottsdale|layeredfx/i);
  const script=BusinessJsonLd();
  assert.equal(script.props.type,'application/ld+json');
  assert.equal(script.props.dangerouslySetInnerHTML.__html.includes('<'),false);
});

test('no server file falls back to the LFX domain',()=>{
  for(const file of ['../lib/operations/server.ts','../lib/mcp/http.ts','../lib/mcp/consent.ts','../lib/bookings/server.ts','../lib/business-cards/server.ts','../app/layout.tsx','../app/robots.ts','../app/sitemap.ts','../Dockerfile'])assert.doesNotMatch(readFileSync(new URL(file,import.meta.url),'utf8'),/layeredfx\.com/,file);
});

test('public pages only show phone numbers from the business profile',()=>{
  const allowed=new Set([business.phone.display,business.sms.display,business.phone.e164,business.sms.e164]);
  for(const file of ['../components/layeredfx/footer.tsx','../app/contact/page.tsx','../app/book/page.tsx','../app/about/page.tsx','../components/a1z/data.ts','../components/layeredfx/support-fab.tsx','../app/privacy/page.tsx','../app/terms/page.tsx','../app/opt-in/page.tsx','../app/opt-out/page.tsx']){
    const source=readFileSync(new URL(file,import.meta.url),'utf8');
    for(const match of source.match(/\(?\d{3}\)?[ -]\d{3}-\d{4}|\+1\d{10}/g)||[])assert.ok(allowed.has(match),`${file} shows ${match}, which is not in lib/business/profile.ts`);
  }
});
