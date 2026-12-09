import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ENGISOFT Engineering',
    short_name: 'ENGISOFT',
    description: 'BIM staffing, BIM services and engineering talent from Dubai for the UAE, GCC and international AEC projects.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0B0B0C',
    theme_color: '#0B0B0C',
    icons: [
      { src: '/assets/img/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
