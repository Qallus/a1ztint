"use client";
// Photos a customer sent with a booking request. Staff only: the server checks the signed-in member.
import {useEffect, useState} from 'react';
import {ImageIcon} from 'lucide-react';
import {sourceFetch} from '@/lib/dashboard/source-runtime';

type Photo = {id: string; name: string; type: string; size: number};
const photoUrl = (bookingId: string, photoId: string) => `/api/ctrlp/admin/bookings?photos=${encodeURIComponent(bookingId)}&photo=${encodeURIComponent(photoId)}`;

export function BookingPhotos({bookingId}: {bookingId: string}) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setPhotos(null); setError('');
    sourceFetch(`/api/ctrlp/admin/bookings?photos=${encodeURIComponent(bookingId)}`)
      .then(async response => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || 'Photos could not be loaded.'); return data.photos as Photo[]; })
      .then(list => { if (live) setPhotos(list); })
      .catch(e => { if (live) setError(e instanceof Error ? e.message : 'Photos could not be loaded.'); });
    return () => { live = false; };
  }, [bookingId]);

  if (error) return <p className="text-sm text-red-600 dark:text-red-300">{error}</p>;
  if (!photos?.length) return null;
  return <div className="rounded-lg border bg-background/35 p-3">
    <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ImageIcon className="h-3.5 w-3.5"/>Customer photos ({photos.length})</div>
    <div className="grid grid-cols-3 gap-2">
      {photos.map(photo => <a key={photo.id} href={photoUrl(bookingId, photo.id)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-md border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring" title={`Open ${photo.name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a private, staff-only image served by the bookings API */}
        <img src={photoUrl(bookingId, photo.id)} alt={photo.name} className="aspect-square w-full object-cover"/>
      </a>)}
    </div>
  </div>;
}
