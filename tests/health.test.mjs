// /api/health: reports app and database status, with no details, and a liveness-only form for Docker.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import ts from 'typescript';
const url=s=>`data:text/javascript;base64,${Buffer.from(s).toString('base64')}`;
const stub=url(`export const fixture={database:'ok',calls:0};export async function databaseHealth(){fixture.calls++;return fixture.database;}`);
const {fixture}=await import(stub);
const load=async()=>{let code=ts.transpileModule(readFileSync(new URL('../app/api/health/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 code=code.replaceAll('@/lib/operations/server',stub)+`\n//${Math.random()}`;return import(url(code));};
const get=(api,q='')=>api.GET(new Request('https://site.test/api/health'+q));

test('healthy app and database: 200 with no details',async()=>{
 fixture.database='ok';const api=await load();const res=await get(api);
 assert.equal(res.status,200);assert.deepEqual(await res.json(),{status:'ok',app:'ok',database:'ok'});
 assert.equal(res.headers.get('cache-control'),'no-store');
});

test('database down or not set up: 503, still with no details',async()=>{
 for(const database of ['unavailable','not_configured']){fixture.database=database;const api=await load();const res=await get(api);
  assert.equal(res.status,503);const body=await res.json();assert.deepEqual(body,{status:'unavailable',app:'ok',database});
  assert.doesNotMatch(JSON.stringify(body),/supabase|http|key|error/i);}
});

test('liveness check never touches the database',async()=>{
 fixture.database='unavailable';fixture.calls=0;const api=await load();const res=await get(api,'?live=1');
 assert.equal(res.status,200);assert.deepEqual(await res.json(),{status:'ok',app:'ok'});assert.equal(fixture.calls,0);
});

test('repeated checks reuse the last answer for a short time',async()=>{
 fixture.database='ok';fixture.calls=0;const api=await load();for(let i=0;i<5;i++)await get(api);assert.equal(fixture.calls,1);
});

test('Docker uses the liveness check; the build requires the site address',()=>{
 const docker=readFileSync(new URL('../Dockerfile',import.meta.url),'utf8');
 assert.match(docker,/api\/health\?live=1/);assert.match(docker,/ARG NEXT_PUBLIC_SITE_URL/);assert.match(docker,/test -n "\$NEXT_PUBLIC_SITE_URL"/);
 assert.match(docker,/ARG ALLOW_INDEXING=false/);
});
