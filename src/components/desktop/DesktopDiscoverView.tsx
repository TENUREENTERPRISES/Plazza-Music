import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Forward,
  Heart,
  MessageCircleMore,
  Music2,
  Play,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { PlazzaLogo } from '../ui/PlazzaLogo';
import { isVideoUrl } from '../ui/MediaThumb';
import {
  playVideoAutomatically,
  subscribeAudioUnlock,
} from '../../lib/videoAutoplay';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface DesktopDiscoverViewProps {
  feedMode: 'for-you' | 'following';
  onOpenProfile: (artistId?: string) => void;
}

interface DesktopFeedPost {
  id: string;
  artistId: string;
  artistName: string;
  verified: boolean;
  subtitle: string;
  avatarUrl: string;
  mediaUrl: string;
  likes: string;
  comments: string;
  bookmarks: string;
  shares: string;
  tags: { label: string; variant: 'music' | 'dot' | 'featured' }[];
}

const FOR_YOU_POSTS: DesktopFeedPost[] = [
  {
    id: 'fy-kairo-live',
    artistId: 'kairo',
    artistName: 'Kairo',
    verified: true,
    subtitle: 'Midnight Drive – Live Performance',
    avatarUrl: '/images/kairo-discover.jpg',
    mediaUrl: '/images/kairo-desktop-live.jpg',
    likes: '24.6K',
    comments: '512',
    bookmarks: '3,480',
    shares: '112',
    tags: [
      { label: 'Live', variant: 'music' },
      { label: 'Acoustic', variant: 'dot' },
      { label: 'New Release', variant: 'featured' },
    ],
  },
  {
    id: 'fy-kairo-official',
    artistId: 'kairo',
    artistName: 'Kairo',
    verified: true,
    subtitle: '"Midnight Drive" — Official Video',
    avatarUrl: '/images/kairo-discover.jpg',
    mediaUrl: '/images/kairo-discover.jpg',
    likes: '41.2K',
    comments: '890',
    bookmarks: '6,120',
    shares: '348',
    tags: [
      { label: 'Music Video', variant: 'music' },
      { label: 'Pop', variant: 'dot' },
      { label: 'Trending', variant: 'featured' },
    ],
  },
  {
    id: 'fy-noah-london',
    artistId: 'noah-r',
    artistName: 'Noah Rivers',
    verified: true,
    subtitle: 'Falling Back – Live from London',
    avatarUrl: '/images/noah-featured.jpg',
    mediaUrl: '/images/live-concert.jpg',
    likes: '18.2K',
    comments: '394',
    bookmarks: '2,110',
    shares: '86',
    tags: [
      { label: 'Live', variant: 'music' },
      { label: 'Indie', variant: 'dot' },
      { label: 'Featured', variant: 'featured' },
    ],
  },
  {
    id: 'fy-sienna-studio',
    artistId: 'sienna',
    artistName: 'Sienna',
    verified: true,
    subtitle: 'Afterglow – Late Night Vocal Take',
    avatarUrl: '/images/sienna-portrait.jpg',
    mediaUrl: '/images/studio-mic.jpg',
    likes: '12.9K',
    comments: '281',
    bookmarks: '1,940',
    shares: '64',
    tags: [
      { label: 'Studio Take', variant: 'music' },
      { label: 'R&B', variant: 'dot' },
      { label: 'Preview', variant: 'featured' },
    ],
  },
  {
    id: 'fy-ella-session',
    artistId: 'ella-v',
    artistName: 'Ella V',
    verified: true,
    subtitle: 'Quiet Hours – Rooftop Dusk Session',
    avatarUrl: '/images/ella-portrait.jpg',
    mediaUrl: '/images/skyline-silhouette.jpg',
    likes: '9.4K',
    comments: '175',
    bookmarks: '1,280',
    shares: '49',
    tags: [
      { label: 'Acoustic', variant: 'music' },
      { label: 'Chill', variant: 'dot' },
      { label: 'New Release', variant: 'featured' },
    ],
  },
];

