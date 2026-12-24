import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Flame, Radio, Search, Sparkles } from 'lucide-react';
import type { TabId } from '../types/plazza';
import { PlazzaLogo } from '../components/ui/PlazzaLogo';
import {
  MobileFeedCard,
  type MobileFeedItem,
} from '../components/discover/MobileFeedCard';
import {
  playVideoAutomatically,
  subscribeAudioUnlock,
} from '../lib/videoAutoplay';
import { useFeedSnapObserver } from '../hooks/useFeedSnapObserver';
import { usePlazzaData } from '../context/PlazzaDataContext';
import { formatCompactCount } from '../lib/formatCount';

interface DiscoverPageProps {
  onNavigate: (tab: TabId) => void;
}

type FeedMode = 'discover' | 'following';
type DiscoverCategory = 'for-you' | 'trending' | 'new-releases';

export function DiscoverPage({ onNavigate }: DiscoverPageProps) {
  const {
    user,
    posts: dbPosts,
    artists: dbArtists,
    selectedPostId,
    setSelectedPostId,
    setViewingArtistId,
    hasMorePosts,
    loadMorePosts,
    hasInteraction,
    toggleInteraction,
    openComments,
    openAddToPlaylist,
    openNotifications,
    unreadNotificationsCount,
    recordShare,
    recordView,
    deletePost,
    refreshCatalog,
  } = usePlazzaData();

  const [feedMode, setFeedMode] = useState<FeedMode>('discover');
  const [discoverCategory, setDiscoverCategory] =
    useState<DiscoverCategory>('for-you');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playerCollapsed, setPlayerCollapsed] = useState(false);
  const [shareToast, setShareToast] = useState(false);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoMutedRef = useRef(false);
  const activeItemIdRef = useRef('');
  const displayedLengthRef = useRef(0);
  const shareTimerRef = useRef<number | null>(null);

  const userId = user?.id ?? null;

  const baseItems = useMemo<MobileFeedItem[]>(() => {
    const artistMap = new Map(dbArtists.map((a) => [a.id, a]));
    const seenIds = new Set<string>();
    const out: MobileFeedItem[] = [];

    for (const p of dbPosts) {
      if (p.status !== 'published') continue;
      if (seenIds.has(p.id)) continue;
      seenIds.add(p.id);
      const artist = artistMap.get(p.artist_id);
      const isSeeded = p.likes_label !== '0';
      out.push({
        id: p.id,
        artistId: p.artist_id,
        artistName: artist?.full_name ?? 'PLAZZA Artist',
        handle: artist?.handle ?? '@plazza',
        verified: artist?.verified ?? false,
        avatarUrl: artist?.avatar_url ?? p.mobile_media_url,
        mediaUrl: p.mobile_media_url || p.media_url,
        captionLine1: p.caption_line_1 || p.title,
        captionLine2: p.caption_line_2 || p.subtitle,
        tags: Array.isArray(p.tags) ? p.tags : [],
        songLinks: Array.isArray(p.song_links) ? p.song_links : [],
        trackTitle: p.track_title || p.title,
        likes:
          typeof p.likes_count === 'number' && (p.likes_count > 0 || !isSeeded)
            ? formatCompactCount(p.likes_count)
            : p.likes_label,
        comments:
          typeof p.comments_count === 'number' && (p.comments_count > 0 || !isSeeded)
            ? formatCompactCount(p.comments_count)
            : p.comments_label,
        shares:
          typeof p.shares_count === 'number' && (p.shares_count > 0 || !isSeeded)
            ? formatCompactCount(p.shares_count)
            : p.shares_label,
        isOwnPost: Boolean(
          userId && (p.artist_id === userId || p.owner_user_id === userId),
        ),
      });
    }
    return out;
  }, [dbPosts, dbArtists, userId]);

  const displayedItems = useMemo(() => {
    if (feedMode === 'following') {
      return baseItems.filter((item) =>
        hasInteraction('artist', item.artistId, 'follow'),
      );
    }
    if (discoverCategory === 'trending') {
      return [...baseItems].sort((a, b) => {
        const numA = parseInt(a.likes.replace(/[^0-9]/g, ''), 10) || 0;
        const numB = parseInt(b.likes.replace(/[^0-9]/g, ''), 10) || 0;
        return numB - numA;
      });
    }
    if (discoverCategory === 'new-releases') {
      return [...baseItems].sort((a, b) => {
        const aNew = a.tags.some((t) => /new release/i.test(t.label)) ? 1 : 0;
        const bNew = b.tags.some((t) => /new release/i.test(t.label)) ? 1 : 0;
        return bNew - aNew;
      });
    }
    return baseItems;
  }, [baseItems, feedMode, discoverCategory, hasInteraction]);

  displayedLengthRef.current = displayedItems.length;
  const activeItemId = displayedItems[activeIndex]?.id ?? '';
  activeItemIdRef.current = activeItemId;

  const handleActiveIndexChange = useCallback((nextIndex: number) => {
    setActiveIndex(nextIndex);
    setIsPlaying(true);
  }, []);

  // Only reset video playback time when completely offscreen (zero visible flash)
  const handleSlideFullyHidden = useCallback((postId: string) => {
    const video = videoRefs.current[postId];
    if (!video) return;
    if (!video.paused) video.pause();
    video.muted = true;
    if (video.currentTime > 0.25) {
      video.currentTime = 0;
    }
  }, []);

  const feedResetKey = `${feedMode}-${discoverCategory}`;

  const { containerRef, registerSlideRef, scrollToIndex } = useFeedSnapObserver({
    itemCount: displayedItems.length,
    activeIndex,
    onActiveIndexChange: handleActiveIndexChange,
    onSlideFullyHidden: handleSlideFullyHidden,
    resetKey: feedResetKey,
  });

  // Unmute automatically on the first user gesture if the browser forced muted autoplay
  useEffect(() => {
    return subscribeAudioUnlock(() => {
      if (!autoMutedRef.current) return;
      const vid = videoRefs.current[activeItemIdRef.current];
      if (vid && !vid.paused) {
        vid.volume = 1;
        vid.muted = false;
        autoMutedRef.current = false;
      }
    });
  }, []);

  // Strictly play audio for the single active video only
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, video]) => {
      if (!video) return;
      if (id !== activeItemId) {
        if (!video.paused) video.pause();
        video.muted = true;
      }
    });
    if (!activeItemId) return;
    const activeVideo = videoRefs.current[activeItemId];
    if (!activeVideo) return;
    if (isPlaying) {
      void playVideoAutomatically(activeVideo, () => {
        autoMutedRef.current = true;
      }).then((unmuted) => {
        if (unmuted) autoMutedRef.current = false;
      });
    } else if (!activeVideo.paused) {
      activeVideo.pause();
    }
  }, [activeItemId, isPlaying]);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      Object.values(videoRefs.current).forEach((v) => {
        if (v) {
          v.pause();
          v.muted = true;
        }
      });
    };
  }, []);

  // Jump to selectedPostId when opened from Search / Explore / Profile
  useEffect(() => {
    if (!selectedPostId || displayedItems.length === 0) return;
    const idx = displayedItems.findIndex((i) => i.id === selectedPostId);
    if (idx !== -1) {
      scrollToIndex(idx, 'auto');
      setActiveIndex(idx);
      setIsPlaying(true);
      setSelectedPostId(null);
    }
  }, [selectedPostId, displayedItems, setSelectedPostId, scrollToIndex]);

  useEffect(() => {
    if (
      feedMode === 'discover' &&
      hasMorePosts &&
      displayedItems.length > 0 &&
      activeIndex >= displayedItems.length - 2
    ) {
      void loadMorePosts();
    }
  }, [activeIndex, displayedItems.length, hasMorePosts, feedMode, loadMorePosts]);

  const handleVideoRef = useCallback((postId: string, el: HTMLVideoElement | null) => {
    if (el) {
      videoRefs.current[postId] = el;
    } else {
      delete videoRefs.current[postId];
    }
  }, []);

  const handleVideoReady = useCallback((_postId: string, video: HTMLVideoElement) => {
    void playVideoAutomatically(video, () => {
      autoMutedRef.current = true;
    }).then((unmuted) => {
      if (unmuted) autoMutedRef.current = false;
    });
  }, []);

  const handleToggleVideoPlay = useCallback((postId: string, hasVideo: boolean) => {
    if (!hasVideo) return;
    const vid = videoRefs.current[postId];
    if (autoMutedRef.current && vid) {
      vid.volume = 1;
      vid.muted = false;
      autoMutedRef.current = false;
      if (vid.paused) void vid.play().catch(() => {});
      setIsPlaying(true);
      return;
    }
    setIsPlaying((p) => !p);
  }, []);

  const handleTogglePlayButton = useCallback(() => {
    setIsPlaying((p) => !p);
  }, []);

  const handleTogglePlayerCollapse = useCallback(() => {
    setPlayerCollapsed((c) => !c);
  }, []);

  const handleToggleLike = useCallback(
    (postId: string) => {
      void toggleInteraction('post', postId, 'like');
    },
    [toggleInteraction],
  );

  const handleToggleFollow = useCallback(
    (artistId: string) => {
      void toggleInteraction('artist', artistId, 'follow');
    },
    [toggleInteraction],
  );

  const handleOpenComments = useCallback(
    (postId: string) => {
      openComments(postId);
    },
    [openComments],
  );

  const handleAddToPlaylist = useCallback(
    (postId: string) => {
      openAddToPlaylist(postId);
    },
    [openAddToPlaylist],
  );

  const handleDeletePost = useCallback(
    (item: MobileFeedItem) => {
      if (!window.confirm('Delete this video? This cannot be undone.')) return;
      void deletePost(item.id, item.mediaUrl)
        .then(() => {
          setActiveIndex((prev) =>
            Math.max(0, Math.min(prev, displayedLengthRef.current - 2)),
          );
          setIsPlaying(true);
        })
        .catch(() => {
          // ignore
        });
    },
    [deletePost],
  );

  const handleShare = useCallback(
    (postId: string) => {
      void recordShare(postId);
      setShareToast(true);
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => setShareToast(false), 1800);
    },
    [recordShare],
  );

  const handleRecordView = useCallback(
    (postId: string) => {
      void recordView(postId);
    },
    [recordView],
  );

  const openCreator = useCallback(
    (artistId: string) => {
      setViewingArtistId(artistId);
      onNavigate('profile');
    },
    [setViewingArtistId, onNavigate],
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#09090B]">
      {/* Top Overlay Navigation Bar + Discovery Category Pills */}
      <header className="safe-pt pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col">
        <div className="flex items-center justify-between px-4 pb-2">
          <div className="pointer-events-auto flex items-center gap-3">
            <PlazzaLogo className="h-[28px] w-[28px]" />
            <div className="flex items-center gap-5 pl-1">
              <button
                type="button"
                onClick={() => {
                  setFeedMode('discover');
                  setActiveIndex(0);
                  setIsPlaying(true);
                  scrollToIndex(0, 'auto');
                  void refreshCatalog();
                }}
                className={`relative pb-1.5 pt-0.5 text-[15px] tracking-[-0.01em] transition-colors duration-200 ${
                  feedMode === 'discover'
                    ? 'font-bold text-white'
                    : 'font-medium text-[#D4D4DC]/85 hover:text-white'
                }`}
              >
                <span>Discover</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#FF7A1A] transition-all duration-200 ${
                    feedMode === 'discover'
                      ? 'scale-x-100 opacity-100'
                      : 'scale-x-0 opacity-0'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  setFeedMode('following');
                  setActiveIndex(0);
                  setIsPlaying(true);
                  scrollToIndex(0, 'auto');
                }}
                className={`relative pb-1.5 pt-0.5 text-[15px] tracking-[-0.01em] transition-colors duration-200 ${
                  feedMode === 'following'
                    ? 'font-bold text-white'
                    : 'font-medium text-[#E5E5EA]/90 hover:text-white'
                }`}
              >
                <span>Following</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-[#FF7A1A] transition-all duration-200 ${
                    feedMode === 'following'
                      ? 'scale-x-100 opacity-100'
                      : 'scale-x-0 opacity-0'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="inline-flex items-center gap-1.5 pb-1.5 pt-0.5 text-[15px] font-medium tracking-[-0.01em] text-[#E5E5EA]/90 transition-all duration-200 ease-out hover:text-white active:scale-95"
              >
                <Radio className="h-[15px] w-[15px]" strokeWidth={2} />
                <span>Live</span>
              </button>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-4">
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative text-white/95 transition-opacity hover:opacity-80 active:scale-95"
            >
              <Bell className="h-[22px] w-[22px]" strokeWidth={1.9} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-[1px] -top-[1px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              aria-label="Search music"
              className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
            >
              <Search className="h-[22px] w-[22px]" strokeWidth={1.9} />
            </button>
          </div>
        </div>

        {/* Discovery Category Pills */}
        <div className="no-scrollbar pointer-events-auto flex items-center gap-2 overflow-x-auto px-4 pb-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setFeedMode('discover');
              setDiscoverCategory('for-you');
              setActiveIndex(0);
              setIsPlaying(true);
              scrollToIndex(0, 'auto');
            }}
            className={`shrink-0 rounded-full border px-3.5 py-[7px] text-[12px] leading-none transition-all duration-200 active:scale-95 ${
              feedMode === 'discover' && discoverCategory === 'for-you'
                ? 'border-[#FF7A1A] bg-[#FF7A1A]/35 font-semibold text-white shadow-[0_0_12px_rgba(255,107,26,0.22)]'
                : 'border-white/[0.16] bg-[#141418]/70 font-medium text-[#F0F0F4] backdrop-blur-md hover:border-white/30'
            }`}
          >
            For You
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedMode('discover');
              setDiscoverCategory('trending');
              setActiveIndex(0);
              setIsPlaying(true);
              scrollToIndex(0, 'auto');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-[7px] text-[12px] leading-none transition-all duration-200 active:scale-95 ${
              feedMode === 'discover' && discoverCategory === 'trending'
                ? 'border-[#FF7A1A] bg-[#FF7A1A]/35 font-semibold text-white shadow-[0_0_12px_rgba(255,107,26,0.22)]'
                : 'border-white/[0.16] bg-[#141418]/70 font-medium text-[#F0F0F4] backdrop-blur-md hover:border-white/30'
            }`}
          >
            <Flame className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Trending</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedMode('discover');
              setDiscoverCategory('new-releases');
              setActiveIndex(0);
              setIsPlaying(true);
              scrollToIndex(0, 'auto');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-[7px] text-[12px] leading-none transition-all duration-200 active:scale-95 ${
              feedMode === 'discover' && discoverCategory === 'new-releases'
                ? 'border-[#FF7A1A] bg-[#FF7A1A]/35 font-semibold text-white shadow-[0_0_12px_rgba(255,107,26,0.22)]'
                : 'border-white/[0.16] bg-[#141418]/70 font-medium text-[#F0F0F4] backdrop-blur-md hover:border-white/30'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            <span>New Releases</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.16] bg-[#141418]/70 px-3 py-[7px] text-[12px] font-medium leading-none text-[#F0F0F4] backdrop-blur-md transition-all duration-200 hover:border-white/30 active:scale-95"
          >
            <Radio className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Live</span>
          </button>
        </div>
      </header>

      {displayedItems.length === 0 ? (
        <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
          <p className="font-display text-[19px] font-bold text-white">
            {feedMode === 'following'
              ? 'Your Following feed is empty'
              : 'Loading feed...'}
          </p>
          <p className="mt-2 text-[13px] text-[#A4A4AE]">
            {feedMode === 'following'
              ? 'Follow creators in Discover or Explore to see their published videos here.'
              : 'Pulling the latest published videos from PLAZZA Music.'}
          </p>
          {feedMode === 'following' && (
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="mt-4 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-5 py-2 text-[13px] font-semibold text-white"
            >
              Explore Creators
            </button>
          )}
        </div>
      ) : (
        /* Native CSS scroll-snap vertical feed with IntersectionObserver detection */
        <div
          key={feedResetKey}
          ref={containerRef}
          className="plazza-feed-scroll plazza-feed-switch h-full w-full"
        >
          {displayedItems.map((item, idx) => {
            const dist = Math.abs(idx - activeIndex);
            const preload = dist <= 1 ? 'auto' : dist === 2 ? 'metadata' : 'none';
            const isActive = idx === activeIndex;

            return (
              <MobileFeedCard
                key={item.id}
                item={item}
                index={idx}
                isActive={isActive}
                isPlaying={isActive && isPlaying}
                preload={preload}
                isLiked={hasInteraction('post', item.id, 'like')}
                isFollowed={hasInteraction('artist', item.artistId, 'follow')}
                onSlideRef={registerSlideRef}
                onVideoRef={handleVideoRef}
                onToggleVideoPlay={handleToggleVideoPlay}
                onTogglePlayButton={handleTogglePlayButton}
                playerCollapsed={playerCollapsed}
                onTogglePlayerCollapse={handleTogglePlayerCollapse}
                onToggleLike={handleToggleLike}
                onToggleFollow={handleToggleFollow}
                onOpenComments={handleOpenComments}
                onAddToPlaylist={handleAddToPlaylist}
                onShare={handleShare}
                onDelete={handleDeletePost}
                onOpenCreator={openCreator}
                onVideoReady={handleVideoReady}
                onRecordView={handleRecordView}
                onPrevSlide={
                  idx > 0
                    ? () => scrollToIndex(idx - 1, 'smooth')
                    : undefined
                }
                onNextSlide={
                  idx < displayedItems.length - 1
                    ? () => scrollToIndex(idx + 1, 'smooth')
                    : undefined
                }
              />
            );
          })}
        </div>
      )}

      {shareToast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#FF7A1A]/60 bg-[#141418]/95 px-4 py-1.5 text-[12px] font-medium text-[#FFC091]">
          Link copied!
        </div>
      )}
    </div>
  );
}
