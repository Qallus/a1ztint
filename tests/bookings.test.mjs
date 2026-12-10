import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import ts from 'typescript';
const dataUrl=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const transpile=(path,replacements={})=>{let out=ts.transpileModule(readFileSync(new URL(path,import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;for(const [from,to] of Object.entries(replacements))out=out.replaceAll(from,to);return out;};
const engine=new URL('../lib/operations/engine.mjs',import.meta.url).href,security=new URL('../lib/operations/security.mjs',import.meta.url).href,services=new URL('../lib/services/catalog.mjs',import.meta.url).href;
const catalog=dataUrl(transpile('../lib/bookings/catalog.ts',{'@/lib/services/catalog.mjs':services}));
const hoursUrl=dataUrl(transpile('../lib/bookings/hours.ts'));
const profileUrl=dataUrl(transpile('../lib/business/profile.ts'));
const modelUrl=dataUrl(transpile('../lib/bookings/model.ts',{"'@/lib/operations/engine.mjs'":`'${engine}'`,"'@/lib/bookings/catalog'":`'${catalog}'`,"'@/lib/bookings/hours'":`'${hoursUrl}'`,"'@/lib/business/profile'":`'${profileUrl}'`,"'@/lib/services/catalog.mjs'":`'${services}'`}));
const templatesUrl=dataUrl(transpile('../lib/bookings/templates.ts'));
const photosUrl=dataUrl(transpile('../lib/bookings/photos.ts',{"'@/lib/operations/engine.mjs'":`'${engine}'`}));
const photosLib=await import(photosUrl);
// Smallest valid files of each kind, as base64.
const jpeg=Buffer.from([0xff,0xd8,0xff,0xe0,0,16,74,70,73,70,0,1]).toString('base64');
const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,13]).toString('base64');
const model=await import(modelUrl),hours=await import(hoursUrl),{bookingTemplates}=await import(templatesUrl);
export {modelUrl,hoursUrl,templatesUrl};

// Arizona dates: the nth weekday from today, the next Saturday, and today.
const today=hours.arizonaToday();
const weekday=n=>{let d=today,count=0;while(count<n){d=hours.addDays(d,1);if(!hours.isWeekend(d))count++;}return d;};
const saturday=()=>{let d=hours.addDays(today,1);while(new Date(`${d}T12:00:00Z`).getUTCDay()!==6)d=hours.addDays(d,1);return d;};
const input=(over={})=>({id:crypto.randomUUID(),serviceId:'automotive',propertyType:'Truck',locationId:'mesa',vehicleYear:'2021',vehicleMake:'Ford',vehicleModel:'F-150',filmTier:'nano-ceramic',date:weekday(3),time:'10:00',firstName:' Ana ',lastName:'Ruiz',email:'Ana@Example.com',phone:'(480) 555-0100',message:'Front windows',...over});
const statusOf=fn=>{try{fn();}catch(e){return e.status;}return 200;};

test('one set of hours: weekdays, hourly 9 AM to 3 PM start times, Arizona time',()=>{
 assert.deepEqual(hours.SLOT_HOURS,[9,10,11,12,13,14,15]);
 assert.equal(hours.CLOSING_HOUR,16);
 assert.equal(hours.TIMEZONE,'America/Phoenix');
 assert.equal(hours.slotProblem(saturday(),'10:00'),hours.WEEKEND_MESSAGE);
 assert.equal(hours.slotProblem(weekday(1),'09:30'),'Choose one of the available times.');
 assert.equal(hours.slotProblem(weekday(1),'17:00'),'Choose one of the available times.');
 assert.equal(hours.slotProblem(weekday(1),'16:00'),'Choose one of the available times.');
 assert.equal(hours.slotProblem(weekday(1),'08:00'),'Choose one of the available times.');
 assert.equal(hours.slotProblem(weekday(1),'15:00'),null);
 assert.equal(hours.slotProblem(hours.addDays(today,-1),'10:00'),'Choose a date in the future.');
 assert.match(hours.slotProblem(hours.addDays(today,hours.MAX_DAYS_AHEAD+7),'10:00'),/up to 90 days/);
 // A time earlier today has passed.
 assert.equal(hours.slotProblem(today,'09:00',Date.parse(`${today}T10:00:00-07:00`)),hours.isWeekend(today)?hours.WEEKEND_MESSAGE:'That time has already passed. Choose a later time.');
 assert.equal(hours.slotTaken(weekday(1),'10:00',60,[{start:new Date(`${weekday(1)}T10:30:00-07:00`).toISOString(),end:new Date(`${weekday(1)}T11:30:00-07:00`).toISOString()}]),true);
 assert.equal(hours.slotTaken(weekday(1),'09:00',60,[{start:new Date(`${weekday(1)}T10:00:00-07:00`).toISOString(),end:new Date(`${weekday(1)}T11:00:00-07:00`).toISOString()}]),false);
});

test('website request stores location, service, film tier and vehicle as their own fields',()=>{
 const body=input(),b=model.newPublicBooking(body);
 assert.equal(b.customer_email,'ana@example.com');assert.equal(b.customer_first_name,'Ana');
 assert.equal(b.start_time,new Date(`${body.date}T10:00:00-07:00`).toISOString());
 assert.equal(Date.parse(b.end_time)-Date.parse(b.start_time),60*60000);
 assert.equal(b.status,'pending');assert.equal(b.revision,0);assert.equal(b.source,'public_booking');
 assert.deepEqual([b.location_id,b.service_id,b.property_type,b.film_tier,b.vehicle_year,b.vehicle_make,b.vehicle_model],['mesa','automotive','Truck','nano-ceramic',2021,'Ford','F-150']);
 assert.equal(b.appointment_type,'automotive-tint');assert.equal(b.company_name,'');assert.equal(b.customer_notes,'Front windows');
 // Queen Creek is opening soon but can already be requested.
 assert.equal(model.newPublicBooking(input({locationId:'queen-creek'})).location_id,'queen-creek');
 // Film tier is optional ("help me choose").
 assert.equal(model.newPublicBooking(input({filmTier:''})).film_tier,null);
 // Homes and businesses have no vehicle or film tier.
 const home=model.newPublicBooking(input({serviceId:'residential',propertyType:'Home',filmTier:'',vehicleMake:'Ford'}));
 assert.deepEqual([home.service_id,home.appointment_type,home.vehicle_year,home.vehicle_make,home.film_tier],['residential','residential-window-film',null,'',null]);
 // "Not sure yet" for a car keeps optional vehicle details.
 const unsure=model.newPublicBooking(input({serviceId:'not-sure',propertyType:'Car',filmTier:'',vehicleYear:'',vehicleModel:''}));
 assert.deepEqual([unsure.appointment_type,unsure.vehicle_make,unsure.vehicle_year],['tint-consultation','Ford',null]);
});

test('website request rejects weekends, past and off-hours times, unknown choices and bad details',()=>{
 for(const over of [{date:saturday()},{date:hours.addDays(today,-1)},{date:hours.addDays(today,120)},{date:'2026-02-30'},{time:'09:30'},{time:'07:00'},{time:'17:00'},{time:'16:30'},
  {locationId:'tempe'},{locationId:''},{serviceId:'wall-wraps'},{propertyType:'Home'},{vehicleMake:''},{vehicleModel:''},{vehicleYear:''},{vehicleYear:'1800'},{vehicleYear:'20x1'},
  {filmTier:'diamond'},{serviceId:'residential',propertyType:'Home',filmTier:'hybrid'},{firstName:''},{email:'not-an-email'},{phone:''},{phone:'555-0100'},{id:'123'},{message:'x'.repeat(1001)}])
  assert.equal(statusOf(()=>model.newPublicBooking(input(over))),400,JSON.stringify(over));
});

test('website request accepts a missing last name',()=>{
 const booking=model.newPublicBooking(input({lastName:''}));
 assert.equal(booking.status,'pending');
});

test('a shop cannot hold two active bookings at overlapping times',()=>{
 const a=model.newPublicBooking(input()),same=model.newPublicBooking(input()),other=model.newPublicBooking(input({locationId:'queen-creek'}));
 assert.equal(model.findConflict([a],same),a);
 assert.equal(model.findConflict([a],other),undefined,'same time at the other shop is fine');
 assert.equal(model.findConflict([{...a,status:'canceled'}],same),undefined,'a canceled booking frees its slot');
 assert.equal(model.findConflict([a],{...same,status:'canceled'}),undefined);
 assert.equal(model.findConflict([a],a),undefined,'a booking does not conflict with itself');
 const next=model.newPublicBooking(input({time:'11:00'}));assert.equal(model.findConflict([a],next),undefined,'back-to-back hours are fine');
});

test('customers cancel or move to another weekday time, with revision and timing checks',()=>{
 const b=model.newPublicBooking(input());
 assert.equal(statusOf(()=>model.customerChange(b,{action:'cancel',revision:3})),409);
 const canceled=model.customerChange(b,{action:'cancel',revision:0});assert.equal(canceled.status,'canceled');assert.equal(canceled.revision,1);
 assert.equal(statusOf(()=>model.customerChange(canceled,{action:'cancel',revision:1})),409);
 const moved=model.customerChange(b,{action:'reschedule',revision:0,date:weekday(5),time:'13:00'});
 assert.equal(moved.status,'rescheduled');assert.equal(moved.location_id,'mesa');assert.equal(moved.service_id,'automotive');
 assert.equal(Date.parse(moved.end_time)-Date.parse(moved.start_time),60*60000);assert.equal(moved.history.at(-1).action,'rescheduled');
 for(const over of [{date:saturday(),time:'10:00'},{date:weekday(5),time:'13:30'},{date:hours.addDays(today,-1),time:'10:00'},{date:b.start_time&&input().date,time:'10:00'}])
  assert.equal(statusOf(()=>model.customerChange(b,{action:'reschedule',revision:0,...over})),400,JSON.stringify(over));
 assert.equal(statusOf(()=>model.customerChange({...b,start_time:new Date(Date.now()-3600000).toISOString()},{action:'cancel',revision:0})),409);
 assert.equal(statusOf(()=>model.customerChange(b,{action:'delete',revision:0})),400);
});

test('staff updates validate status and assignment and record history',()=>{const b=model.newPublicBooking(input()),members=[{id:'m1',role:'staff'},{id:'v1',role:'viewer'}];assert.equal(statusOf(()=>model.staffUpdate(b,{revision:0,status:'bogus'},members,'Jo')),400);assert.equal(statusOf(()=>model.staffUpdate(b,{revision:0,status:'confirmed',assigned_staff_id:'v1'},members,'Jo')),400);assert.equal(statusOf(()=>model.staffUpdate(b,{revision:0,status:'confirmed',related_order_id:'x'},members,'Jo')),400);assert.equal(statusOf(()=>model.staffUpdate(b,{revision:2,status:'confirmed'},members,'Jo')),409);assert.equal(model.staffUpdate(b,{revision:0,status:'pending',internal_notes:''},members,'Jo'),b);const next=model.staffUpdate(b,{revision:0,status:'confirmed',assigned_staff_id:'m1',internal_notes:'Bring samples'},members,'Jo');assert.equal(next.status,'confirmed');assert.equal(next.revision,1);assert.match(next.history.at(-1).detail,/^Jo: status pending → confirmed/);});

test('customer view hides staff-only fields and names the shop',()=>{
 const view=model.customerView({...model.newPublicBooking(input()),internal_notes:'secret',assigned_staff_id:'m1'});
 for(const key of ['internal_notes','assigned_staff_id','history'])assert.equal(key in view,false);
 assert.equal(view.minutes,60);assert.equal(view.can_change,true);assert.match(view.location,/^A1Z Tint Mesa, 916 E Baseline/);
 assert.deepEqual(model.requestSummary(view).map(([label])=>label),['Location','Service','Vehicle or property','Vehicle','Film tier']);
});

test('A1Z booking emails: escaped values, A1Z layout, draft templates with no other company named',()=>{
 const b=model.newPublicBooking(input({firstName:'<script>alert(1)</script>'})),vars=model.bookingVariables(b,'https://a1z.example');
 assert.equal(vars.vehicle,'2021 Ford F-150');assert.equal(vars.film_tier,'Nano Ceramic');assert.equal(vars.shop,'Mesa');
 const body=model.fillTemplate('<h1>Hi {{first_name}}</h1><p><a href="{{manage_url}}">Manage</a></p><p>{{unknown_tag}}</p>',vars);
 assert.ok(!body.includes('<script>'));assert.ok(body.includes('&lt;script&gt;'));assert.ok(body.includes('{{unknown_tag}}'));
 const html=model.emailHtml({bodyHtml:body,preheader:'Soon',origin:'https://a1z.example'});
 assert.match(html,/background:#d40000"><a href="https:\/\/a1z\.example\/portal\/bookings" style=/);
 assert.match(html,/\/brand\/a1z_logo_light_email\.png" alt="A1Z Tint"/);assert.match(html,/916 E Baseline Rd/);assert.match(html,/18704 E Marketplace Dr/);
 assert.doesNotMatch(html,/layered ?fx|scottsdale|\[EMAIL\]/i);
 assert.equal((html.match(/<a [^>]*style="[^"]*"[^>]*style=/g)||[]).length,0);
 assert.match(model.emailText(body),/Manage: https:\/\/a1z\.example\/portal\/bookings/);
 assert.equal(model.fillText('Hi {{first_name}}\nthere',{first_name:'A'}),'Hi A there');
 assert.equal(bookingTemplates.length,4);
 for(const t of bookingTemplates){assert.equal(t.status,'draft',t.title);assert.doesNotMatch(t.title+t.subject+t.content,/layered ?fx|scottsdale|you.re booked/i);}
 const confirmation=bookingTemplates.find(t=>t.slug==='booking-confirmation');
 assert.match(confirmation.content,/not final/);for(const tag of ['{{vehicle}}','{{film_tier}}','{{location}}','{{service}}'])assert.ok(confirmation.content.includes(tag),tag);
});

// ── API routes, with storage replaced by an in-memory store that applies the same rules as the database ──
const boundary=dataUrl(`import {findConflict,SLOT_TAKEN_MESSAGE} from '${modelUrl}';import {OperationError} from '${engine}';
export const DUPLICATE_MESSAGE='This booking was already received.';
export const fixture={saves:[],notifies:[],links:[],photos:new Map(),photoFails:false,bookings:new Map(),role:'staff',portalEmail:'ana@example.com'};
export async function saveBookingPhotos(id,photos){if(fixture.photoFails)throw new Error('storage down');fixture.photos.set(id,photos);}
export async function listBookingPhotos(id){return (fixture.photos.get(id)||[]).map(({data,...meta})=>meta);}
export async function getBookingPhoto(id,photoId){return (fixture.photos.get(id)||[]).find(p=>p.id===photoId)??null;}
const fail=(message,status)=>{throw new OperationError(message,status);};
export function checkOrigin(r){if(r.headers.get('origin')!=='https://a1z.example')fail('Origin denied',403);}
export function errorResponse(e){return Response.json({message:e.message},{status:e.status||500});}
export function mode(){return 'supabase';}
export async function currentActor(){return {id:'m1',name:'Jo',email:'jo@a1z.example',role:fixture.role};}
export async function people(){return [{id:'m1',name:'Jo',email:'jo@a1z.example',role:'staff'}];}
export async function currentPortal(){if(!fixture.portalEmail)fail('Sign in required.',401);return {email:fixture.portalEmail};}
export function portalDemo(){return false;}
export async function createBooking(b){await new Promise(r=>setTimeout(r,5));if(fixture.bookings.has(b.id))fail(DUPLICATE_MESSAGE,409);if(findConflict([...fixture.bookings.values()],b))fail(SLOT_TAKEN_MESSAGE,409);fixture.saves.push(b);fixture.bookings.set(b.id,b);return b;}
export async function notifyBooking(b,event){fixture.notifies.push(event);return {customer:'skipped'};}
export async function linkBookingToLead(b){fixture.links.push(b.id);return 'linked';}
export async function getBooking(id){return fixture.bookings.get(id)??null;}
export async function saveBooking(next,expected){if(findConflict([...fixture.bookings.values()],next))fail(SLOT_TAKEN_MESSAGE,409);fixture.saves.push({next,expected});fixture.bookings.set(next.id,next);return next;}
export async function listBookings(){return [...fixture.bookings.values()];}
export async function bookingsForEmail(email){return [...fixture.bookings.values()].filter(b=>b.customer_email===email);}
export async function busyRanges(location){return [...fixture.bookings.values()].filter(b=>b.location_id===location&&!['canceled','completed','no_show'].includes(b.status)).map(b=>({start:b.start_time,end:b.end_time}));}
export async function listNotifications(){return [];}`);
const replacements={"'@/lib/bookings/photos'":`'${photosUrl}'`,"'@/lib/operations/server'":`'${boundary}'`,"'@/lib/operations/security.mjs'":`'${security}'`,"'@/lib/operations/engine.mjs'":`'${engine}'`,"'@/lib/bookings/model'":`'${modelUrl}'`,"'@/lib/bookings/server'":`'${boundary}'`,"'@/lib/portal/server'":`'${boundary}'`,"'@/lib/bookings/catalog'":`'${catalog}'`,"'@/lib/bookings/hours'":`'${hoursUrl}'`};
const publicApi=await import(dataUrl(transpile('../app/api/bookings/route.ts',replacements)));
const availabilityApi=await import(dataUrl(transpile('../app/api/bookings/availability/route.ts',replacements)));
const portalApi=await import(dataUrl(transpile('../app/api/portal/bookings/route.ts',replacements)));
const adminApi=await import(dataUrl(transpile('../app/api/ctrlp/admin/bookings/route.ts',replacements)));
const {fixture}=await import(boundary);
let ipCount=0;const freshIp=()=>`10.1.${Math.floor(++ipCount/250)}.${ipCount%250}`;
const request=(path,body,{method='POST',origin='https://a1z.example',ip=freshIp()}={})=>new Request('https://a1z.example'+path,{method,headers:{origin,'content-type':'application/json','x-forwarded-for':ip},body:typeof body==='string'?body:JSON.stringify(body)});
const post=(body,options)=>publicApi.POST(request('/api/bookings',body,options));

test('website requests: same-site, spam trap, bad JSON and size limit are refused without saving',async()=>{const saves=fixture.saves.length;assert.equal((await post(input(),{origin:'https://evil.test'})).status,403);assert.equal((await post(input({website:'spam'}))).status,400);assert.equal((await post('not json')).status,400);assert.equal((await post('x'.repeat(9_000_001))).status,413);assert.equal(fixture.saves.length,saves);assert.equal(fixture.notifies.length,0);assert.equal(fixture.links.length,0);});

test('website request is saved, linked to a lead and returns only customer-safe fields',async()=>{
 const response=await post(input({date:weekday(2),time:'13:00'}));assert.equal(response.status,201);
 const data=await response.json();assert.equal(data.booking.title,'Automotive Tint');assert.equal(data.booking.location_id,'mesa');assert.equal(data.booking.vehicle_make,'Ford');
 assert.equal('internal_notes' in data.booking,false);assert.equal(data.email,'skipped');
 assert.equal(fixture.links.at(-1),data.booking.id);assert.equal(fixture.notifies.at(-1),'booked');
});

test('sending the same request twice saves it once',async()=>{
 const body=input({date:weekday(2),time:'09:00'});
 const first=await post(body),second=await post(body);
 assert.equal(first.status,201);assert.equal(second.status,200);assert.equal((await second.json()).duplicate,true);
 assert.equal([...fixture.bookings.values()].filter(b=>b.id===body.id).length,1);
 assert.equal(fixture.links.filter(id=>id===body.id).length,1,'linked once');
 // The same id with different details is refused, not merged.
 assert.equal((await post({...body,email:'someone@else.test'})).status,409);
});

test('two people choosing one slot: one gets it, the other is told it was just taken',async()=>{
 const slot={date:weekday(4),time:'14:00',locationId:'queen-creek'};
 const results=await Promise.all([post(input({...slot,email:'one@example.com'})),post(input({...slot,email:'two@example.com'}))]);
 assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
 assert.match((await results.find(r=>r.status===409).json()).message,/just taken/);
 assert.equal([...fixture.bookings.values()].filter(b=>b.location_id==='queen-creek'&&b.start_time===new Date(`${slot.date}T14:00:00-07:00`).toISOString()).length,1);
 // The same time at the other shop is still open.
 assert.equal((await post(input({...slot,locationId:'mesa'}))).status,201);
});

test('website requests are rate limited per client',async()=>{let last;for(let i=0;i<6;i++)last=await post(input({firstName:''}),{ip:'198.51.100.9'});assert.equal(last.status,429);});

test('availability lists taken times for one shop and nothing about customers',async()=>{
 const response=await availabilityApi.GET(new Request('https://a1z.example/api/bookings/availability?location=queen-creek'));
 assert.equal(response.status,200);const {busy}=await response.json();
 assert.ok(busy.length>=1);for(const range of busy)assert.deepEqual(Object.keys(range).sort(),['end','start']);
 assert.ok(!JSON.stringify(busy).includes('@'));
 assert.equal((await availabilityApi.GET(new Request('https://a1z.example/api/bookings/availability?location=tempe'))).status,400);
});

test('portal lists and changes only the signed-in customer’s appointments, and cannot move into a taken slot',async()=>{
 const mine=model.newPublicBooking(input({date:weekday(6),time:'10:00'})),theirs=model.newPublicBooking(input({date:weekday(6),time:'11:00',email:'other@example.com'}));
 fixture.bookings.set(mine.id,mine);fixture.bookings.set(theirs.id,theirs);
 const listed=await (await portalApi.GET()).json();assert.ok(listed.bookings.length>0&&listed.bookings.every(b=>b.customer_email==='ana@example.com'));
 assert.equal((await portalApi.PATCH(request('/api/portal/bookings',{id:theirs.id,revision:0,action:'cancel'},{method:'PATCH'}))).status,404);
 assert.equal((await portalApi.PATCH(request('/api/portal/bookings',{id:mine.id,revision:0,action:'cancel'},{method:'PATCH',origin:'https://evil.test'}))).status,403);
 const taken=await portalApi.PATCH(request('/api/portal/bookings',{id:mine.id,revision:0,action:'reschedule',date:weekday(6),time:'11:00'},{method:'PATCH'}));
 assert.equal(taken.status,409);assert.match((await taken.json()).message,/just taken/);
 assert.equal((await portalApi.PATCH(request('/api/portal/bookings',{id:mine.id,revision:0,action:'reschedule',date:saturday(),time:'10:00'},{method:'PATCH'}))).status,400);
 const moved=await portalApi.PATCH(request('/api/portal/bookings',{id:mine.id,revision:0,action:'reschedule',date:weekday(6),time:'12:00'},{method:'PATCH'}));
 assert.equal(moved.status,200);assert.equal((await moved.json()).booking.status,'rescheduled');
 const response=await portalApi.PATCH(request('/api/portal/bookings',{id:mine.id,revision:1,action:'cancel'},{method:'PATCH'}));
 assert.equal(response.status,200);assert.equal((await response.json()).booking.status,'canceled');assert.equal(fixture.saves.at(-1).expected,1);assert.equal(fixture.notifies.at(-1),'canceled');
 fixture.portalEmail='';assert.equal((await portalApi.GET()).status,401);fixture.portalEmail='ana@example.com';
});

test('dashboard bookings reject viewers, keep unconnected resources honest and use revisions',async()=>{const b=model.newPublicBooking(input({email:'staff-test@example.com',date:weekday(7)}));fixture.bookings.set(b.id,b);fixture.role='viewer';assert.equal((await adminApi.PATCH(request('/api/ctrlp/admin/bookings',{resource:'appointment',id:b.id,revision:0,status:'confirmed'},{method:'PATCH'}))).status,403);fixture.role='staff';const typeResponse=await adminApi.POST(request('/api/ctrlp/admin/bookings',{resource:'appointment_type',name:'X'}));assert.equal(typeResponse.status,503);assert.equal((await typeResponse.json()).configurationRequired,true);const updated=await adminApi.PATCH(request('/api/ctrlp/admin/bookings',{resource:'appointment',id:b.id,revision:0,status:'confirmed',assigned_staff_id:'m1',internal_notes:'Call first'},{method:'PATCH'}));assert.equal(updated.status,200);assert.equal((await updated.json()).appointment.status,'confirmed');assert.equal((await adminApi.PATCH(request('/api/ctrlp/admin/bookings',{resource:'appointment',id:b.id,revision:0,status:'completed'},{method:'PATCH'}))).status,409);const listed=await (await adminApi.GET(new Request('https://a1z.example/api/ctrlp/admin/bookings'))).json();const summary=await (await adminApi.GET(new Request('https://a1z.example/api/ctrlp/admin/bookings?summary=1'))).json();assert.ok(Number.isInteger(summary.upcoming)&&summary.upcoming>=1);assert.equal('appointments' in summary,false);assert.ok(Array.isArray(summary.next)&&summary.next.length<=5);assert.ok(summary.next.every(n=>!('customer_email' in n)&&!('internal_notes' in n)));assert.ok(listed.appointments.some(a=>a.id===b.id&&a.appointment_type_id==='automotive-tint'&&a.location_id==='mesa'));
 // The dashboard shows the same weekday hours as the website.
 assert.deepEqual(listed.availabilityRules.map(r=>[r.day_of_week,r.start_time,r.end_time]),[1,2,3,4,5].map(d=>[d,'09:00','16:00']));
});

test('un-canceling a booking cannot take a slot someone else now holds',async()=>{
 const first=model.newPublicBooking(input({date:weekday(8),time:'15:00'}));fixture.bookings.set(first.id,{...first,status:'canceled'});
 const second=model.newPublicBooking(input({date:weekday(8),time:'15:00',email:'b@example.com'}));fixture.bookings.set(second.id,second);
 const response=await adminApi.PATCH(request('/api/ctrlp/admin/bookings',{resource:'appointment',id:first.id,revision:0,status:'confirmed'},{method:'PATCH'}));
 assert.equal(response.status,409);assert.match((await response.json()).message,/just taken/);
});

test('adding a booking to Leads and Pipeline keeps appointment details and never duplicates records',async()=>{const {applyCommand,emptyState}=await import(engine);const actor={id:'m1',name:'Jo',role:'staff'};let state={...emptyState(),people:[actor]};const booking=model.operationsBooking(model.newPublicBooking(input({email:'convert@example.com',message:'Tint the back glass'})));assert.match(booking.details,/Location: Mesa · Service: Automotive Tint · Vehicle or property: Truck · Vehicle: 2021 Ford F-150 · Film tier: Nano Ceramic/);for(let i=0;i<2;i++)state=applyCommand(state,{type:'booking.import',booking},actor).state;assert.equal(state.leads.length,1);assert.equal(state.leads[0].source,'Booking');assert.equal(state.leads[0].email,'convert@example.com');assert.equal(state.leads[0].bookings.length,1);assert.match(state.contacts[0].notes,/Vehicle: 2021 Ford F-150/);for(let i=0;i<2;i++)state=applyCommand(state,{type:'booking.pipeline',booking},actor).state;assert.equal(state.leads.length,1);assert.equal(state.deals.length,1);assert.equal(state.leads[0].opportunityId,state.deals[0].id);assert.match(state.deals[0].notes,new RegExp(`Booking ${booking.id}: Automotive Tint`));assert.match(state.deals[0].notes,/Tint the back glass/);assert.equal(state.deals[0].notes.split(`Booking ${booking.id}`).length,2);assert.throws(()=>applyCommand(state,{type:'booking.import',booking:{id:'x'}},actor),/Invalid booking/);assert.throws(()=>applyCommand(state,{type:'booking.import',booking},{...actor,role:'viewer'}),/read-only/);});

const staffInput=(over={})=>({resource:'appointment',serviceId:'residential',propertyType:'Home',locationId:'mesa',date:weekday(9),time:'07:45',firstName:'Dana',lastName:'Kim',email:'Dana@Example.com',phone:'(602) 555-0144',company:'Kim Interiors',message:'Living room windows',internal_notes:'Bring samples',status:'confirmed',...over});

test('manual booking allows staff hours and past records but still validates details',()=>{
 const members=[{id:'m1',role:'staff'},{id:'v1',role:'viewer'}];
 const booking=model.newStaffBooking(staffInput({assigned_staff_id:'m1'}),members,'Jo');
 assert.equal(booking.source,'dashboard');assert.equal(booking.status,'confirmed');assert.equal(booking.customer_email,'dana@example.com');assert.equal(booking.assigned_staff_id,'m1');
 assert.equal(booking.title,'Residential Window Film');assert.equal(booking.location_id,'mesa');assert.equal(booking.service_id,'residential');
 assert.equal(Date.parse(booking.end_time)-Date.parse(booking.start_time),60*60000);assert.equal(booking.history[0].actor,'staff');assert.match(booking.history[0].detail,/^Jo: booked manually$/);
 // A past appointment and a weekend can be recorded by staff, unlike the public form; vehicle details are optional for staff.
 assert.equal(model.newStaffBooking(staffInput({date:hours.addDays(today,-30)}),members,'Jo').status,'confirmed');
 assert.equal(model.newStaffBooking(staffInput({date:saturday()}),members,'Jo').status,'confirmed');
 assert.equal(model.newStaffBooking(staffInput({serviceId:'automotive',propertyType:'Car'}),members,'Jo').vehicle_make,'');
 for(const over of [{serviceId:'free-install'},{locationId:''},{locationId:'tempe'},{time:'07:47'},{time:'25:00'},{date:'2026-02-30'},{date:hours.addDays(today,-400)},{date:hours.addDays(today,400)},{firstName:' '},{email:'nope'},{phone:'call me'},{status:'bogus'},{assigned_staff_id:'v1'},{assigned_staff_id:'nobody'}])
  assert.equal(statusOf(()=>model.newStaffBooking(staffInput(over),members,'Jo')),400,JSON.stringify(over));
});

test('dashboard creates manual bookings, links them, refuses a taken slot and unconnected resources',async()=>{
 fixture.role='viewer';assert.equal((await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput()))).status,403);
 fixture.role='staff';assert.equal((await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput(),{origin:'https://evil.test'}))).status,403);
 const blocked=await adminApi.POST(request('/api/ctrlp/admin/bookings',{resource:'blocked_time',title:'Out'}));assert.equal(blocked.status,503);assert.equal((await blocked.json()).configurationRequired,true);
 const before=fixture.saves.length;
 const created=await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput({assigned_staff_id:'m1'})));assert.equal(created.status,201);
 const {appointment}=await created.json();assert.equal(appointment.source,'dashboard');assert.equal(appointment.appointment_type_id,'residential-window-film');assert.equal(fixture.saves.length,before+1);assert.equal(fixture.links.at(-1),appointment.id);
 // Same shop, overlapping time: refused. Other shop: fine.
 const clash=await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput({time:'08:15'})));assert.equal(clash.status,409);assert.match((await clash.json()).message,/just taken/);
 const notifies=fixture.notifies.length;
 assert.equal((await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput({locationId:'queen-creek'})))).status,201);
 assert.equal(fixture.notifies.length,notifies,'manual bookings never email the customer');
 assert.equal((await adminApi.POST(request('/api/ctrlp/admin/bookings',staffInput({email:'bad'})))).status,400);
});

