// Profile photo and logo for customer and partner accounts.
// POST uploads one image into the account's private storage folder and saves it on the profile.
// GET returns a short-lived address for the image (or the saved link). Staff can read any account's image.
import {currentPortal, portalAccount, portalClient, savePortal} from '@/lib/portal/server';
import {checkOrigin, currentActor, errorResponse} from '@/lib/operations/server';
import {OperationError} from '@/lib/operations/engine.mjs';
import {imageBytesMatch, PROFILE_IMAGE_MAX_BYTES, profileImageError, profileImageSlots, type ProfileImageSlot} from '@/lib/portal/model';

const bucket = 'lfx-portal-media';
const noStore = {headers: {'Cache-Control': 'private, no-store'}};
const slotFrom = (value: string | null): ProfileImageSlot => {
  if (value !== 'photo' && value !== 'logo') throw new OperationError('Choose photo or logo.', 400);
  return value;
};

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const slot = slotFrom(params.get('slot'));
    const userId = params.get('account');
    let account;
    if (userId) {
      const actor = await currentActor();
      if (actor.role === 'viewer') throw new OperationError('Staff access required.', 403);
      if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new OperationError('Invalid account.', 400);
      account = await portalAccount(userId);
    } else account = await currentPortal();
    const image = account.state.profile[slot];
    if (!image) throw new OperationError('No image saved.', 404);
    if (image.kind === 'link') return Response.json({url: image.url}, noStore);
    const {data, error} = await portalClient(true).storage.from(bucket).createSignedUrl(image.path, 300);
    if (error) throw new OperationError('Could not open the image.', 503);
    return Response.json({url: data.signedUrl}, noStore);
  } catch (e) { return errorResponse(e); }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const account = await currentPortal();
    const slot = slotFrom(request.headers.get('x-image-slot'));
    if (!profileImageSlots(account.kind).includes(slot)) throw new OperationError('Logos are for business and partner accounts.', 400);
    if (Number(request.headers.get('x-portal-revision')) !== account.revision) throw new OperationError('Reload before uploading.', 409);
    const type = request.headers.get('content-type') || '';
    const declared = Number(request.headers.get('content-length') || 0);
    const early = profileImageError({type, size: declared || 1});
    if (early) throw new OperationError(early, early.includes('5 MB') ? 413 : 400);

    // Read at most 5 MB, whatever the request claims.
    const reader = request.body?.getReader();
    if (!reader) throw new OperationError('Choose an image.', 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > PROFILE_IMAGE_MAX_BYTES) { await reader.cancel(); throw new OperationError('Images must be under 5 MB.', 413); }
      chunks.push(value);
    }
    if (!size) throw new OperationError('That file is empty.', 400);
    const bytes = Buffer.concat(chunks);
    if (!imageBytesMatch(type, bytes)) throw new OperationError('That file is not a JPEG, PNG or WebP image.', 400);

    const id = crypto.randomUUID(), path = `${account.org_id}/${account.user_id}/profile/${slot}-${id}`;
    const storage = portalClient(true).storage.from(bucket);
    const {error} = await storage.upload(path, bytes, {contentType: type, upsert: false});
    if (error) throw new OperationError('Upload failed. Check the private portal media bucket.', 503);

    const previous = account.state.profile[slot];
    const next = structuredClone(account);
    next.state.profile[slot] = {kind: 'file', id, path, type, size};
    next.revision++;
    try { await savePortal(next, account.revision); } catch (e) { await storage.remove([path]); throw e; }
    // The old uploaded image is no longer used. If removing it fails, the new image is still saved.
    if (previous?.kind === 'file') await storage.remove([previous.path]).catch(() => undefined);
    return Response.json(next, noStore);
  } catch (e) { return errorResponse(e); }
}
