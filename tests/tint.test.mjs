// A1Z Tint Phase 4: shop, service, film tier and vehicle on leads, opportunities and jobs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyCommand,emptyState,OperationError} from '../lib/operations/engine.mjs';
import {CUSTOMER_TYPES,EMPTY_TINT,SHOPS,safeTint,tintDetails,tintSummary} from '../lib/operations/tint.mjs';
import {DEFAULT_STAGES,DEFAULT_JOB_STAGES,JOB_STAGES,STAGES} from '../lib/operations/defaults.mjs';

const NOW='2026-12-04T19:00:00.000Z';
const ADMIN={id:'admin',name:'Admin',role:'admin',email:'admin@example.test'};
const STAFF={id:'staff',name:'Staff',role:'staff',email:'staff@example.test'};
const fixture=()=>Object.assign(emptyState(),{people:[ADMIN,STAFF]});
const run=(state,command,actor=STAFF)=>applyCommand(state,command,actor,NOW);
const fail=m=>{throw new OperationError(m);};
const rejected=(fn,pattern)=>assert.throws(fn,e=>e instanceof OperationError&&e.status===400&&pattern.test(e.message));
const truck={locationId:'queen-creek',serviceId:'automotive',filmTier:'nano-ceramic',vehicleYear:'2021',vehicleMake:'Ford',vehicleModel:'F-150'};
const booking=(id,extra={})=>({id,title:'Automotive Tint',startTime:'2027-01-05T16:00:00.000Z',endTime:'2027-01-05T17:00:00.000Z',status:'pending',location:'Queen Creek',firstName:'Test',lastName:'Person',email:'test@example.test',phone:'4805550100',company:'',notes:'',createdAt:NOW,details:'',tint:truck,...extra});

test('shop ids match the business profile',()=>{
 const profile=readFileSync(new URL('../lib/business/profile.ts',import.meta.url),'utf8');
 for(const shop of SHOPS)assert.match(profile,new RegExp(`id: '${shop.id}', name: '${shop.name}'`));
});

test('tint details are checked: shops, services, tiers and vehicle years',()=>{
 assert.deepEqual(tintDetails(undefined,fail),EMPTY_TINT);
 assert.deepEqual(tintDetails(truck,fail),truck);
 assert.equal(tintDetails({...truck,vehicleMake:'  Ford  '},fail).vehicleMake,'Ford');
 rejected(()=>tintDetails({locationId:'tempe'},fail),/Mesa or Queen Creek/);
 rejected(()=>tintDetails({serviceId:'paint'},fail),/service from the list/);
 rejected(()=>tintDetails({filmTier:'diamond'},fail),/film tier from the list/);
 rejected(()=>tintDetails({serviceId:'residential',filmTier:'hybrid'},fail),/automotive tint only/);
 rejected(()=>tintDetails({vehicleYear:'1800'},fail),/vehicle year/);
 rejected(()=>tintDetails({vehicleYear:'20x1'},fail),/vehicle year/);
 rejected(()=>tintDetails('mesa',fail),/Invalid tint details/);
 assert.deepEqual(safeTint({locationId:'tempe'}),EMPTY_TINT,'bad values copied from a booking are dropped, not saved');
 assert.deepEqual(tintSummary(truck),[['Shop','Queen Creek'],['Service','Automotive Tint'],['Vehicle','2021 Ford F-150'],['Film tier','Nano Ceramic']]);
});

test('a booking fills in the lead, the opportunity and then the job',()=>{
 let s=run(fixture(),{type:'booking.import',booking:booking('b1')}).state;
 assert.deepEqual(s.leads[0].tint,truck);
 const deal=run(s,{type:'lead.convert',id:s.leads[0].id});s=deal.state;
 const d=s.deals.find(x=>x.id===deal.resultId);
 assert.deepEqual(d.tint,truck);
 assert.equal(d.opportunityType,'Automotive','the customer type follows the service');
 s=run(s,{type:'deal.update',id:d.id,patch:{value:600}}).state;
 s=run(s,{type:'deal.stage',id:d.id,stage:'closed_won',wonSummary:'Approved',overrideReason:'Test setup'},ADMIN).state;
 const job=run(s,{type:'job.create',opportunityId:d.id});
 const j=job.state.jobs.find(x=>x.id===job.resultId);
 assert.deepEqual(j.tint,truck);
 assert.match(j.number,/^A1Z-26-001$/);
});

test('a second booking updates a lead only until it is in the pipeline',()=>{
 let s=run(fixture(),{type:'booking.import',booking:booking('b1')}).state;
 const mesa={...truck,locationId:'mesa'};
 s=run(s,{type:'booking.import',booking:booking('b2',{tint:mesa})}).state;
 assert.equal(s.leads.length,1,'same customer, same lead');
 assert.equal(s.leads[0].tint.locationId,'mesa');
 s=run(s,{type:'lead.convert',id:s.leads[0].id}).state;
 s=run(s,{type:'booking.import',booking:booking('b3',{tint:truck})}).state;
 assert.equal(s.leads[0].tint.locationId,'mesa','a lead already in the pipeline keeps its details; staff edit them on the opportunity');
});

test('staff edit tint details and customer type on an opportunity, with the same checks',()=>{
 let r=run(fixture(),{type:'deal.create',name:'Home film',client:'Client',email:'c@example.test'});
 const id=r.resultId;let s=r.state;
 assert.equal(s.deals[0].opportunityType,'Automotive');
 s=run(s,{type:'deal.update',id,patch:{opportunityType:'Residential',tint:{locationId:'mesa',serviceId:'residential'}}}).state;
 assert.equal(s.deals[0].opportunityType,'Residential');
 assert.equal(s.deals[0].tint.serviceId,'residential');
 rejected(()=>run(s,{type:'deal.update',id,patch:{opportunityType:'Spaceship'}}),/customer type/);
 rejected(()=>run(s,{type:'deal.update',id,patch:{tint:{locationId:'phoenix'}}}),/Mesa or Queen Creek/);
 assert.deepEqual(CUSTOMER_TYPES,['Automotive','Residential','Commercial']);
});

test('jobs accept tint edits with the same checks',()=>{
 const r=run(fixture(),{type:'job.create',name:'Sedan',client:'Client',email:'c@example.test',tint:{locationId:'mesa',serviceId:'automotive'}});
 assert.equal(r.state.jobs[0].tint.locationId,'mesa');
 const s=run(r.state,{type:'job.update',id:r.resultId,patch:{tint:truck}}).state;
 assert.deepEqual(s.jobs[0].tint,truck);
 rejected(()=>run(s,{type:'job.update',id:r.resultId,patch:{tint:{filmTier:'gold'}}}),/film tier/);
});

test('stage ids are unchanged and every stage has tint wording',()=>{
 assert.deepEqual(STAGES,['new_working','contacted','qualified','opportunity','proposal','negotiation','closed_won','closed_lost','nurture']);
 assert.deepEqual(JOB_STAGES,['handoff','site_measure','design_samples','materials_ordered','scheduled','prep','install','punch_qa','complete','on_hold','cancelled']);
 const words=JSON.stringify([DEFAULT_STAGES,DEFAULT_JOB_STAGES]);
 assert.doesNotMatch(words,/substrate|cabinet|wrap|paint|finish code|LayeredFX/i);
 assert.match(words,/film/i);
});
