import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSingleStepFeedOptions {
  itemCount: number;
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  transitionMs?: number;
}

/**
 * Guarantees strictly 1-video-at-a-time navigation for wheel, trackpad inertia,
 * and touch swiping. Uses GPU-composited translate3d so the viewport can never
 * land halfway between videos or skip multiple videos on a hard flick.
 */
export function useSingleStepFeed({
  itemCount,
  activeIndex,
  onChangeIndex,
  transitionMs = 380,
}: UseSingleStepFeedOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const itemCountRef = useRef(itemCount);
  const onChangeRef = useRef(onChangeIndex);

  const animLockRef = useRef(false);
  const gestureConsumedRef = useRef(false);
  const animTimerRef = useRef<number | null>(null);
  const wheelIdleTimerRef = useRef<number | null>(null);
  const lastWheelAbsRef = useRef(0);

  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  activeIndexRef.current = activeIndex;
  itemCountRef.current = itemCount;
  onChangeRef.current = onChangeIndex;

  const stepTo = useCallback(
    (targetIndex: number) => {
      const count = itemCountRef.current;
      if (count <= 0) return;
      const clamped = Math.max(0, Math.min(count - 1, targetIndex));
      if (clamped === activeIndexRef.current) return;

      if (animTimerRef.current !== null) {
        window.clearTimeout(animTimerRef.current);
      }
      animLockRef.current = true;
      activeIndexRef.current = clamped;
      onChangeRef.current(clamped);

      animTimerRef.current = window.setTimeout(() => {
        animLockRef.current = false;
        animTimerRef.current = null;
      }, transitionMs + 40);
    },
    [transitionMs],
  );

  // Strict single-step wheel & trackpad inertia swallowing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (itemCountRef.current <= 1) return;
      e.preventDefault();

      const absY = Math.abs(e.deltaY);
      const prevAbs = lastWheelAbsRef.current;
      lastWheelAbsRef.current = absY;

      // Keep resetting idle timer as long as ANY wheel/inertia events are arriving
      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current);
      }
      wheelIdleTimerRef.current = window.setTimeout(() => {
        gestureConsumedRef.current = false;
        lastWheelAbsRef.current = 0;
        wheelIdleTimerRef.current = null;
      }, 180);

      // Ignore tiny micro-deltas
      if (absY < 10) return;

      // If this gesture already triggered a step, swallow the entire inertia tail.
      // Only allow a new step mid-stream if delta clearly spiked (new deliberate flick)
      // AND the previous animation has already finished.
      if (animLockRef.current) return;
      if (gestureConsumedRef.current) {
        const isFreshFlick = absY > 60 && prevAbs > 0 && absY > prevAbs * 2.2;
        if (!isFreshFlick) return;
      }

      const dir = e.deltaY > 0 ? 1 : -1;
      const next = Math.max(
        0,
        Math.min(itemCountRef.current - 1, activeIndexRef.current + dir),
      );
      gestureConsumedRef.current = true;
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

  // Touch handlers: strictly ±1 video max, never stops halfway
  const onTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
    setIsDragging(true);
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || e.touches.length !== 1) return;
    const rawDy = e.touches[0].clientY - touchStartYRef.current;
    const height = containerRef.current?.clientHeight || 600;
    const idx = activeIndexRef.current;
    const count = itemCountRef.current;

    // Gentle resistance at top/bottom boundary
    const atTopEdge = idx === 0 && rawDy > 0;
    const atBottomEdge = idx >= count - 1 && rawDy < 0;
    const clamped = Math.max(-height * 0.9, Math.min(height * 0.9, rawDy));
    setDragOffsetPx(atTopEdge || atBottomEdge ? clamped * 0.22 : clamped);
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const startY = touchStartYRef.current;
      touchStartYRef.current = null;
      setIsDragging(false);

      if (startY === null || e.changedTouches.length === 0) {
        setDragOffsetPx(0);
        return;
      }
      const dy = e.changedTouches[0].clientY - startY;
      const dt = Math.max(1, Date.now() - touchStartTimeRef.current);
      const isSwipe = Math.abs(dy) > 65 || (Math.abs(dy) > 28 && dt < 220);

      setDragOffsetPx(0);
      if (isSwipe && !animLockRef.current) {
        stepTo(dy < 0 ? activeIndexRef.current + 1 : activeIndexRef.current - 1);
      }
    },
    [stepTo],
  );

  const trackStyle: React.CSSProperties = {
    transform: `translate3d(0, calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0)`,
    transition: isDragging
      ? 'none'
      : `transform ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
    willChange: 'transform',
  };

  return {
    containerRef,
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
