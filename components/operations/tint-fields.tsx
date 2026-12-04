"use client";
// Shop, service, film tier and vehicle on leads, opportunities and jobs, plus the shop filter for their lists.
import {Car,MapPin} from 'lucide-react';
import {BrandedInput,BrandedSelect} from './branded-fields';
import {Field} from './shared';
import {EMPTY_TINT,FILM_TIERS,SHOPS,TINT_SERVICES,tintSummary} from '@/lib/operations/tint.mjs';
import type {TintDetails} from '@/lib/operations/types';

export const emptyTint=():TintDetails=>({...EMPTY_TINT});

/** Edits the tint details. Film tier shows for automotive tint, or before a service is chosen. */
export function TintEditor({value,onChange}:{value?:TintDetails;onChange:(next:TintDetails)=>void}){
 const t=value||emptyTint();const set=(patch:Partial<TintDetails>)=>onChange({...t,...patch});
 const tierAllowed=!t.serviceId||t.serviceId==='automotive'||t.serviceId==='not-sure';
 return <>
  <Field label="Shop"><BrandedSelect value={t.locationId} onChange={e=>set({locationId:e.target.value})}><option value="">Not chosen</option>{SHOPS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</BrandedSelect></Field>
  <Field label="Service"><BrandedSelect value={t.serviceId} onChange={e=>{const serviceId=e.target.value;set({serviceId,...(serviceId==='residential'||serviceId==='commercial'?{filmTier:''}:{})});}}><option value="">Not chosen</option>{TINT_SERVICES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</BrandedSelect></Field>
  {tierAllowed&&<Field label="Film tier"><BrandedSelect value={t.filmTier} onChange={e=>set({filmTier:e.target.value})}><option value="">Not chosen</option>{FILM_TIERS.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</BrandedSelect></Field>}
  <Field label="Vehicle year"><BrandedInput inputMode="numeric" maxLength={4} placeholder="2022" value={t.vehicleYear} onChange={e=>set({vehicleYear:e.target.value.replace(/\D/g,'')})}/></Field>
  <Field label="Vehicle make"><BrandedInput maxLength={40} placeholder="Toyota" value={t.vehicleMake} onChange={e=>set({vehicleMake:e.target.value})}/></Field>
  <Field label="Vehicle model"><BrandedInput maxLength={60} placeholder="Tacoma" value={t.vehicleModel} onChange={e=>set({vehicleModel:e.target.value})}/></Field>
 </>;
}

/** Read-only tiles for a record's detail page. Shows nothing when no details are known. */
export function TintTiles({tint}:{tint?:TintDetails}){
 const rows=tintSummary(tint);
 if(!rows.length)return <p className="ops-muted">No shop, service or vehicle recorded yet.</p>;
 return <dl className="ops-tint-tiles">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

/** One short line for list rows: shop · vehicle or service. */
export function TintLine({tint}:{tint?:TintDetails}){
 const rows=Object.fromEntries(tintSummary(tint));
 if(!rows.Shop&&!rows.Vehicle&&!rows.Service)return null;
 return <span className="ops-tint-line">{rows.Shop&&<span><MapPin size={12} aria-hidden/>{rows.Shop}</span>}{(rows.Vehicle||rows.Service)&&<span><Car size={12} aria-hidden/>{rows.Vehicle||rows.Service}</span>}</span>;
}

/** The shop filter used above the lead, opportunity, job and booking lists. '' means all shops. */
export function ShopFilter({value,onChange}:{value:string;onChange:(v:string)=>void}){
 return <BrandedSelect aria-label="Filter by shop" className="ops-shop-filter" value={value} onChange={e=>onChange(e.target.value)}><option value="">All shops</option>{SHOPS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</BrandedSelect>;
}

export const matchesShop=(shop:string,tint?:TintDetails)=>!shop||tint?.locationId===shop;
