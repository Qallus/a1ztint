import {GoogleBusinessPage} from '@/components/operations/google-business';
import {services} from '@/lib/services/catalog.mjs';
export const metadata={title:'Google Business Profile'};
// Reads ALLOW_INDEXING at request time so the readiness checklist reflects the deployed setting.
export const dynamic='force-dynamic';
export default function Page(){return <GoogleBusinessPage services={services.map(({name,id})=>({name,slug:id}))} indexingEnabled={process.env.ALLOW_INDEXING==='true'}/>;}
