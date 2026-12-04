// Photos a customer attaches to a booking request: up to three JPEG, PNG or WebP images, 2 MB each.
// The browser shrinks large photos first; the server checks again, including each file's real contents.
// Photos are stored apart from the booking and only staff can open them.
import {OperationError} from '@/lib/operations/engine.mjs';

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export type PhotoMeta = {id: string; name: string; type: string; size: number};
export type StoredPhoto = PhotoMeta & {data: string};

/** True when the bytes really are the image type the browser claimed. */
function matchesType(type: string, bytes: Buffer) {
  if (type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === 'image/webp') return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export function validatePhotos(raw: unknown): StoredPhoto[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new OperationError('Invalid photos.', 400);
  if (raw.length > MAX_PHOTOS) throw new OperationError(`Add up to ${MAX_PHOTOS} photos.`, 400);
  return raw.map(item => {
    if (!item || typeof item !== 'object') throw new OperationError('Invalid photo.', 400);
    const {name, type, data} = item as Record<string, unknown>;
    if (typeof type !== 'string' || !PHOTO_TYPES.includes(type) || typeof data !== 'string' || data.length > 3_000_000 || !/^[A-Za-z0-9+/]*={0,2}$/.test(data)) throw new OperationError('Use JPEG, PNG or WebP photos, up to 2 MB each.', 400);
    const bytes = Buffer.from(data, 'base64');
    if (!bytes.length || bytes.length > MAX_PHOTO_BYTES || !matchesType(type, bytes)) throw new OperationError('Use JPEG, PNG or WebP photos, up to 2 MB each.', 400);
    const cleanName = (typeof name === 'string' ? name : 'photo').replace(/[\r\n\x00/\\]/g, '').trim().slice(0, 120) || 'photo';
    return {id: crypto.randomUUID(), name: cleanName, type, size: bytes.length, data};
  });
}

export const photoMeta = ({data: _data, ...meta}: StoredPhoto): PhotoMeta => { void _data; return meta; };
