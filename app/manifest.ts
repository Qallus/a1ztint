import type { MetadataRoute } from 'next';
import { brand } from '@/lib/brand';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'A1Z Tint', short_name: 'A1Z Tint', start_url: '/admin',
    display: 'standalone', background_color: '#0b0c0e', theme_color: '#0b0c0e',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: brand.app, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