export function DesktopDiscoverView({
  feedMode,
  onOpenProfile,
}: DesktopDiscoverViewProps) {
  const {
    user,
    posts: dbPosts,
    artists: dbArtists,
    selectedPostId,
    setSelectedPostId,
    hasMorePosts,
    loadMorePosts,
    hasInteraction,
    toggleInteraction,
    openComments,
    recordShare,
    deletePost,
  } = usePlazzaData();

  const [shareToast, setShareToast] = useState(false);

  const artistMap = new Map(dbArtists.map((a) => [a.id, a]));
  const seenIds = new Set<string>();
  const livePosts: DesktopFeedPost[] = dbPosts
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
      const liveLikes =
        typeof p.likes_count === 'number' && (p.likes_count > 0 || !isSeeded)
          ? String(p.likes_count)
          : p.likes_label;
      const liveComments =
        typeof p.comments_count === 'number' && (p.comments_count > 0 || !isSeeded)
          ? String(p.comments_count)
          : p.comments_label;
      const liveBookmarks =
        typeof p.bookmarks_count === 'number' && (p.bookmarks_count > 0 || !isSeeded)
          ? String(p.bookmarks_count)
          : p.bookmarks_label;
      const liveShares =
        typeof p.shares_count === 'number' && (p.shares_count > 0 || !isSeeded)
          ? String(p.shares_count)
          : p.shares_label;
      return {
        id: p.id,
        artistId: p.artist_id,
        artistName: artist?.full_name ?? 'PLAZZA Artist',
        verified: artist?.verified ?? false,
        subtitle: p.subtitle || p.title,
        avatarUrl: artist?.avatar_url ?? p.mobile_media_url,
        mediaUrl: p.media_url,
        likes: liveLikes,
        comments: liveComments,
        bookmarks: liveBookmarks,
        shares: liveShares,
        tags: Array.isArray(p.tags) ? p.tags : [],
      };
    });

  const handleShare = (post: DesktopFeedPost) => {
    void recordShare(post.id);
    setShareToast(true);
    window.setTimeout(() => setShareToast(false), 1800);
  };

  const posts =
    dbPosts.length > 0
      ? livePosts
      : feedMode === 'following'
        ? []
        : FOR_YOU_POSTS;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoMutedRef = useRef(false);
  const activePostIdRef = useRef('');
  const activeIndexRef = useRef(0);
  const wheelLockRef = useRef(false);
  const scrollAnimTimerRef = useRef<number | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const activePostId = posts[activeIndex]?.id ?? '';
  activePostIdRef.current = activePostId;
  activeIndexRef.current = activeIndex;

  // Unmute automatically on the first user gesture if the browser forced muted autoplay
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

  // Jump directly to a post clicked from Search, Explore, or Profile
  useEffect(() => {
    if (!selectedPostId || posts.length === 0) return;
    const idx = posts.findIndex((p) => p.id === selectedPostId);
    if (idx !== -1 && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: idx * scrollRef.current.clientHeight,
        behavior: 'auto',
      });
      setActiveIndex(idx);
      setProgress(0);
      setIsPlaying(true);
      setSelectedPostId(null);
    }
  }, [selectedPostId, posts, setSelectedPostId]);

  // Trigger pagination when approaching the end of the feed
  useEffect(() => {
    if (
      feedMode === 'for-you' &&
      hasMorePosts &&
      posts.length > 0 &&
      activeIndex >= posts.length - 2
    ) {
      void loadMorePosts();
    }
  }, [activeIndex, posts.length, hasMorePosts, feedMode, loadMorePosts]);

  // Strictly enforce: ONLY the single currently active video plays.
  // Dependent only on primitive activePostId / isPlaying / isMuted to prevent re-render glitches.
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, video]) => {
      if (!video) return;
      if (id !== activePostId) {
        if (!video.paused) video.pause();
        video.muted = true;
        video.currentTime = 0;
      }
    });

    if (!activePostId) return;
    const activeVideo = videoRefs.current[activePostId];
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
  }, [activePostId, isPlaying]);

  // Pause & mute every video when leaving the feed view (e.g., switching tabs)
  useEffect(() => {
    return () => {
      Object.values(videoRefs.current).forEach((video) => {
        if (video) {
          video.pause();
          video.muted = true;
        }
      });
    };
  }, []);

  // Reset scroll to top when switching between For You / Following
  useEffect(() => {
    setActiveIndex(0);
    setProgress(0);
    setIsPlaying(true);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [feedMode]);

  // Only run fallback progress timer for static image cards (videos drive progress via onTimeUpdate)
  const activeMediaUrl = posts[activeIndex]?.mediaUrl ?? '';
  const isActiveVideo = isVideoUrl(activeMediaUrl);
  useEffect(() => {
    if (!isPlaying || isActiveVideo) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1.2));
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPlaying, isActiveVideo, activePostId]);

  const scrollToIndex = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el || posts.length === 0) return;
    const clamped = Math.max(0, Math.min(posts.length - 1, index));
    if (scrollAnimTimerRef.current !== null) {
      window.clearTimeout(scrollAnimTimerRef.current);
    }
    wheelLockRef.current = true;
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
    setIsPlaying(true);
    setProgress(0);
    el.scrollTo({ top: clamped * el.clientHeight, behavior });
    scrollAnimTimerRef.current = window.setTimeout(() => {
      wheelLockRef.current = false;
      scrollAnimTimerRef.current = null;
    }, behavior === 'smooth' ? 560 : 120);
  };

  // Intercept wheel / trackpad so a single flick always moves exactly one video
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
        Math.min(posts.length - 1, activeIndexRef.current + dir),
      );
      if (next !== activeIndexRef.current) {
        scrollToIndex(next, 'smooth');
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [posts.length]);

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
    if (idx !== activeIndex && idx >= 0 && idx < posts.length) {
      setActiveIndex(idx);
      setIsPlaying(true);
      setProgress(0);
    }
  };

  const handleDeletePost = async (post: DesktopFeedPost) => {
    if (!window.confirm('Delete this video? This cannot be undone.')) return;
    try {
      await deletePost(post.id, post.mediaUrl);
      setActiveIndex((prev) => Math.max(0, Math.min(prev, posts.length - 2)));
      setIsPlaying(true);
      setProgress(0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (feedMode === 'following' && posts.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
        <div className="max-w-[380px] rounded-[24px] border border-white/[0.1] bg-[#131317]/90 p-8 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
          <p className="font-display text-[20px] font-bold text-white">
            Your Following feed is empty
          </p>
          <p className="mt-2 text-[13px] text-[#A4A4AE]">
            {user
              ? 'Follow creators on For You or Explore to see all of their published videos here.'
              : 'Sign in and follow your favorite creators to build your Following feed.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* Vertical Snap-Scroll Feed Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain"
      >
        {posts.map((post, idx) => {
          const isCurrent = idx === activeIndex;
          const isLiked = hasInteraction('post', post.id, 'like');
          const isBookmarked = hasInteraction('post', post.id, 'bookmark');
          const isFollowed = hasInteraction('artist', post.artistId, 'follow');
          const isOwnPost = Boolean(
            user &&
              (post.artistId === user.id ||
                dbPosts.find((p) => p.id === post.id)?.owner_user_id === user.id),
          );
          const barWidth = isCurrent ? progress : 24;

          return (
            <section
              key={post.id}
              className="flex h-full w-full shrink-0 snap-start snap-always items-center justify-center px-8 py-6"
            >
              <div className="relative flex h-full max-h-[820px] items-end gap-5">
                {/* Vertical Concert Video Card */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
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
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setIsPlaying((p) => !p);
                    }
                  }}
                  aria-label={isPlaying ? 'Pause performance' : 'Play performance'}
                  className="relative h-full aspect-[9/16] max-w-[440px] cursor-pointer overflow-hidden rounded-[22px] border border-white/[0.14] bg-[#0B0B0D] shadow-[0_28px_90px_rgba(0,0,0,0.85),0_0_55px_rgba(255,107,26,0.14)] outline-none"
                >
                  {isVideoUrl(post.mediaUrl) ? (
                    <>
                      <video
                        src={post.mediaUrl}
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
                        onTimeUpdate={(e) => {
                          if (!isCurrent) return;
                          const vid = e.currentTarget;
                          if (vid.duration > 0) {
                            setProgress((vid.currentTime / vid.duration) * 100);
                          }
                        }}
                        ref={(el) => {
                          videoRefs.current[post.id] = el;
                        }}
                        className="h-full w-full object-cover object-center [transform:translateZ(0)]"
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
                      src={post.mediaUrl}
                      alt={`${post.artistName} — ${post.subtitle}`}
                      className="h-full w-full object-cover object-center transition-transform duration-700"
                    />
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.45) 45%, rgba(9,9,11,0.92) 100%)',
                    }}
                  />

                  {/* Bottom-left metadata & progress bar */}
                  <div className="absolute inset-x-4 bottom-3.5 z-10 flex flex-col gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProfile(post.artistId);
                        }}
                        className="flex items-center gap-1.5 text-left"
                      >
                        <span className="font-display text-[17px] font-bold leading-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] hover:text-[#FFB076]">
                          {post.artistName}
                        </span>
                        {post.verified && (
                          <VerifiedBadge className="h-[15px] w-[15px]" />
                        )}
                      </button>
                      <p className="mt-0.5 text-[13px] font-normal text-[#F0F0F4]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                        {post.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {post.tags.map((tag) => {
                        if (tag.variant === 'featured') {
                          return (
                            <span
                              key={tag.label}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#FF7A1A]/85 bg-black/45 px-3 py-[4px] text-[11.5px] font-medium text-[#FFD9BD] backdrop-blur-sm"
                            >
                              <Star className="h-3 w-3 fill-white text-white" strokeWidth={1.6} />
                              {tag.label}
                            </span>
                          );
                        }
                        if (tag.variant === 'dot') {
                          return (
                            <span
                              key={tag.label}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-[4px] text-[11.5px] font-medium text-[#F4F4F6] backdrop-blur-sm"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                              {tag.label}
                            </span>
                          );
                        }
                        return (
                          <span
                            key={tag.label}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-[4px] text-[11.5px] font-medium text-[#F4F4F6] backdrop-blur-sm"
                          >
                            <Music2 className="h-3 w-3" strokeWidth={2} />
                            {tag.label}
                          </span>
                        );
                      })}
                    </div>

                    {/* Sleek Horizontal Playback Progress Bar */}
                    <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/25">
                      <div className="flex h-full w-full items-center">
                        <div
                          className="h-full rounded-l-full bg-gradient-to-r from-[#FF6B1A] to-[#FF9B4A] transition-all duration-150"
                          style={{ width: `${Math.min(barWidth, 84)}%` }}
                        />
                        <div className="h-full w-[16%] rounded-r-full bg-white/90" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Floating Action Rail */}
                <div className="mb-3 flex flex-col items-center gap-4">
                  <div className="relative mb-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(post.artistId)}
                      aria-label={`Open ${post.artistName} profile`}
                      className="block h-[48px] w-[48px] overflow-hidden rounded-full border-[2px] border-white/90 bg-[#141418] shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-transform active:scale-95"
                    >
                      <img
                        src={post.avatarUrl}
                        alt={post.artistName}
                        className="h-full w-full object-cover object-top"
                      />
                    </button>
                    {(!user || post.artistId !== user.id) && (
                      <button
                        type="button"
                        onClick={() => void toggleInteraction('artist', post.artistId, 'follow')}
                        aria-label={isFollowed ? 'Following artist' : 'Follow artist'}
                        className={`absolute -bottom-2 left-1/2 flex h-[20px] w-[20px] -translate-x-1/2 items-center justify-center rounded-full border border-[#09090B] shadow-[0_0_10px_rgba(255,107,26,0.6)] transition-transform active:scale-90 ${
                          isFollowed ? 'bg-white text-[#09090B]' : 'bg-[#FF6B1A] text-white'
                        }`}
                      >
                        <Plus className="h-3 w-3" strokeWidth={2.8} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void toggleInteraction('post', post.id, 'like')}
                    aria-label={isLiked ? 'Unlike video' : 'Like video'}
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <Heart
                      className={`h-[26px] w-[26px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] ${
                        isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'fill-white text-white'
                      }`}
                      strokeWidth={1.6}
                    />
                    <span className="text-[11.5px] font-medium text-white">
                      {post.likes}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openComments(post.id)}
                    aria-label="Comments"
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <MessageCircleMore
                      className="h-[26px] w-[26px] fill-white text-[#09090B] drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
                      strokeWidth={1.8}
                    />
                    <span className="text-[11.5px] font-medium text-white">
                      {post.comments}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleInteraction('post', post.id, 'bookmark')}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Save video'}
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <Bookmark
                      className={`h-[25px] w-[25px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] ${
                        isBookmarked
                          ? 'fill-[#FF7A1A] text-[#FF7A1A]'
                          : 'fill-white text-white'
                      }`}
                      strokeWidth={1.6}
                    />
                    <span className="text-[11.5px] font-medium text-white">
                      {post.bookmarks}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShare(post)}
                    aria-label="Share video"
                    className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                  >
                    <Forward
                      className="h-[25px] w-[25px] fill-white text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
                      strokeWidth={1.6}
                    />
                    <span className="text-[11.5px] font-medium text-white">
                      {post.shares}
                    </span>
                  </button>

                  {isOwnPost && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(post)}
                      aria-label="Delete video"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-red-400/35 bg-black/50 text-red-400 backdrop-blur-sm transition-all hover:bg-red-500/20 active:scale-90"
                    >
                      <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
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
                    aria-label="Toggle audio"
                    className="mt-1 flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#FF7A1A]/80 bg-[#120A05]/90 shadow-[0_0_24px_rgba(255,107,26,0.55),inset_0_0_14px_rgba(255,107,26,0.22)] transition-transform hover:scale-105 active:scale-95"
                  >
                    <PlazzaLogo className="h-[26px] w-[26px]" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Subtle Floating Up/Down Feed Scroll Controls */}
      {shareToast && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#FF7A1A]/60 bg-[#141418]/95 px-4 py-2 text-[12.5px] font-medium text-[#FFC091] shadow-[0_12px_30px_rgba(0,0,0,0.6)] backdrop-blur-md">
          Link copied to clipboard!
        </div>
      )}
      <div className="absolute right-6 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex - 1)}
          disabled={activeIndex === 0}
          aria-label="Previous video"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-[#141418]/80 text-white backdrop-blur-md transition-all hover:border-[#FF7A1A]/60 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <span className="text-[11px] font-medium text-[#A4A4AE]">
          {activeIndex + 1}/{posts.length}
        </span>
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1)}
          disabled={activeIndex === posts.length - 1}
          aria-label="Next video"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-[#141418]/80 text-white backdrop-blur-md transition-all hover:border-[#FF7A1A]/60 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
