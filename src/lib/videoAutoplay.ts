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
 * Always plays the active video without stalling on a paused play-button overlay.
 * Attempts unmuted playback first; if the browser blocks unmuted autoplay before
 * the user's first gesture, falls back to muted autoplay so the video still plays
 * automatically as the user scrolls.
 */
export async function playVideoAutomatically(
  video: HTMLVideoElement,
  onFallbackMuted?: () => void,
): Promise<boolean> {
  video.volume = 1;
  video.muted = false;

  try {
    await video.play();
    userGestureUnlocked = true;
    return true;
  } catch (err) {
    const isNotAllowed =
      err instanceof DOMException && err.name === 'NotAllowedError';
    if (!isNotAllowed) {
      // Aborted by fast scroll or still buffering; let onCanPlay retry.
      return !video.muted;
    }

    // Fallback: play muted so the video never gets stuck paused on scroll.
    video.muted = true;
    onFallbackMuted?.();
    try {
      await video.play();
    } catch {
      // Ignore if still loading or scrolled past; onCanPlay will retry.
    }
    return false;
  }
}
