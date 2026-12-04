"use client";
// Profile photo and logo for the customer and partner portals.
// Upload is the main way to add an image. A switch reveals a field for pasting an image link instead.
// In the local preview, uploads stay in this browser (IndexedDB), like Photos & videos.
import {useEffect, useId, useRef, useState} from 'react';
import {Building2, ImageUp, Link2, Trash2, UserRound} from 'lucide-react';
import {PROFILE_IMAGE_ACCEPT, profileImageError, profileImageLink, type PortalAccount, type ProfileImage, type ProfileImageSlot} from '@/lib/portal/model';
import {localMedia} from '@/lib/portal/local-media';
import {Button} from '@/components/layeredfx/ui/button';

const COPY: Record<ProfileImageSlot, {title: string; note: string; noun: string}> = {
  photo: {title: 'Profile photo', note: 'Helps the team recognize you.', noun: 'photo'},
  logo: {title: 'Business logo', note: 'Shown with your business name.', noun: 'logo'},
};

/** Loads a displayable address for a saved image: the link itself, a browser copy (preview) or a short-lived server address. */
export function useProfileImageUrl(image: ProfileImage | null | undefined, slot: ProfileImageSlot, demo: boolean) {
  const [url, setUrl] = useState('');
  const key = !image ? '' : image.kind === 'link' ? image.url : image.id;
  useEffect(() => {
    let active = true, object = '';
    setUrl('');
    if (!image) return;
    if (image.kind === 'link') { setUrl(image.url); return; }
    (async () => {
      try {
        if (demo) {
          const blob = await localMedia(image.id);
          if (blob) { object = URL.createObjectURL(blob); if (active) setUrl(object); }
        } else {
          const res = await fetch(`/api/portal/profile-image?slot=${slot}`, {cache: 'no-store'});
          const data = await res.json().catch(() => ({}));
          if (res.ok && active && typeof data.url === 'string') setUrl(data.url);
        }
      } catch { /* The initials or icon stay in place. */ }
    })();
    return () => { active = false; if (object) URL.revokeObjectURL(object); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, slot, demo]);
  return url;
}

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]!.toUpperCase()).join('') || '?';

/** Round photo or square logo, with initials or an icon when there is no image. */
export function ProfileImagePreview({url, slot, name, size = 88}: {url: string; slot: ProfileImageSlot; name: string; size?: number}) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [url]);
  return <span className={`portal-avatar is-${slot}`} style={{width: size, height: size}}>
    {url && !broken
      // Links can point anywhere, so this is a plain image with no referrer, not Next.js image optimization.
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={url} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)}/>
      : slot === 'photo'
        ? (name.trim() ? <b aria-hidden>{initialsOf(name)}</b> : <UserRound aria-hidden size={size / 2.4}/>)
        : <Building2 aria-hidden size={size / 2.4}/>}
  </span>;
}

export function ProfileImageField({slot, account, demo, storageKey, busy, setAccount, onCommand}: {
  slot: ProfileImageSlot;
  account: PortalAccount;
  demo: boolean;
  storageKey: string;
  busy: boolean;
  setAccount: (next: PortalAccount) => void;
  onCommand: (command: Record<string, unknown>) => Promise<boolean>;
}) {
  const copy = COPY[slot], id = useId();
  const image = account.state.profile[slot];
  const url = useProfileImageUrl(image, slot, demo);
  const input = useRef<HTMLInputElement>(null);
  const [useLink, setUseLink] = useState(image?.kind === 'link');
  const [link, setLink] = useState(image?.kind === 'link' ? image.url : '');
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState('');
  const disabled = busy || working;
  // Saved data can arrive after the first render (the preview loads it from this browser), so keep the switch in step.
  const savedLink = image?.kind === 'link' ? image.url : '';
  useEffect(() => { if (savedLink) { setUseLink(true); setLink(savedLink); } }, [savedLink]);

  async function upload(file: File) {
    const reason = profileImageError(file);
    setDone('');
    if (reason) { setProblem(reason); return; }
    setProblem(''); setWorking(true);
    try {
      let next: PortalAccount;
      if (demo) {
        const fileId = crypto.randomUUID();
        await localMedia(fileId, file);
        next = structuredClone(account);
        next.state.profile[slot] = {kind: 'file', id: fileId, path: fileId, type: file.type, size: file.size};
        next.revision++;
        localStorage.setItem(storageKey, JSON.stringify(next));
      } else {
        const res = await fetch('/api/portal/profile-image', {
          method: 'POST',
          headers: {'Content-Type': file.type, 'x-image-slot': slot, 'x-portal-revision': String(account.revision)},
          body: file,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw Error((data as {message?: string}).message || 'Upload failed.');
        next = data as PortalAccount;
      }
      setAccount(next); setUseLink(false); setLink('');
      setDone(`${copy.title} uploaded.`);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Upload failed.');
    } finally { setWorking(false); }
  }

  async function saveLink() {
    setProblem(''); setDone('');
    // Check here first so the reason shows under the field. The server checks again.
    try { profileImageLink(link); } catch (e) { setProblem(e instanceof Error ? e.message : 'Enter a valid image link.'); return; }
    if (await onCommand({type: 'profile-image', slot, url: link})) setDone(`${copy.title} link saved.`);
  }

  async function remove() {
    setProblem(''); setDone('');
    if (await onCommand({type: 'profile-image', slot, remove: true})) { setLink(''); setDone(`${copy.title} removed.`); }
  }

  return <div className="portal-image-field" aria-labelledby={`${id}-title`}>
    <ProfileImagePreview url={url} slot={slot} name={account.state.profile.name}/>
    <div className="portal-image-body">
      <h3 id={`${id}-title`}>{copy.title}</h3>
      <p>{copy.note} JPEG, PNG or WebP, up to 5 MB.</p>
      <div className="portal-image-actions">
        <Button variant="outline" size="sm" disabled={disabled} onClick={() => input.current?.click()}>
          <ImageUp aria-hidden/>{working ? 'Uploading…' : image ? `Replace ${copy.noun}` : `Upload ${copy.noun}`}
        </Button>
        {image && <Button variant="ghost" size="sm" disabled={disabled} onClick={() => void remove()}>
          <Trash2 aria-hidden/>Remove
        </Button>}
        <input ref={input} type="file" accept={PROFILE_IMAGE_ACCEPT} hidden aria-label={`Choose a ${copy.noun} to upload`}
          onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(file); }}/>
      </div>

      <label className="portal-switch">
        <button type="button" role="switch" aria-checked={useLink} aria-controls={`${id}-link`} disabled={disabled}
          onClick={() => setUseLink(on => !on)}><span/></button>
        <span><Link2 size={14} aria-hidden/>Use an image link instead</span>
      </label>
      {useLink && <div className="portal-image-link" id={`${id}-link`}>
        <label htmlFor={`${id}-url`}>Image link</label>
        <div>
          <input id={`${id}-url`} type="url" inputMode="url" maxLength={1000} placeholder="https://example.com/image.jpg"
            value={link} onChange={e => setLink(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void saveLink(); } }}/>
          <Button variant="outline" size="sm" disabled={disabled || !link.trim()} onClick={() => void saveLink()}>Use link</Button>
        </div>
        <small>The link must start with https:// and point straight to an image.</small>
      </div>}
      {problem && <p className="portal-image-error" role="alert">{problem}</p>}
      {done && <p className="portal-image-done" role="status">{done}</p>}
    </div>
  </div>;
}