test('photos: only real JPEG, PNG or WebP images, up to three, 2 MB each',()=>{
 assert.deepEqual(photosLib.validatePhotos(undefined),[]);
 const ok=photosLib.validatePhotos([{name:'car.jpg',type:'image/jpeg',data:jpeg},{name:'../side'+String.fromCharCode(10)+'view.png',type:'image/png',data:png}]);
 assert.equal(ok.length,2);assert.equal(ok[1].name,'..sideview.png');assert.equal(ok[0].size,12);assert.ok(ok[0].id);
 const bad=[[{name:'x',type:'image/jpeg',data:png}],[{name:'x.pdf',type:'application/pdf',data:Buffer.from('%PDF-1.4').toString('base64')}],[{name:'x',type:'image/gif',data:jpeg}],[{name:'x',type:'image/jpeg',data:'not base64!'}],
  [{name:'x',type:'image/jpeg',data:Buffer.concat([Buffer.from([0xff,0xd8,0xff]),Buffer.alloc(2*1024*1024)]).toString('base64')}],Array(4).fill({name:'x',type:'image/jpeg',data:jpeg}),'x',[null]];
 for(const raw of bad)assert.equal(statusOf(()=>photosLib.validatePhotos(raw)),400);
});

test('a request with photos saves them apart from the booking; staff can open them, a bad photo saves nothing',async()=>{
 const saves=fixture.saves.length;
 assert.equal((await post(input({date:weekday(10),photos:[{name:'fake.jpg',type:'image/jpeg',data:png}]}))).status,400);
 assert.equal(fixture.saves.length,saves,'nothing saved when a photo is bad');
 const response=await post(input({date:weekday(10),photos:[{name:'truck.jpg',type:'image/jpeg',data:jpeg}]}));
 assert.equal(response.status,201);const data=await response.json();assert.equal(data.photos,'saved');
 assert.equal('photos' in data.booking,false,'the booking itself holds no photos');
 const listed=await (await adminApi.GET(new Request(`https://a1z.example/api/ctrlp/admin/bookings?photos=${data.booking.id}`))).json();
 assert.deepEqual(listed.photos.map(p=>[p.name,p.type,'data' in p]),[['truck.jpg','image/jpeg',false]]);
 const image=await adminApi.GET(new Request(`https://a1z.example/api/ctrlp/admin/bookings?photos=${data.booking.id}&photo=${listed.photos[0].id}`));
 assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/jpeg');assert.equal(image.headers.get('x-content-type-options'),'nosniff');
 assert.deepEqual(Buffer.from(await image.arrayBuffer()),Buffer.from(jpeg,'base64'));
 assert.equal((await adminApi.GET(new Request(`https://a1z.example/api/ctrlp/admin/bookings?photos=${data.booking.id}&photo=nope`))).status,404);
 // If photo storage fails, the booking is still saved and the customer is told.
 fixture.photoFails=true;
 const kept=await post(input({date:weekday(10),time:'11:00',photos:[{name:'a.png',type:'image/png',data:png}]}));
 fixture.photoFails=false;
 assert.equal(kept.status,201);assert.equal((await kept.json()).photos,'failed');
});

