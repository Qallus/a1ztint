import {filmTiers,services} from '../services/catalog.mjs';
export const accountTypes=['residential','commercial','contractor','affiliate','vendor'] as const;
export type AccountType=typeof accountTypes[number];
/** Names people see for each account type. The stored values stay the same. */
export const accountLabels:Record<AccountType,string>={residential:'Personal',commercial:'Business',contractor:'Contractor or dealer',affiliate:'Referral partner',vendor:'Supplier'};
/** Account types that register with a business name and website. */
export const businessAccountTypes:readonly AccountType[]=['commercial','contractor','vendor'];
export type PortalItem={id:string;kind:'booking'|'service'|'product'|'note'|'message'|'referral'|'supply';title:string;body:string;date:string;status:string;author:'account'|'team';createdAt:string};
export type PortalMedia={id:string;name:string;type:string;path:string;size:number};
/** A profile photo or logo: a file uploaded to the account's private storage, or an https link to an image. */
export type ProfileImage={kind:'file';id:string;path:string;type:string;size:number}|{kind:'link';url:string};
export type ProfileImageSlot='photo'|'logo';
export type PortalProfile={name:string;company:string;phone:string;address:string;website?:string;socials?:string[];photo?:ProfileImage|null;logo?:ProfileImage|null};
export type PortalState={profile:PortalProfile;items:PortalItem[];media:PortalMedia[]};
export type PortalAccount={user_id:string;org_id:string;email:string;kind:AccountType;status:'active'|'pending'|'suspended';revision:number;state:PortalState};
export const isPartner=(kind:string)=>['contractor','affiliate','vendor'].includes(kind);
/** Every account can add a photo. Every account except personal (residential) can also add a logo. */
export const profileImageSlots=(kind:string):ProfileImageSlot[]=>kind==='residential'?['photo']:['photo','logo'];
export const PROFILE_IMAGE_TYPES=['image/jpeg','image/png','image/webp'];
export const PROFILE_IMAGE_MAX_BYTES=5*1024*1024;
export const PROFILE_IMAGE_ACCEPT=PROFILE_IMAGE_TYPES.join(',');
/** Returns an empty string when the image may be uploaded, otherwise the reason to show. */
export function profileImageError(file:{type:string;size:number}):string{
 if(!PROFILE_IMAGE_TYPES.includes(file.type))return 'Use a JPEG, PNG or WebP image.';
 if(!file.size)return 'That file is empty.';
 if(file.size>PROFILE_IMAGE_MAX_BYTES)return 'Images must be under 5 MB.';
 return '';
}
/** Checks that the first bytes of a file match its image type, so a renamed file can't pass as an image. */
export function imageBytesMatch(type:string,bytes:Uint8Array){
 const ascii=(from:number,to:number)=>String.fromCharCode(...bytes.subarray(from,to));
 if(type==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(type==='image/png')return [137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);
 if(type==='image/webp')return ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP';
 return false;
}
/** An image link must be a plain https address (no passwords in it), so it never loads over an insecure connection. */
export function profileImageLink(value:unknown){
 const raw=portalText(value??'',1000);if(!raw)throw Error('Paste a link to an image.');
 let url:URL;try{url=new URL(raw);}catch{throw Error('Enter a full image link that starts with https://');}
 if(url.protocol!=='https:'||!url.hostname.includes('.')||url.username||url.password)throw Error('Enter a full image link that starts with https://');
 return url.href;
}
export const MAX_SOCIAL_LINKS=6;
export function initialPortal(name:string,extra:{company?:string;phone?:string;website?:string;socials?:string[]}={}):PortalState{return{profile:{name,company:extra.company||'',phone:extra.phone||'',address:'',website:extra.website||'',socials:extra.socials||[]},items:[],media:[]};}
export function portalText(value:unknown,max=4000){if(typeof value!=='string'||value.length>max)throw Error('Invalid or oversized text.');return value.trim();}
/** Normalizes a website or social link to an http(s) URL; empty input stays empty. */
export function portalUrl(value:unknown){
 const raw=portalText(value??'',300);if(!raw)return '';
 try{const url=new URL(/^https?:\/\//i.test(raw)?raw:`https://${raw}`);if(!['http:','https:'].includes(url.protocol)||!url.hostname.includes('.'))throw Error();return url.href;}
 catch{throw Error('Enter a valid website or social media link.');}
}
export function portalCommand(account:PortalAccount,command:Record<string,unknown>,staff=false):PortalAccount{
 const next=structuredClone(account);const state=next.state;
 if(command.type==='approval'){
  if(!staff||!['active','suspended'].includes(String(command.status)))throw Error('Administrator approval required.');
  next.status=command.status as PortalAccount['status'];
 }else{
  if(account.status==='suspended'||(account.status==='pending'&&command.type!=='profile'&&command.type!=='profile-image'))throw Error('Your partner account is awaiting approval.');
  if(command.type==='profile'){
   const p=command.profile as Record<string,unknown>;if(!p)throw Error('Profile is required.');
   const previous=state.profile;
   state.profile={name:portalText(p.name,150),company:portalText(p.company??'',200),phone:portalText(p.phone??'',40),address:portalText(p.address??'',500),
    website:p.website===undefined?previous.website||'':portalUrl(p.website),
    socials:p.socials===undefined?previous.socials||[]:(Array.isArray(p.socials)?p.socials:[]).slice(0,MAX_SOCIAL_LINKS).map(portalUrl).filter(Boolean),
    // Photo and logo change only through the profile-image command and the upload route.
    photo:previous.photo??null,logo:previous.logo??null};
   if(!state.profile.name)throw Error('Your name is required.');
  }else if(command.type==='profile-image'){
   // Sets an image link or removes the image. Uploaded files are added by the server's upload route instead.
   const slot=command.slot as ProfileImageSlot;
   if(!profileImageSlots(account.kind).includes(slot))throw Error(slot==='logo'?'Logos are for business and partner accounts.':'Invalid image.');
   if(command.remove===true)state.profile[slot]=null;
   else state.profile[slot]={kind:'link',url:profileImageLink(command.url)};
  }else if(command.type==='item'){
   if(state.items.length>=1000)throw Error('Account record limit reached. Contact the team.');
   const kind=String(command.kind) as PortalItem['kind'];
   if(!['booking','service','product','note','message','referral','supply'].includes(kind)||staff&&kind!=='message')throw Error('Invalid request type.');
   if(['referral','supply'].includes(kind)&&!isPartner(account.kind))throw Error('Partner access required.');
   const title=portalText(command.title,180),body=portalText(command.body),date=portalText(command.date||'',16);
   if(!title||!body)throw Error('Title and details are required.');
   if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error('Choose a valid date.');
   state.items.push({id:crypto.randomUUID(),kind,title,body,date,status:['note','message'].includes(kind)?'saved':'requested',author:staff?'team':'account',createdAt:new Date().toISOString()});
  }else if(command.type==='status'){
   const item=state.items.find(i=>i.id===command.id);if(!item)throw Error('Request not found.');
   if(!staff){if(command.status!=='cancelled'||item.status!=='requested'||['note','message'].includes(item.kind))throw Error('This request cannot be cancelled.');}
   else if(!['confirmed','declined','completed'].includes(String(command.status))||['note','message'].includes(item.kind))throw Error('Invalid request status.');
   item.status=String(command.status);
  }else throw Error('Unsupported portal action.');
 }
 next.revision++;return next;
}
/** User management role for each portal account type (customers vs. partner roles). */
export const portalUserRole:Record<AccountType,'customer'|'reseller'|'referral'|'vendor'>={residential:'customer',commercial:'customer',contractor:'reseller',affiliate:'referral',vendor:'vendor'};
/** Maps a portal account (from /api/portal/staff) to a row in the dashboard's user management list. */
export function portalAdminUser(account:Pick<PortalAccount,'user_id'|'email'|'kind'|'status'|'state'>&{updated_at?:string}){
 const profile=account.state?.profile;
 return {id:account.user_id,email:account.email,full_name:profile?.name||account.email,phone:profile?.phone||null,company:profile?.company||null,role:portalUserRole[account.kind]??'customer',status:account.status,created_at:account.updated_at||'',last_login_at:null,deleted_at:null,portal_kind:account.kind};
}
// Film tiers and services come from the one service catalog.
export const portalCatalog:{name:string;description:string;kind:'product'|'service'}[]=[
 ...filmTiers.map(tier=>({name:tier.name,description:tier.description,kind:'product' as const})),
 ...services.map(service=>({name:service.name,description:service.body,kind:'service' as const})),
];

// Media rules shared by the portal upload control and the server route, so the browser reports the same
// limits the API enforces instead of failing after a long upload.
export const MEDIA_TYPES=['image/jpeg','image/png','image/webp','video/mp4','video/webm'];
export const MEDIA_LIMIT=100;
export const MEDIA_MAX_BYTES=20*1024*1024;
export const MEDIA_ACCEPT=MEDIA_TYPES.join(',');
/** Returns an empty string when the file may be uploaded, otherwise the reason to show. */
export function mediaError(file:{type:string;size:number},count:number):string{
 if(count>=MEDIA_LIMIT)return `You can keep up to ${MEDIA_LIMIT} files. Ask the team to remove some before adding more.`;
 if(!MEDIA_TYPES.includes(file.type))return 'Use JPEG, PNG, WebP, MP4 or WebM.';
 if(!file.size)return 'That file is empty.';
 if(file.size>MEDIA_MAX_BYTES)return 'Each file must be under 20 MB.';
 return '';
}
