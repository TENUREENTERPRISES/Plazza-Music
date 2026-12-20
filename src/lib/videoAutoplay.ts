let userGestureUnlocked = false;
const unlockCallbacks = new Set<() => void>();
let listenersAttached = false;

function handleFirstGesture() {
  userGestureUnlocked = true;
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', handleFirstGesture, true);
    window.removeEventListener('touchstart', handleFirstGesture, true);
    window.removeEventListener('keydown', handleFirstGesture, true);
  }
  listenersAttached = false;
  unlockCallbacks.forEach((cb) => cb());
  unlockCallbacks.clear();
}

export function isAudioUnlocked(): boolean {
  return userGestureUnlocked;
}

export function subscribeAudioUnlock(onUnlock: () => void): () => void {
  if (typeof window === 'undefined' || userGestureUnlocked) {
    return () => {};
  }
  unlockCallbacks.add(onUnlock);
  if (!listenersAttached) {
    listenersAttached = true;
    window.addEventListener('pointerdown', handleFirstGesture, true);
    window.addEventListener('touchstart', handleFirstGesture, true);
    window.addEventListener('keydown', handleFirstGesture, true);
  }
  return () => {
    unlockCallbacks.delete(onUnlock);
  };
}

/**
 * Starts the active video immediately with zero tap required.
 * - If the browser has already unlocked audio via a user gesture, plays unmuted.
 * - Before the first gesture, starts muted immediately (avoiding the rejection
 *   delay) so scrolling plays every video on the very first frame, then unmutes
 *   seamlessly on the first tap/click/keypress.
 */
export async function playVideoAutomatically(
  video: HTMLVideoElement,
  onFallbackMuted?: () => void,
): Promise<boolean> {
  video.volume = 1;

  if (!userGestureUnlocked) {
    video.muted = true;
    onFallbackMuted?.();
    try {
      await video.play();
    } catch {
      // Video may still be buffering or scrolled past; onLoadedData/onCanPlay will retry.
    }
    return false;
  }

  video.muted = false;
  try {
    await video.play();
    return true;
  } catch (err) {
    const isNotAllowed =
      err instanceof DOMException && err.name === 'NotAllowedError';
    if (!isNotAllowed) {
      return !video.muted;
    }

    video.muted = true;
    onFallbackMuted?.();
    try {
      await video.play();
    } catch {
      // Ignore if still loading; onLoadedData/onCanPlay will retry.
    }
    return false;
  }
}