test('add-ons and deposit: known add-ons only, automotive only, deposit is a yes or no',()=>{
 const ok=model.newPublicBooking(input({addons:['sunroof','windshield','sunroof'],depositRequested:true}));
 assert.deepEqual(ok.addons,['sunroof','windshield'],'repeats are dropped');
 assert.equal(ok.deposit_requested,true);
 const plain=model.newPublicBooking(input());
 assert.deepEqual(plain.addons,[]);assert.equal(plain.deposit_requested,false,'no deposit unless asked for');
 assert.equal(statusOf(()=>model.newPublicBooking(input({addons:['gold-trim']}))),400);
 assert.equal(statusOf(()=>model.newPublicBooking(input({addons:'sunroof'}))),400);
 assert.equal(statusOf(()=>model.newPublicBooking(input({addons:Array(11).fill('sunroof')}))),400);
 assert.equal(statusOf(()=>model.newPublicBooking(input({serviceId:'residential',propertyType:'Home',filmTier:'',addons:['sunroof']}))),400);
 assert.equal(statusOf(()=>model.newPublicBooking(input({depositRequested:'yes'}))),400);
 const labels=model.requestSummary(ok).map(([label])=>label);
 assert.ok(labels.includes('Add-ons')&&labels.includes('Deposit'));
 const vars=model.bookingVariables(ok,'http://localhost');
 assert.equal(vars.addons,'Sunroof, Full windshield');assert.match(vars.deposit,/not collected yet/);
 assert.equal(model.bookingVariables(plain,'http://localhost').deposit,'No');
});

