import { useCallback, useEffect, useRef } from 'react';

interface UseSingleStepFeedOptions {
  itemCount: number;
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  transitionMs?: number;
}

/**
 * TikTok-style single-video vertical feed controller:
 * - Fast, crisp launch with silky deceleration (260ms ease-out quint-like curve)
 * - 1:1 thumb drag tracking on touch with velocity-based flick commit
 * - Strict 1-video-per-gesture wheel/trackpad handling that swallows inertia tails
 *   without feeling sluggish on consecutive flicks
 * - Direct DOM transform updates during drag (zero React re-renders per frame)
 */
export function useSingleStepFeed({
  itemCount,
  activeIndex,
  onChangeIndex,
  transitionMs = 260,
}: UseSingleStepFeedOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const itemCountRef = useRef(itemCount);
  const onChangeRef = useRef(onChangeIndex);

  const animLockRef = useRef(false);
  const gestureConsumedRef = useRef(false);
  const animTimerRef = useRef<number | null>(null);
  const wheelIdleTimerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef(0);

  const touchStartYRef = useRef<number | null>(null);
  const touchLastYRef = useRef<number>(0);
  const touchLastTimeRef = useRef<number>(0);
  const touchVelocityRef = useRef<number>(0);

  activeIndexRef.current = activeIndex;
  itemCountRef.current = itemCount;
  onChangeRef.current = onChangeIndex;

  const applyTransform = useCallback(
    (index: number, offsetPx: number, animate: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      track.style.transition = animate
        ? `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`
        : 'none';
      track.style.transform =
        offsetPx === 0
          ? `translate3d(0, -${index * 100}%, 0)`
          : `translate3d(0, calc(-${index * 100}% + ${offsetPx}px), 0)`;
    },
    [transitionMs],
  );

  // Sync transform when activeIndex changes programmatically (jump, tab switch, etc.)
  useEffect(() => {
    applyTransform(activeIndex, 0, true);
  }, [activeIndex, applyTransform]);

  const stepTo = useCallback(
    (targetIndex: number) => {
      const count = itemCountRef.current;
      if (count <= 0) return;
      const clamped = Math.max(0, Math.min(count - 1, targetIndex));
      if (clamped === activeIndexRef.current) {
        applyTransform(clamped, 0, true);
        return;
      }

      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
      animLockRef.current = true;
      activeIndexRef.current = clamped;
      applyTransform(clamped, 0, true);
      onChangeRef.current(clamped);

      animTimerRef.current = window.setTimeout(() => {
        animLockRef.current = false;
        animTimerRef.current = null;
      }, transitionMs + 20);
    },
    [applyTransform, transitionMs],
  );

  // Strict 1-step wheel / trackpad controller: swallows inertia tail cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (itemCountRef.current <= 1) return;
      e.preventDefault();
      e.stopPropagation();

      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
      wheelIdleTimerRef.current = window.setTimeout(() => {
        gestureConsumedRef.current = false;
        wheelAccumRef.current = 0;
        wheelIdleTimerRef.current = null;
      }, 170);

      if (animLockRef.current || gestureConsumedRef.current) return;

      // Accumulate gentle trackpad / wheel deltas so effortless light scrolling works
      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) < 24) return;

      const dir = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      gestureConsumedRef.current = true;
      const next = Math.max(
        0,
        Math.min(itemCountRef.current - 1, activeIndexRef.current + dir),
      );
      if (next !== activeIndexRef.current) {
        stepTo(next);
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [stepTo]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current !== null) window.clearTimeout(animTimerRef.current);
      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
    };
  }, []);

  // Touch handlers: 1:1 finger tracking + velocity-based flick commit (TikTok feel)
  const onTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    const y = e.touches[0].clientY;
    const now = performance.now();
    touchStartYRef.current = y;
    touchLastYRef.current = y;
    touchLastTimeRef.current = now;
    touchVelocityRef.current = 0;
  }, []);

  const onTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (touchStartYRef.current === null || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const now = performance.now();
      const dt = Math.max(1, now - touchLastTimeRef.current);
      touchVelocityRef.current = (y - touchLastYRef.current) / dt; // px/ms
      touchLastYRef.current = y;
      touchLastTimeRef.current = now;

      const rawDy = y - touchStartYRef.current;
      const height = containerRef.current?.clientHeight || 600;
      const idx = activeIndexRef.current;
      const count = itemCountRef.current;

      const atTopEdge = idx === 0 && rawDy > 0;
      const atBottomEdge = idx >= count - 1 && rawDy < 0;
      const clamped = Math.max(-height, Math.min(height, rawDy));
      // Subtle TikTok rubber-band resistance only at first/last video
      applyTransform(idx, atTopEdge || atBottomEdge ? clamped * 0.22 : clamped, false);
    },
    [applyTransform],
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const startY = touchStartYRef.current;
      touchStartYRef.current = null;

      if (startY === null || e.changedTouches.length === 0) {
        applyTransform(activeIndexRef.current, 0, true);
        return;
      }
      const dy = e.changedTouches[0].clientY - startY;
      const height = containerRef.current?.clientHeight || 600;
      const velocity = touchVelocityRef.current; // px/ms (negative = swiped up)

      const draggedFarEnough = Math.abs(dy) >= height * 0.18;
      const flickedFastEnough = Math.abs(velocity) >= 0.35 && Math.abs(dy) >= 20;

      if ((draggedFarEnough || flickedFastEnough) && !animLockRef.current) {
        const dir = draggedFarEnough ? (dy < 0 ? 1 : -1) : velocity < 0 ? 1 : -1;
        stepTo(activeIndexRef.current + dir);
      } else {
        applyTransform(activeIndexRef.current, 0, true);
      }
    },
    [applyTransform, stepTo],
  );

  const trackStyle: React.CSSProperties = {
    transform: `translate3d(0, -${activeIndex * 100}%, 0)`,
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    willChange: 'transform',
  };

  return {
    containerRef,
    trackRef,
    trackStyle,
    stepTo,
    touchHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: onTouchEnd,
    },
  };
}
