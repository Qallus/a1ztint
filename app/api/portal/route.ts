import {currentPortal,portalClient,savePortal} from '@/lib/portal/server';
import {checkOrigin,errorResponse} from '@/lib/operations/server';
import {readBody} from '@/lib/operations/security.mjs';
import {portalCommand,type PortalAccount} from '@/lib/portal/model';
import {OperationError} from '@/lib/operations/engine.mjs';
export async function GET(){try{return Response.json(await currentPortal(),{headers:{'Cache-Control':'private, no-store'}});}catch(e){return errorResponse(e);}}
export async function POST(request:Request){try{checkOrigin(request);const account=await currentPortal();const body=JSON.parse(await readBody(request,16000));if(body.revision!==account.revision)throw new OperationError('Reload the latest account before saving.',409);let next;try{next=portalCommand(account,body.command);}catch(e){throw new OperationError(e instanceof Error?e.message:'Invalid request.',400);}await savePortal(next,account.revision);await removeReplacedImages(account,next);return Response.json(next,{headers:{'Cache-Control':'private, no-store'}});}catch(e){return errorResponse(e);}}
/** When a profile photo or logo that was an uploaded file is removed or replaced by a link, delete the old file. */
async function removeReplacedImages(before:PortalAccount,after:PortalAccount){
 const paths=(['photo','logo'] as const).map(slot=>{const old=before.state.profile[slot],now=after.state.profile[slot];return old?.kind==='file'&&(now?.kind!=='file'||now.path!==old.path)?old.path:'';}).filter(Boolean);
 if(paths.length)await portalClient(true).storage.from('lfx-portal-media').remove(paths).catch(()=>undefined);
}
