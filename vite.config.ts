import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves this project from https://<user>.github.io/ten/, not from the
// domain root. `base`, `start_url`, and `scope` must all agree on '/ten/'. A mismatch
// fails quietly: a blank page with 404s on every asset, or an installed app that opens
// in a browser tab instead of standalone.
const BASE = '/ten/';

export default defineConfig({
  base: BASE,
  plugins: [
    VitePWA({
      // 'prompt', never 'autoUpdate'. The app is only ever open mid-session, and
      // autoUpdate can swap the running app out underneath a session in progress.
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Ten',
        short_name: 'Ten',
        description: 'A 10-minute daily writing drill.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: '#faf8f4',
        theme_color: '#faf8f4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
