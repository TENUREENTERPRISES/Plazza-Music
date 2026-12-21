import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.plazzamusic.app',
  appName: 'PLAZZA MUSIC',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#09090B',
    allowsLinkPreview: false,
  },
  plugins: {
    CapacitorUpdater: {
      // Self-hosted mode: src/lib/capgoUpdater.ts talks directly to our own
      // Cloudflare Workers + R2 OTA API (zero Capgo Cloud subscription required).
      autoUpdate: false,
      // Wait up to 10s for app to call CapacitorUpdater.notifyAppReady();
      // if a bad update fails or crashes on startup, automatically roll back
      // to the previous working bundle.
      appReadyTimeout: 10000,
      // Keep reset enabled so broken bundles automatically recover.
      resetWhenUpdate: true,
    },
  },
};

export default config;
