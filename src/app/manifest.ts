import type { MetadataRoute } from 'next';

/** Lets phones add the game to the home screen and run it without browser chrome. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // Phones recognise an installed game by this: it must never change.
    id: '/play',
    name: 'Grade Business Trainer',
    short_name: 'Grade Trainer',
    description: 'Run your own IT company: hire people, close deals, ship projects and read your P&L.',
    // The start page sends the player on to the mode they played last, see StartLastMode.
    start_url: '/?app=1',
    scope: '/',
    display: 'standalone',
    background_color: '#8fd0f7',
    theme_color: '#8fd0f7',
    categories: ['games', 'business', 'education'],
    icons: [
      { src: '/assets/ui/app_icon_192.png', sizes: '192x192', type: 'image/png' },
      { src: '/assets/ui/app_icon_512.png', sizes: '512x512', type: 'image/png' },
      // Android cuts icons to a circle; here the picture keeps clear of the edges.
      { src: '/assets/ui/app_icon_mask_518.png', sizes: '518x518', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
