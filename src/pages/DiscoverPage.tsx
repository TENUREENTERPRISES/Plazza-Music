import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Heart,
  MessageCircleMore,
  MoreHorizontal,
  Music2,
  Play,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { TabId } from '../types/plazza';
import { PlazzaLogo } from '../components/ui/PlazzaLogo';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { AudioPlayerBar } from '../components/ui/AudioPlayerBar';
import { isVideoUrl } from '../components/ui/MediaThumb';
import {
  playVideoAutomatically,
  subscribeAudioUnlock,
} from '../lib/videoAutoplay';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface DiscoverPageProps {
  onNavigate: (tab: TabId) => void;
}

type FeedMode = 'discover' | 'following';

interface MobileFeedItem {
  id: string;
  artistId: string;
  artistName: string;
  handle: string;
  verified: boolean;
  avatarUrl: string;
  mediaUrl: string;
  captionLine1: string;
  captionLine2: string;
  tags: { label: string; variant: 'music' | 'dot' | 'featured' }[];
  trackTitle: string;
  likes: string;
  comments: string;
  shares: string;
}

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
    recordShare,
    deletePost,
    refreshCatalog,
  } = usePlazzaData();

  const [feedMode, setFeedMode] = useState<FeedMode>('discover');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [shareToast, setShareToast] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoMutedRef = useRef(false);
  const activeItemIdRef = useRef('');
  const activeIndexRef = useRef(0);
  const wheelLockRef = useRef(false);
  const scrollAnimTimerRef = useRef<number | null>(null);

  const artistMap = new Map(dbArtists.map((a) => [a.id, a]));
  const seenIds = new Set<string>();
  const displayedItems: MobileFeedItem[] = dbPosts
    .filter((p) => {
      if (p.status !== 'published') return false;
      if (seenIds.has(p.id)) return false;
      seenIds.add(p.id);
      if (feedMode === 'following') {
        return hasInteraction('artist', p.artist_id, 'follow');
      }
      return true;
    })
    .map((p) => {
      const artist = artistMap.get(p.artist_id);
      const isSeeded = p.likes_label !== '0';
      return {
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
        trackTitle: p.track_title || p.title,
        likes:
          typeof p.likes_count === 'number' && (p.likes_count > 0 || !isSeeded)
            ? String(p.likes_count)
            : p.likes_label,
        comments:
          typeof p.comments_count === 'number' && (p.comments_count > 0 || !isSeeded)
            ? String(p.comments_count)
            : p.comments_label,
        shares:
          typeof p.shares_count === 'number' && (p.shares_count > 0 || !isSeeded)
            ? String(p.shares_count)
            : p.shares_label,
      };
    });

  const activeItemId = displayedItems[activeIndex]?.id ?? '';
  activeItemIdRef.current = activeItemId;
  activeIndexRef.current = activeIndex;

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
        video.currentTime = 0;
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
    if (idx !== -1 && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: idx * scrollRef.current.clientHeight,
        behavior: 'auto',
      });
      setActiveIndex(idx);
      setIsPlaying(true);
      setSelectedPostId(null);
    }
  }, [selectedPostId, displayedItems, setSelectedPostId]);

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

  const scrollToIndex = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el || displayedItems.length === 0) return;
    const clamped = Math.max(0, Math.min(displayedItems.length - 1, index));
    if (scrollAnimTimerRef.current !== null) {
      window.clearTimeout(scrollAnimTimerRef.current);
    }
    wheelLockRef.current = true;
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
    setIsPlaying(true);
    el.scrollTo({ top: clamped * el.clientHeight, behavior });
    scrollAnimTimerRef.current = window.setTimeout(() => {
      wheelLockRef.current = false;
      scrollAnimTimerRef.current = null;
    }, behavior === 'smooth' ? 520 : 120);
  };

  // Ensure mouse wheel / trackpad scrolls strictly one video at a time
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      if (wheelLockRef.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const next = Math.max(
        0,
        Math.min(displayedItems.length - 1, activeIndexRef.current + dir),
      );
      if (next !== activeIndexRef.current) {
        scrollToIndex(next, 'smooth');
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [displayedItems.length]);

  useEffect(() => {
    return () => {
      if (scrollAnimTimerRef.current !== null) {
        window.clearTimeout(scrollAnimTimerRef.current);
      }
    };
  }, []);

  const handleScroll = () => {
    if (wheelLockRef.current) return;
    const el = scrollRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < displayedItems.length) {
      setActiveIndex(idx);
      setIsPlaying(true);
    }
  };

  const handleDeletePost = async (item: MobileFeedItem) => {
    if (!window.confirm('Delete this video? This cannot be undone.')) return;
    try {
      await deletePost(item.id, item.mediaUrl);
      setActiveIndex((prev) => Math.max(0, Math.min(prev, displayedItems.length - 2)));
      setIsPlaying(true);
    } catch {
      // ignore
    }
  };

  const handleShare = (postId: string) => {
    void recordShare(postId);
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 1800);
  };

  const openCreator = (artistId: string) => {
    setViewingArtistId(artistId);
    onNavigate('profile');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#09090B]">
      {/* Top Overlay Navigation Bar */}
      <header className="safe-pt pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pb-3">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <PlazzaLogo className="h-[26px] w-[26px]" />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setFeedMode('discover');
                setActiveIndex(0);
                setIsPlaying(true);
                scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                void refreshCatalog();
              }}
              className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-all ${
                feedMode === 'discover'
                  ? 'border border-[#FF7A1A]/70 bg-[#FF7A1A]/20 text-white shadow-[0_0_12px_rgba(255,107,26,0.28)]'
                  : 'text-[#D4D4DC] hover:text-white'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedMode('following');
                setActiveIndex(0);
                setIsPlaying(true);
                scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className={`rounded-full px-2.5 py-1 text-[13px] font-medium transition-all ${
                feedMode === 'following'
                  ? 'border border-[#FF7A1A]/70 bg-[#FF7A1A]/20 text-white shadow-[0_0_12px_rgba(255,107,26,0.28)]'
                  : 'text-[#E5E5EA]/90 hover:text-white'
              }`}
            >
              Following
            </button>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-3.5">
          <button
            type="button"
            aria-label="Notifications"
            className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            aria-label="Search music"
            className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Search className="h-[21px] w-[21px]" strokeWidth={1.9} />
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
        /* Full-bleed vertical snap feed */
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
        >
          {displayedItems.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            const isLiked = hasInteraction('post', item.id, 'like');
            const isFollowed = hasInteraction('artist', item.artistId, 'follow');
            const isOwnPost = Boolean(
              user &&
                (item.artistId === user.id ||
                  dbPosts.find((p) => p.id === item.id)?.owner_user_id === user.id),
            );
            const hasVideo = isVideoUrl(item.mediaUrl);

            return (
              <section
                key={item.id}
                className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden"
                onClick={() => {
                  if (!hasVideo) return;
                  const vid = videoRefs.current[item.id];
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
                {hasVideo ? (
                  <>
                    <video
                      src={item.mediaUrl}
                      loop
                      playsInline
                      preload={Math.abs(idx - activeIndex) <= 1 ? 'auto' : 'metadata'}
                      muted={!isCurrent}
                      onCanPlay={(e) => {
                        if (isCurrent && isPlaying && e.currentTarget.paused) {
                          void playVideoAutomatically(e.currentTarget, () => {
                            autoMutedRef.current = true;
                          }).then((unmuted) => {
                            if (unmuted) autoMutedRef.current = false;
                          });
                        }
                      }}
                      ref={(el) => {
                        videoRefs.current[item.id] = el;
                      }}
                      className="absolute inset-0 h-full w-full object-cover object-center [transform:translateZ(0)]"
                    />
                    {isCurrent && !isPlaying && (
                      <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-black/60 backdrop-blur-md">
                          <Play className="h-7 w-7 translate-x-[1.5px] fill-white text-white" />
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <img
                    src={item.mediaUrl}
                    alt={`${item.artistName} - ${item.trackTitle}`}
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                )}

                {/* Top Vignette Gradient */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-28"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0.78) 0%, rgba(9,9,11,0.28) 55%, rgba(9,9,11,0) 100%)',
                  }}
                />

                {/* Bottom Vignette Gradient */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.42) 38%, rgba(9,9,11,0.88) 78%, rgba(9,9,11,0.97) 100%)',
                  }}
                />

                {/* Right Floating Action Rail */}
                <div
                  className="absolute bottom-[132px] right-3 z-20 flex flex-col items-center gap-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => void toggleInteraction('post', item.id, 'like')}
                    aria-label={isLiked ? 'Unlike' : 'Like'}
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <Heart
                      className={`h-[26px] w-[26px] drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] ${
                        isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'text-white'
                      }`}
                      strokeWidth={1.9}
                    />
                    <span className="text-[11.5px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                      {item.likes}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openComments(item.id)}
                    aria-label="Comments"
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <MessageCircleMore
                      className="h-[25px] w-[25px] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                      strokeWidth={1.9}
                    />
                    <span className="text-[11.5px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                      {item.comments}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShare(item.id)}
                    aria-label="Share"
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <Send
                      className="h-[23px] w-[23px] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                      strokeWidth={1.9}
                    />
                    <span className="text-[11.5px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                      {item.shares}
                    </span>
                  </button>

                  {isOwnPost && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(item)}
                      aria-label="Delete video"
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-red-400/40 bg-black/55 text-red-400 backdrop-blur-sm transition-transform active:scale-90"
                    >
                      <Trash2 className="h-[17px] w-[17px]" strokeWidth={2} />
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="More options"
                    className="mt-0.5 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] transition-transform active:scale-90"
                  >
                    <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={2} />
                  </button>
                </div>

                {/* Bottom Left Artist Overlay + Tags + Audio Bar */}
                <div
                  className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2.5 px-3.5 pb-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2.5 pr-14">
                    <ArtistAvatar
                      src={item.avatarUrl}
                      alt={item.artistName}
                      size={42}
                      ring
                      onClick={() => openCreator(item.artistId)}
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openCreator(item.artistId)}
                        className="flex items-center gap-1 text-left"
                      >
                        <span className="font-display truncate text-[15px] font-bold leading-tight text-white">
                          {item.artistName}
                        </span>
                        {item.verified && <VerifiedBadge className="h-[14px] w-[14px]" />}
                      </button>
                      <p className="truncate text-[12px] leading-tight text-[#C8C8D0]">
                        {item.handle}
                      </p>
                    </div>
                    {!isOwnPost && (
                      <button
                        type="button"
                        onClick={() =>
                          void toggleInteraction('artist', item.artistId, 'follow')
                        }
                        className={`ml-1 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all active:scale-95 ${
                          isFollowed
                            ? 'border border-white/25 bg-white/15 text-white'
                            : 'border border-[#FF7A1A]/85 bg-[#FF7A1A]/15 text-[#FFB076] hover:bg-[#FF7A1A]/25'
                        }`}
                      >
                        {isFollowed ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>

                  <div className="pr-14 text-[13px] leading-[1.35] text-[#F4F4F6]">
                    <p className="font-medium">{item.captionLine1}</p>
                    <p className="text-[#E5E5EA]/90">{item.captionLine2}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pr-12">
                    {item.tags.map((tag) => {
                      if (tag.variant === 'featured') {
                        return (
                          <span
                            key={tag.label}
                            className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/75 bg-[#FF7A1A]/16 px-2.5 py-[3px] text-[11px] font-medium text-[#FFC091] backdrop-blur-sm"
                          >
                            <Sparkles className="h-2.5 w-2.5 fill-[#FF7A1A] text-[#FF7A1A]" />
                            {tag.label}
                          </span>
                        );
                      }
                      if (tag.variant === 'dot') {
                        return (
                          <span
                            key={tag.label}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-[3px] text-[11px] font-medium text-[#F0F0F4] backdrop-blur-sm"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            {tag.label}
                          </span>
                        );
                      }
                      return (
                        <span
                          key={tag.label}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/45 px-2.5 py-[3px] text-[11px] font-medium text-[#F0F0F4] backdrop-blur-sm"
                        >
                          <Music2 className="h-2.5 w-2.5" strokeWidth={2.2} />
                          {tag.label}
                        </span>
                      );
                    })}
                  </div>

                  <AudioPlayerBar
                    title={item.trackTitle}
                    artist={item.artistName}
                    isPlaying={isCurrent && isPlaying}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                  />
                </div>
              </section>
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