test('product options: picked vehicle windows, or measured windows with how high up they are',async()=>{
 const {vehicleSqFt,totalPaneSqFt}=await import(services);
 const car=model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['back-glass','front-sides','front-sides']}}));
 assert.deepEqual(car.product_options,{kind:'vehicle',windows:['front-sides','back-glass'],line:null,front:null,rear:null},'known windows, in diagram order, no repeats');
 // input() is a Truck with the nano ceramic package: XR Black or XR Blue, in the shades XPEL makes.
 assert.equal(statusOf(()=>model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['quarters']}}))),400,'most pickups have no quarter windows');
 const tinted=model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['front-sides','rear-sides'],line:'xr-black',front:35,rear:'15'}}));
 assert.deepEqual([tinted.product_options.line,tinted.product_options.front,tinted.product_options.rear],['xr-black',35,15]);
 assert.match(model.bookingVariables(tinted,'http://localhost').windows,/XPEL PRIME XR Black\. front 35% \(36% light, 59% heat rejected\)\. rear 15%/);
 assert.equal(statusOf(()=>model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['back-glass'],line:'xr-blue',rear:20}}))),400,'XR Blue comes in 70 and 80 only');
 assert.equal(statusOf(()=>model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['back-glass'],line:'xr-plus'}}))),400,'the line must belong to the chosen package');
 assert.equal(statusOf(()=>model.newPublicBooking(input({filmTier:'',productOptions:{kind:'vehicle',windows:['back-glass'],line:'xr-black'}}))),400,'no line without a package');
 assert.equal(model.newPublicBooking(input()).product_options,null,'optional');
 assert.equal(statusOf(()=>model.newPublicBooking(input({productOptions:{kind:'vehicle',windows:['roof']}}))),400);
 assert.equal(statusOf(()=>model.newPublicBooking(input({productOptions:{kind:'panes',panes:[{width:36,height:48,count:1,access:'ground'}]}}))),400,'a vehicle request cannot send window sizes');
 const home=input({serviceId:'residential',propertyType:'Home',vehicleYear:'',vehicleMake:'',vehicleModel:'',filmTier:''});
 const ok=model.newPublicBooking({...home,productOptions:{kind:'panes',panes:[{width:36,height:48,count:2,access:'ladder'},{width:'60.1',height:72,count:1,access:'lift'}]}});
 assert.deepEqual(ok.product_options.panes,[{width:36,height:48,count:2,access:'ladder'},{width:60,height:72,count:1,access:'lift'}]);
 const later=model.newPublicBooking({...home,productOptions:{kind:'panes',panes:[],filmType:'decorative',shade:'dark'}});
 assert.equal(model.bookingVariables(later,'http://localhost').windows,'Measure on site. Film: Frosted or blackout, dark');
 assert.equal(statusOf(()=>model.newPublicBooking({...home,productOptions:{kind:'panes',panes:[],filmType:'mirror'}})),400);
 assert.equal(totalPaneSqFt(ok.product_options.panes),54);
 assert.match(model.bookingVariables(ok,'http://localhost').windows,/2 × 36" × 48" \(Needs a ladder\).*Total 54 sq ft/);
 assert.ok(model.requestSummary(ok).some(([label])=>label==='Windows'));
 for(const pane of [{width:0,height:48,count:1,access:'ground'},{width:36,height:400,count:1,access:'ground'},{width:36,height:48,count:1.5,access:'ground'},{width:36,height:48,count:1,access:'roof'}])
  assert.equal(statusOf(()=>model.newPublicBooking({...home,productOptions:{kind:'panes',panes:[pane]}})),400,JSON.stringify(pane));
 assert.equal(statusOf(()=>model.newPublicBooking({...home,productOptions:{kind:'panes',panes:Array(31).fill({width:1,height:1,count:1,access:'ground'})}})),400);
 // Vehicle glass sizes are unknown until the owner measures them, so no square footage is shown.
 assert.equal(vehicleSqFt('Car',['front-sides']),null);
});

