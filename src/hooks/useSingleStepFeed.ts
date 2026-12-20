import { useCallback, useEffect, useRef } from 'react';

interface UseSingleStepFeedOptions {
  itemCount: number;
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  transitionMs?: number;
}

/**
 * Guarantees strictly 1-video-at-a-time navigation for wheel, trackpad inertia,
 * and touch swiping. Mutates the track's GPU transform directly during touch
 * drags so React never re-renders mid-swipe, keeping motion silky smooth.
 */
export function useSingleStepFeed({
  itemCount,
  activeIndex,
  onChangeIndex,
  transitionMs = 300,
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

  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef(0);

  activeIndexRef.current = activeIndex;
  itemCountRef.current = itemCount;
  onChangeRef.current = onChangeIndex;

  const applyTransform = useCallback(
    (index: number, offsetPx: number, animate: boolean) => {
      const track = trackRef.current;
      if (!track) return;
      track.style.transition = animate
        ? `transform ${transitionMs}ms cubic-bezier(0.25, 1, 0.5, 1)`
        : 'none';
      track.style.transform = `translate3d(0, calc(-${index * 100}% + ${offsetPx}px), 0)`;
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
      }, transitionMs + 90);
    },
    [applyTransform, transitionMs],
  );

  // Strict single-step wheel & trackpad inertia swallowing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (itemCountRef.current <= 1) return;
      e.preventDefault();
      e.stopPropagation();

      const absY = Math.abs(e.deltaY);

      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
      wheelIdleTimerRef.current = window.setTimeout(() => {
        gestureConsumedRef.current = false;
        wheelIdleTimerRef.current = null;
      }, 280);

      if (absY < 12) return;
      if (animLockRef.current || gestureConsumedRef.current) return;

      gestureConsumedRef.current = true;
      const dir = e.deltaY > 0 ? 1 : -1;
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

  // Touch handlers: direct DOM transform = zero React re-renders during drag
  const onTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
  }, []);

  const onTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (touchStartYRef.current === null || e.touches.length !== 1) return;
      const rawDy = e.touches[0].clientY - touchStartYRef.current;
      const height = containerRef.current?.clientHeight || 600;
      const idx = activeIndexRef.current;
      const count = itemCountRef.current;

      const atTopEdge = idx === 0 && rawDy > 0;
      const atBottomEdge = idx >= count - 1 && rawDy < 0;
      const clamped = Math.max(-height * 0.85, Math.min(height * 0.85, rawDy));
      applyTransform(idx, atTopEdge || atBottomEdge ? clamped * 0.2 : clamped, false);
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
      const dt = Math.max(1, Date.now() - touchStartTimeRef.current);
      const isSwipe = Math.abs(dy) > 55 || (Math.abs(dy) > 24 && dt < 220);

      if (isSwipe && !animLockRef.current) {
        stepTo(dy < 0 ? activeIndexRef.current + 1 : activeIndexRef.current - 1);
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
