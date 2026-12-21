import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

const DEFAULT_OTA_API_URL = 'https://plazza-ota.appfinder2026.workers.dev';
const OTA_API_URL = (
  import.meta.env.VITE_OTA_API_URL || DEFAULT_OTA_API_URL
).replace(/\/+$/, '');
const OTA_CHANNEL = import.meta.env.VITE_OTA_CHANNEL || 'production';
const APP_ID = 'com.plazzamusic.app';

let initialized = false;
let checking = false;

interface OtaUpdateResponse {
  updateAvailable: boolean;
  version?: string;
  url?: string;
  checksum?: string;
  sha256?: string;
  minNativeVersion?: string;
  message?: string;
}

async function checkAndDownloadUpdate(): Promise<void> {
  if (checking || !Capacitor.isNativePlatform()) return;
  checking = true;

  try {
    const current = await CapacitorUpdater.current();
    const currentVersion =
      current.bundle?.version || current.native || '0.0.0';
    const nativeVersion = current.native || '1.0.0';

    const params = new URLSearchParams({
      appId: APP_ID,
      platform: Capacitor.getPlatform(),
      version: currentVersion,
      nativeVersion,
      channel: OTA_CHANNEL,
    });

    const res = await fetch(`${OTA_API_URL}/update?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return;

    const data = (await res.json()) as OtaUpdateResponse;
    if (!data.updateAvailable || !data.version || !data.url) return;

    const checksum = data.sha256 || data.checksum;

    // Download bundle in background with native SHA-256 integrity verification
    const downloaded = await CapacitorUpdater.download({
      url: data.url,
      version: data.version,
      ...(checksum ? { checksum } : {}),
    });

    // Queue safely for next app launch / background resume so playback is never interrupted
    await CapacitorUpdater.next({ id: downloaded.id });
  } catch {
    // Silent retry on next foreground resume; never interrupt playback or crash startup
  } finally {
    checking = false;
  }
}

/**
 * Initializes PLAZZA MUSIC's self-hosted Cloudflare Workers + R2 OTA updater.
 * - Immediately calls notifyAppReady() so healthy bundles are marked good.
 * - If a broken bundle fails to boot within appReadyTimeout (10s), the native
 *   plugin automatically rolls back to the previous working version.
 * - Checks for updates on startup and whenever returning to foreground.
 * - Safe no-op on web (Cloudflare Workers static deployment).
 */
export function initCapgoUpdater(): void {
  if (initialized || !Capacitor.isNativePlatform()) return;
  initialized = true;

  void CapacitorUpdater.notifyAppReady().catch(() => {
    // Never block app startup if updater plugin is unavailable
  });

  // Check for updates in the background shortly after boot
  window.setTimeout(() => {
    void checkAndDownloadUpdate();
  }, 2500);

  // Re-check when returning from background
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      void checkAndDownloadUpdate();
    }
  });
}
