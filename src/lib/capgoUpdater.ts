import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

let initialized = false;

/**
 * Confirms to Capgo Capacitor Updater that the current bundle booted cleanly.
 * If a newly downloaded OTA update fails to call notifyAppReady() before
 * appReadyTimeout (10s), Capgo automatically rolls back to the previous
 * working bundle. Safe no-op on web (Cloudflare Workers).
 */
export function initCapgoUpdater(): void {
  if (initialized || !Capacitor.isNativePlatform()) return;
  initialized = true;

  void CapacitorUpdater.notifyAppReady().catch(() => {
    // Never block app startup if updater plugin is unavailable
  });
}
