import { useCallback, useEffect, useRef } from 'react';

interface UseFeedSnapObserverOptions {
  itemCount: number;
  activeIndex: number;
  onActiveIndexChange: (nextIndex: number) => void;
  onSlideFullyHidden?: (postId: string) => void;
  resetKey?: string;
}

/**
 * Native CSS scroll-snap companion hook driven by a single IntersectionObserver.
 * - Zero wheel/touch hijacking: preserves native compositor-thread scrolling & momentum.
 * - Zero continuous scroll listeners or forced layout reads.
 * - Detects active slide at >= 0.6 visibility and notifies when a slide is completely
 *   offscreen (ratio === 0) so video state can be reset without visible flashes.
 */
export function useFeedSnapObserver({
  itemCount,
  activeIndex,
  onActiveIndexChange,
  onSlideFullyHidden,
  resetKey,
}: UseFeedSnapObserverOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const slideElsRef = useRef<Map<string, HTMLElement>>(new Map());
  const activeIndexRef = useRef(activeIndex);
  const itemCountRef = useRef(itemCount);
  const onActiveChangeRef = useRef(onActiveIndexChange);
  const onHiddenRef = useRef(onSlideFullyHidden);

  activeIndexRef.current = activeIndex;
  itemCountRef.current = itemCount;
  onActiveChangeRef.current = onActiveIndexChange;
  onHiddenRef.current = onSlideFullyHidden;

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(el.dataset.feedIndex);
            if (!Number.isNaN(idx) && idx !== activeIndexRef.current) {
              activeIndexRef.current = idx;
              onActiveChangeRef.current(idx);
            }
          } else if (!entry.isIntersecting || entry.intersectionRatio === 0) {
            const postId = el.dataset.postId;
            if (postId) {
              onHiddenRef.current?.(postId);
            }
          }
        }
      },
      {
        root,
        threshold: [0, 0.6],
      },
    );

    observerRef.current = observer;

    // Observe any slides that registered before the observer was created
    slideElsRef.current.forEach((el) => {
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [resetKey, itemCount > 0]);

  const registerSlideRef = useCallback(
    (postId: string, index: number, el: HTMLElement | null) => {
      const map = slideElsRef.current;
      const observer = observerRef.current;
      const prev = map.get(postId);

      if (prev && prev !== el) {
        observer?.unobserve(prev);
        map.delete(postId);
      }

      if (el) {
        el.dataset.feedIndex = String(index);
        el.dataset.postId = postId;
        if (prev !== el) {
          map.set(postId, el);
          observer?.observe(el);
        }
      }
    },
    [],
  );

  const scrollToIndex = useCallback(
    (targetIndex: number, behavior: ScrollBehavior = 'smooth') => {
      const root = containerRef.current;
      const count = itemCountRef.current;
      if (!root || count <= 0) return;
      const clamped = Math.max(0, Math.min(count - 1, targetIndex));
      const height = root.clientHeight;
      if (height <= 0) return;
      root.scrollTo({
        top: clamped * height,
        behavior,
      });
    },
    [],
  );

  return {
    containerRef,
    registerSlideRef,
    scrollToIndex,
  };
}
