// Booking storage (lib/bookings/server.ts): the local demo file store, the live database error handling,
// the email switch and lead linking. Runs in a temporary folder and never contacts a real database or email service.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';import ts from 'typescript';
const dataUrl=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const transpile=(file,replacements={})=>{let out=ts.transpileModule(readFileSync(new URL(file,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;for(const [from,to] of Object.entries(replacements))out=out.replaceAll(from,to);return out;};
const engine=new URL('../lib/operations/engine.mjs',import.meta.url).href,security=new URL('../lib/operations/security.mjs',import.meta.url).href,services=new URL('../lib/services/catalog.mjs',import.meta.url).href;
const catalog=dataUrl(transpile('../lib/bookings/catalog.ts',{'@/lib/services/catalog.mjs':services}));
const hoursUrl=dataUrl(transpile('../lib/bookings/hours.ts'));
const profileUrl=dataUrl(transpile('../lib/business/profile.ts'));
const modelUrl=dataUrl(transpile('../lib/bookings/model.ts',{"'@/lib/operations/engine.mjs'":`'${engine}'`,"'@/lib/bookings/catalog'":`'${catalog}'`,"'@/lib/bookings/hours'":`'${hoursUrl}'`,"'@/lib/business/profile'":`'${profileUrl}'`,"'@/lib/services/catalog.mjs'":`'${services}'`}));
const templatesUrl=dataUrl(transpile('../lib/bookings/templates.ts'));
const photosUrl=dataUrl(transpile('../lib/bookings/photos.ts',{"'@/lib/operations/engine.mjs'":`'${engine}'`}));
const linkUrl=dataUrl(transpile('../lib/bookings/link.ts',{"'@/lib/operations/engine.mjs'":`'${engine}'`}));
const ops=dataUrl(`import {OperationError} from '${engine}';
export const fixture={mode:'demo',configured:false,state:null,writes:0,conflicts:0};
export const mode=()=>fixture.mode;export const configured=()=>fixture.configured;
export async function readState(){return structuredClone(fixture.state);}
export async function writeState(state,expected){if(fixture.conflicts>0){fixture.conflicts--;fixture.state={...fixture.state,revision:fixture.state.revision+1};}if(expected!==fixture.state.revision)throw new OperationError('Another team member saved a change.',409);fixture.state=structuredClone(state);fixture.writes++;}`);
const server=await import(dataUrl(transpile('../lib/bookings/server.ts',{"import 'server-only';":'',"'@/lib/operations/server'":`'${ops}'`,"'@/lib/operations/engine.mjs'":`'${engine}'`,"'@/lib/operations/security.mjs'":`'${security}'`,"'@/lib/blog/server'":`'${dataUrl('export async function readBlog(){throw new Error("no store");}')}'`,"'./model'":`'${modelUrl}'`,"'./templates'":`'${templatesUrl}'`,"'./link'":`'${linkUrl}'`,"'./photos'":`'${photosUrl}'`})));
const model=await import(modelUrl),hours=await import(hoursUrl),{fixture}=await import(ops),{emptyState}=await import(engine);

const today=hours.arizonaToday();
const weekday=n=>{let d=today,count=0;while(count<n){d=hours.addDays(d,1);if(!hours.isWeekend(d))count++;}return d;};
const booking=(over={})=>model.newPublicBooking({id:crypto.randomUUID(),serviceId:'automotive',propertyType:'Car',locationId:'mesa',vehicleYear:'2020',vehicleMake:'Honda',vehicleModel:'Civic',date:weekday(2),time:'10:00',firstName:'Test',lastName:'Person',email:'test@example.test',phone:'4805550100',...over});

// Every network call is recorded and refused: these tests must never reach a real service.
const calls=[];const realFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{calls.push({url:String(url),init});return new Response('{}',{status:500});};
const folder=mkdtempSync(path.join(tmpdir(),'a1z-bookings-'));const home=process.cwd();process.chdir(folder);
test.after(()=>{process.chdir(home);rmSync(folder,{recursive:true,force:true});globalThis.fetch=realFetch;});

test('local store: duplicate ids and taken slots are refused; other shops and freed slots are open',async()=>{
 fixture.mode='demo';
 const first=await server.createBooking(booking());
 await assert.rejects(server.createBooking(first),{message:server.DUPLICATE_MESSAGE,status:409});
 await assert.rejects(server.createBooking(booking({email:'other@example.test'})),{message:model.SLOT_TAKEN_MESSAGE,status:409});
 const other=await server.createBooking(booking({locationId:'queen-creek'}));assert.equal(other.location_id,'queen-creek');
 const canceled=await server.saveBooking(model.customerChange(first,{action:'cancel',revision:0}),0);assert.equal(canceled.status,'canceled');
 const again=await server.createBooking(booking({email:'third@example.test'}));assert.equal(again.status,'pending','a canceled booking frees its slot');
 // Moving a booking onto a taken time is refused.
 const later=await server.createBooking(booking({time:'11:00'}));
 await assert.rejects(server.saveBooking(model.customerChange(later,{action:'reschedule',revision:0,date:weekday(2),time:'10:00'}),0),{message:model.SLOT_TAKEN_MESSAGE});
});

test('local store: five people sending the same slot at once produce exactly one booking',async()=>{
 fixture.mode='demo';
 const results=await Promise.allSettled(Array.from({length:5},(_,i)=>server.createBooking(booking({date:weekday(3),time:'13:00',email:`p${i}@example.test`}))));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 for(const r of results.filter(r=>r.status==='rejected'))assert.equal(r.reason.message,model.SLOT_TAKEN_MESSAGE);
});

test('local store keeps photos in their own file and lists them without the image data',async()=>{
 fixture.mode='demo';
 const id=crypto.randomUUID(),data=Buffer.from([0xff,0xd8,0xff,0xe0]).toString('base64');
 await server.saveBookingPhotos(id,[{id:'p1',name:'car.jpg',type:'image/jpeg',size:4,data}]);
 assert.deepEqual(await server.listBookingPhotos(id),[{id:'p1',name:'car.jpg',type:'image/jpeg',size:4}]);
 assert.equal((await server.getBookingPhoto(id,'p1')).data,data);
 assert.equal(await server.getBookingPhoto(id,'p2'),null);
 assert.deepEqual(await server.listBookingPhotos(crypto.randomUUID()),[]);
 await assert.rejects(server.saveBookingPhotos(id,[{id:'p3',name:'x',type:'image/jpeg',size:4,data}]),'photos are written once per booking');
});

test('taken times show start and end only, for one shop, and skip canceled bookings',async()=>{
 fixture.mode='demo';
 const busy=await server.busyRanges('mesa',new Date(Date.now()-86400000).toISOString(),new Date(Date.now()+100*86400000).toISOString());
 assert.ok(busy.length>=3);for(const range of busy)assert.deepEqual(Object.keys(range).sort(),['end','start']);
 const all=await server.listBookings();
 assert.equal(busy.length,all.filter(b=>b.location_id==='mesa'&&b.status!=='canceled').length);
});

test('no booking email is sent: demo mode, the email switch, and Draft templates all block it',async()=>{
 const b=booking({date:weekday(4)});
 fixture.mode='demo';assert.deepEqual(await server.notifyBooking(b,'booked'),{customer:'skipped'});
 const log=(await server.listNotifications()).at(0);assert.equal(log.status,'skipped');assert.match(log.error_message,/Local demo/);
 fixture.mode='supabase';
 for(const flag of [undefined,'on']){
  if(flag)process.env.A1Z_BOOKING_EMAILS=flag;else delete process.env.A1Z_BOOKING_EMAILS;
  process.env.LFX_RESEND_API_KEY='test-key';process.env.LFX_EMAIL_FROM='test@example.test';process.env.LFX_BOOKING_ALERT_EMAIL='team@example.test';
  assert.deepEqual(await server.notifyBooking(b,'booked'),{customer:'skipped'},`switch ${flag}`);
 }
 for(const key of ['A1Z_BOOKING_EMAILS','LFX_RESEND_API_KEY','LFX_EMAIL_FROM','LFX_BOOKING_ALERT_EMAIL'])delete process.env[key];
 assert.equal(calls.filter(c=>c.url.includes('resend')).length,0);
 fixture.mode='demo';
});

test('live database errors: overlap becomes "just taken", same id becomes "already received"',async()=>{
 fixture.mode='supabase';fixture.configured=true;
 Object.assign(process.env,{LFX_SUPABASE_URL:'https://db.example.test',LFX_SUPABASE_SERVICE_ROLE_KEY:'test',LFX_OPERATIONS_ORG_ID:crypto.randomUUID()});
 const answers=[{status:409,body:{code:'23P01'}},{status:409,body:{code:'23505'}},{status:400,body:{code:'23514'}}];
 globalThis.fetch=async(url,init)=>{calls.push({url:String(url),init});const a=answers.shift();return new Response(JSON.stringify(a.body),{status:a.status});};
 await assert.rejects(server.createBooking(booking()),{message:model.SLOT_TAKEN_MESSAGE,status:409});
 await assert.rejects(server.createBooking(booking()),{message:server.DUPLICATE_MESSAGE,status:409});
 await assert.rejects(server.createBooking(booking()),{status:503});
 const sent=JSON.parse(calls.at(-1).init.body);
 for(const key of ['location_id','service_id','property_type','film_tier','vehicle_year','vehicle_make','vehicle_model','org_id'])assert.ok(key in sent,key);
 assert.match(calls.at(-1).url,/^https:\/\/db\.example\.test\/rest\/v1\/lfx_bookings\?select=.*location_id/);
 // The availability query asks for times only, for one shop, skipping closed statuses.
 globalThis.fetch=async(url)=>{calls.push({url:String(url)});return Response.json([{start_time:'2030-01-07T17:00:00+00:00',end_time:'2030-01-07T18:00:00+00:00'}]);};
 const busy=await server.busyRanges('queen-creek','2030-01-01T00:00:00.000Z','2030-02-01T00:00:00.000Z');
 assert.deepEqual(busy,[{start:'2030-01-07T17:00:00.000Z',end:'2030-01-07T18:00:00.000Z'}]);
 const query=new URL(calls.at(-1).url).searchParams;
 assert.equal(query.get('select'),'start_time,end_time');assert.equal(query.get('location_id'),'eq.queen-creek');assert.equal(query.get('status'),'not.in.(canceled,completed,no_show)');assert.ok(query.get('org_id').startsWith('eq.'));
 for(const key of ['LFX_SUPABASE_URL','LFX_SUPABASE_SERVICE_ROLE_KEY','LFX_OPERATIONS_ORG_ID'])delete process.env[key];
 globalThis.fetch=async(url,init)=>{calls.push({url:String(url),init});return new Response('{}',{status:500});};
 fixture.mode='demo';fixture.configured=false;
});

test('live mode links each request to one contact and lead, retries a busy save, and never duplicates',async()=>{
 const callsBefore=calls.length;
 fixture.mode='supabase';fixture.configured=true;
 fixture.state={...emptyState(),people:[{id:'admin1',name:'Owner',email:'owner@example.test',role:'admin'}]};
 const first=booking({email:'repeat@example.test',phone:'4805550111'});
 fixture.conflicts=1; // a team member saves at the same moment: the link retries and still succeeds
 assert.equal(await server.linkBookingToLead(first),'linked');
 assert.equal(await server.linkBookingToLead(first),'skipped','already linked');
 // A second request from the same customer joins the same contact and lead.
 assert.equal(await server.linkBookingToLead(booking({email:'repeat@example.test',phone:'4805550111',time:'14:00'})),'linked');
 assert.equal(fixture.state.contacts.length,1);assert.equal(fixture.state.leads.length,1);assert.equal(fixture.state.leads[0].bookings.length,2);
 assert.equal(fixture.state.leads[0].owner,'admin1');assert.equal(fixture.writes,2);
 // No team member to own the lead: nothing is written, and the booking itself is unaffected.
 fixture.state={...emptyState(),people:[]};assert.equal(await server.linkBookingToLead(booking()),'skipped');
 fixture.mode='demo';fixture.configured=false;
 assert.equal(await server.linkBookingToLead(booking()),'skipped','demo mode links in the dashboard instead');
 assert.equal(calls.length,callsBefore,'linking makes no network calls of its own here');
});
