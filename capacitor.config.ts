import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.plazza.app',
  appName: 'PLAZZA MUSIC',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#09090B',
    allowsLinkPreview: false,
  },
  plugins: {
    CapacitorUpdater: {
      // Automatically check, download in background, and apply OTA updates safely.
      autoUpdate: true,
      // Wait up to 10s for app to call CapacitorUpdater.notifyAppReady();
      // if it fails or crashes, automatically roll back to the previous working bundle.
      appReadyTimeout: 10000,
      // Apply downloaded update on next background/launch so playback is never interrupted mid-video.
      directUpdate: 'onLaunch',
      // Reset to previous bundle automatically if a broken update fails to initialize.
      resetWhenUpdate: true,
    },
  },
};

export default config;
