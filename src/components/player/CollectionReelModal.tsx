import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  ListPlus,
  MessageCircleMore,
  MoreHorizontal,
  Play,
  Send,
  X,
} from 'lucide-react';
import { isVideoUrl } from '../ui/MediaThumb';
import { ArtistAvatar } from '../ui/ArtistAvatar';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { formatCompactCount } from '../../lib/formatCount';
import { openShareVideoModal } from '../share/ShareVideoModal';
import {
  playVideoAutomatically,
  subscribeAudioUnlock,
} from '../../lib/videoAutoplay';
import { useFeedSnapObserver } from '../../hooks/useFeedSnapObserver';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { openReportContentModal } from '../report/ReportContentModal';

/**
 * Full-screen in-place vertical snap viewer for scrolling through Liked Videos
 * or Playlist tracks without ever leaving the current tab or jumping to the FYP.
 */
export function CollectionReelModal() {
  const {
    posts,
    artists,
    feedOverride,
    selectedPostId,
    setSelectedPostId,
    clearFeedOverride,
    hasInteraction,
    toggleInteraction,
    openComments,
    openAddToPlaylist,
    recordView,
  } = usePlazzaData();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoMutedRef = useRef(false);
  const activePostIdRef = useRef('');

  const items = feedOverride
    ? feedOverride.postIds
        .map((id) => posts.find((p) => p.id === id))
        .filter((p): p is (typeof posts)[number] => Boolean(p))
    : [];

  const artistMap = new Map(artists.map((a) => [a.id, a]));
  const activePostId = items[activeIndex]?.id ?? '';
  activePostIdRef.current = activePostId;

  const handleActiveIndexChange = useCallback((nextIndex: number) => {
    setActiveIndex(nextIndex);
    setIsPlaying(true);
  }, []);

  const handleSlideFullyHidden = useCallback((postId: string) => {
    const vid = videoRefs.current[postId];
    if (!vid) return;
    if (!vid.paused) vid.pause();
    vid.muted = true;
    if (vid.currentTime > 0.25) vid.currentTime = 0;
  }, []);

  const { containerRef, registerSlideRef, scrollToIndex } = useFeedSnapObserver({
    itemCount: items.length,
    activeIndex,
    onActiveIndexChange: handleActiveIndexChange,
    onSlideFullyHidden: handleSlideFullyHidden,
    resetKey: feedOverride?.title ?? '',
  });

  const didInitScrollRef = useRef(false);
  const countedWatchPostRef = useRef<string | null>(null);

  // Count 1 view after > 1 second of watching the active video in the collection reel
  useEffect(() => {
    if (!feedOverride || !activePostId || !isPlaying) {
      if (!feedOverride) countedWatchPostRef.current = null;
      return;
    }
    if (countedWatchPostRef.current === activePostId) return;
    const timer = window.setTimeout(() => {
      if (countedWatchPostRef.current !== activePostId) {
        countedWatchPostRef.current = activePostId;
        void recordView(activePostId);
      }
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [feedOverride, activePostId, isPlaying, recordView]);

  // Jump straight to the tapped video ONCE when opening the viewer (never re-snap to 0)
  useEffect(() => {
    if (!feedOverride) {
      didInitScrollRef.current = false;
      return;
    }
    if (didInitScrollRef.current || items.length === 0) return;
    didInitScrollRef.current = true;
    const targetIdx = selectedPostId
      ? Math.max(0, items.findIndex((p) => p.id === selectedPostId))
      : 0;
    setActiveIndex(targetIdx);
    setIsPlaying(true);
    window.requestAnimationFrame(() => {
      scrollToIndex(targetIdx, 'auto');
    });
    if (selectedPostId) setSelectedPostId(null);
  }, [feedOverride, selectedPostId, items, scrollToIndex, setSelectedPostId]);

  useEffect(() => {
    return subscribeAudioUnlock(() => {
      if (!autoMutedRef.current) return;
      const vid = videoRefs.current[activePostIdRef.current];
      if (vid && !vid.paused) {
        vid.volume = 1;
        vid.muted = false;
        autoMutedRef.current = false;
      }
    });
  }, []);

  // Only play the active video inside the viewer
  useEffect(() => {
    if (!feedOverride) return;
    Object.entries(videoRefs.current).forEach(([id, vid]) => {
      if (!vid) return;
      if (id !== activePostId) {
        if (!vid.paused) vid.pause();
        vid.muted = true;
      }
    });
    const activeVid = videoRefs.current[activePostId];
    if (!activeVid) return;
    if (isPlaying) {
      void playVideoAutomatically(activeVid, () => {
        autoMutedRef.current = true;
      }).then((unmuted) => {
        if (unmuted) autoMutedRef.current = false;
      });
    } else if (!activeVid.paused) {
      activeVid.pause();
    }
  }, [feedOverride, activePostId, isPlaying]);

  // Pause & cleanup on close
  useEffect(() => {
    if (feedOverride) return;
    Object.values(videoRefs.current).forEach((v) => {
      if (v) {
        v.pause();
        v.muted = true;
      }
    });
  }, [feedOverride]);

  if (!feedOverride || items.length === 0) return null;

  const handleClose = () => {
    Object.values(videoRefs.current).forEach((v) => {
      if (v) {
        v.pause();
        v.muted = true;
      }
    });
    clearFeedOverride();
  };

  return (
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#060607]">
      {/* Slim Header */}
      <header className="safe-pt pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 pb-3">
        <button
          type="button"
          onClick={handleClose}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#FF7A1A]/70 bg-black/75 px-3.5 py-1.5 text-[13px] font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4 text-[#FF9B4A]" />
          {feedOverride.title}
        </button>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close viewer"
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white hover:border-[#FF7A1A]/60"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* Native CSS scroll-snap vertical reel */}
      <div ref={containerRef} className="plazza-feed-scroll h-full w-full">
        {items.map((post, idx) => {
          const artist = artistMap.get(post.artist_id);
          const hasVideo = isVideoUrl(post.media_url);
          const isActive = idx === activeIndex;
          const dist = Math.abs(idx - activeIndex);
          const preload = dist <= 1 ? 'auto' : dist === 2 ? 'metadata' : 'none';
          const isLiked = hasInteraction('post', post.id, 'like');

          return (
            <section
              key={post.id}
              ref={(el) => registerSlideRef(post.id, idx, el)}
              className="plazza-feed-slide relative flex h-full w-full shrink-0 items-center justify-center overflow-hidden bg-[#060607]"
              onClick={() => {
                if (!hasVideo) return;
                const vid = videoRefs.current[post.id];
                if (autoMutedRef.current && vid) {
                  vid.volume = 1;
                  vid.muted = false;
                  autoMutedRef.current = false;
                  if (vid.paused) void vid.play().catch(() => {});
                  setIsPlaying(true);
                  return;
                }
                setIsPlaying((p) => !p);
              }}
            >
              <div className="relative h-full w-full overflow-hidden md:my-6 md:h-[calc(100%-48px)] md:w-auto md:aspect-[9/16] md:max-w-[440px] md:rounded-[22px] md:border md:border-white/[0.14]">
                {hasVideo ? (
                  <>
                    <video
                      src={post.media_url}
                      loop
                      playsInline
                      disablePictureInPicture
                      preload={preload}
                      muted={!isActive}
                      onLoadedData={(e) => {
                        if (isActive && isPlaying && e.currentTarget.paused) {
                          void playVideoAutomatically(e.currentTarget, () => {
                            autoMutedRef.current = true;
                          }).then((unmuted) => {
                            if (unmuted) autoMutedRef.current = false;
                          });
                        }
                      }}
                      onCanPlay={(e) => {
                        if (isActive && isPlaying && e.currentTarget.paused) {
                          void playVideoAutomatically(e.currentTarget, () => {
                            autoMutedRef.current = true;
                          }).then((unmuted) => {
                            if (unmuted) autoMutedRef.current = false;
                          });
                        }
                      }}
                      ref={(el) => {
                        if (el) videoRefs.current[post.id] = el;
                        else delete videoRefs.current[post.id];
                      }}
                      className="h-full w-full object-cover object-center [transform:translateZ(0)]"
                    />
                    {isActive && !isPlaying && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-black/75">
                          <Play className="h-7 w-7 translate-x-[1.5px] fill-white text-white" />
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <img
                    src={post.media_url}
                    alt={post.title}
                    className="h-full w-full object-cover object-center"
                  />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.5) 45%, rgba(9,9,11,0.92) 100%)',
                  }}
                />

                {/* Right Action Rail */}
                <div
                  className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => void toggleInteraction('post', post.id, 'like')}
                    aria-label={isLiked ? 'Unlike' : 'Like'}
                    className="flex flex-col items-center gap-1 active:scale-90"
                  >
                    <Heart
                      className={`h-[26px] w-[26px] ${
                        isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'text-white'
                      }`}
                      strokeWidth={1.9}
                    />
                    <span className="text-[11px] font-medium text-white">
                      {formatCompactCount(post.likes_count ?? 0)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openComments(post.id)}
                    aria-label="Comments"
                    className="flex flex-col items-center gap-1 active:scale-90"
                  >
                    <MessageCircleMore className="h-[25px] w-[25px] text-white" strokeWidth={1.9} />
                    <span className="text-[11px] font-medium text-white">
                      {post.comments_count ?? 0}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openAddToPlaylist(post.id)}
                    aria-label="Add to playlist"
                    className="flex flex-col items-center gap-1 active:scale-90"
                  >
                    <ListPlus className="h-[24px] w-[24px] text-white" strokeWidth={1.9} />
                  </button>

                  <button
                    type="button"
                    onClick={() => openShareVideoModal(post.id)}
                    aria-label="Share"
                    className="flex flex-col items-center gap-1 active:scale-90"
                  >
                    <Send className="h-[22px] w-[22px] text-white" strokeWidth={1.9} />
                  </button>

                  <button
                    type="button"
                    onClick={() => openReportContentModal(post.id)}
                    aria-label="More options"
                    className="flex flex-col items-center gap-1 active:scale-90"
                  >
                    <MoreHorizontal className="h-[22px] w-[22px] text-white" strokeWidth={2} />
                  </button>
                </div>

                {/* Bottom Creator Info */}
                <div
                  className="absolute inset-x-4 bottom-5 z-10 flex flex-col gap-1.5 pr-14"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2.5">
                    <ArtistAvatar
                      src={artist?.avatar_url || post.media_url}
                      alt={artist?.full_name || 'Artist'}
                      size={38}
                      ring
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-display truncate text-[15px] font-bold text-white">
                          {artist?.full_name || 'PLAZZA Artist'}
                        </span>
                        {artist?.verified && <VerifiedBadge className="h-[14px] w-[14px]" />}
                      </div>
                      <p className="truncate text-[12px] text-[#C8C8D0]">
                        {artist?.handle || '@plazza'}
                      </p>
                    </div>
                  </div>
                  <p className="truncate text-[13px] font-medium text-white">
                    {post.title}
                  </p>
                  {post.subtitle && (
                    <p className="truncate text-[12px] text-[#D4D4DC]">
                      {post.subtitle}
                    </p>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
