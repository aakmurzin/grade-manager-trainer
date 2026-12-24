import type { MetadataRoute } from 'next';

/** Lets phones add the game to the home screen and run it without browser chrome. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Grade Business Trainer',
    short_name: 'Grade Trainer',
    start_url: '/play',
    display: 'standalone',
    background_color: '#8fd0f7',
    theme_color: '#8fd0f7',
    icons: [
      { src: '/assets/ui/app_icon_192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/ui/app_icon_512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