test('XPEL film data matches the spec sheet and the package tiers',async()=>{
 const {xpelLines,tierLines,filmTiers,shadeInfo,AZ_FRONT_MIN_VLT}=await import(services);
 for(const tier of filmTiers)assert.ok(tierLines[tier.id]?.length,`${tier.id} has an XPEL line`);
 // Spot checks against XPEL PRIME USA Specification Sheet R0523.
 assert.deepEqual(shadeInfo('xr-plus',30),{shade:30,vlt:31,tser:61,ir:96});
 assert.deepEqual(shadeInfo('cs-black',88),{shade:88,vlt:86,tser:27,ir:35});
 assert.deepEqual(xpelLines['xr-blue'].shades.map(r=>r[0]),[70,80]);
 assert.equal(filmTiers.find(t=>t.id==='nano-ceramic').irRejection,'78%');
 for(const line of Object.values(xpelLines))for(const [shade,vlt,tser,ir] of line.shades)assert.ok(shade>0&&vlt>0&&vlt<100&&tser>0&&tser<100&&ir>0&&ir<=100);
 assert.equal(AZ_FRONT_MIN_VLT,30,'ARS 28-959.01: 33% plus or minus 3%');
 for(const tier of filmTiers)assert.equal(tier.price,'[PRICE RANGE]','XPEL publishes no prices; the owner sets them');
});

test('the database add-on list matches the add-on catalog',async()=>{
 const {addons,deposit}=await import(services);
 const sql=readFileSync(new URL('../supabase/migrations/20261203000000_a1z_booking_fields.sql',import.meta.url),'utf8');
 const list=sql.match(/addons <@ array\[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(s=>s.slice(1,-1));
 assert.deepEqual(list,addons.map(a=>a.id));
 assert.equal(deposit.online,false,'online deposits stay off until a payment provider is set up');
 for(const addon of addons)assert.equal(addon.price,'[PRICE]','add-on prices stay placeholders until the owner confirms them');
});
