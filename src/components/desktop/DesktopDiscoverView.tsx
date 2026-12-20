import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  DesktopFeedCard,
  type DesktopFeedPost,
} from './DesktopFeedCard';
import {
  playVideoAutomatically,
  subscribeAudioUnlock,
} from '../../lib/videoAutoplay';
import { useFeedSnapObserver } from '../../hooks/useFeedSnapObserver';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface DesktopDiscoverViewProps {
  feedMode: 'for-you' | 'following';
  onOpenProfile: (artistId?: string) => void;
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
    isOwnPost: false,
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
    isOwnPost: false,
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
    isOwnPost: false,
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
    isOwnPost: false,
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
    isOwnPost: false,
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const autoMutedRef = useRef(false);
  const activePostIdRef = useRef('');
  const activeIndexRef = useRef(0);
  const postsLengthRef = useRef(0);
  const didHydrateDbRef = useRef(false);
  const shareTimerRef = useRef<number | null>(null);

  const userId = user?.id ?? null;

  const baseLivePosts = useMemo<DesktopFeedPost[]>(() => {
    const artistMap = new Map(dbArtists.map((a) => [a.id, a]));
    const seenIds = new Set<string>();
    const out: DesktopFeedPost[] = [];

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
        verified: artist?.verified ?? false,
        subtitle: p.subtitle || p.title,
        avatarUrl: artist?.avatar_url ?? p.mobile_media_url,
        mediaUrl: p.media_url,
        likes:
          typeof p.likes_count === 'number' && (p.likes_count > 0 || !isSeeded)
            ? String(p.likes_count)
            : p.likes_label,
        comments:
          typeof p.comments_count === 'number' && (p.comments_count > 0 || !isSeeded)
            ? String(p.comments_count)
            : p.comments_label,
        bookmarks:
          typeof p.bookmarks_count === 'number' && (p.bookmarks_count > 0 || !isSeeded)
            ? String(p.bookmarks_count)
            : p.bookmarks_label,
        shares:
          typeof p.shares_count === 'number' && (p.shares_count > 0 || !isSeeded)
            ? String(p.shares_count)
            : p.shares_label,
        tags: Array.isArray(p.tags) ? p.tags : [],
        isOwnPost: Boolean(
          userId && (p.artist_id === userId || p.owner_user_id === userId),
        ),
      });
    }
    return out;
  }, [dbPosts, dbArtists, userId]);

  const posts = useMemo<DesktopFeedPost[]>(() => {
    if (baseLivePosts.length === 0 && dbPosts.length === 0) {
      return feedMode === 'following' ? [] : FOR_YOU_POSTS;
    }
    if (feedMode === 'following') {
      return baseLivePosts.filter((p) => hasInteraction('artist', p.artistId, 'follow'));
    }
    return baseLivePosts;
  }, [baseLivePosts, dbPosts.length, feedMode, hasInteraction]);

  postsLengthRef.current = posts.length;
  activeIndexRef.current = activeIndex;
  const activePostId = posts[activeIndex]?.id ?? '';
  activePostIdRef.current = activePostId;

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

  const { containerRef, registerSlideRef, scrollToIndex } = useFeedSnapObserver({
    itemCount: posts.length,
    activeIndex,
    onActiveIndexChange: handleActiveIndexChange,
    onSlideFullyHidden: handleSlideFullyHidden,
    resetKey: feedMode,
  });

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
    if (idx !== -1) {
      scrollToIndex(idx, 'auto');
      setActiveIndex(idx);
      setIsPlaying(true);
      setSelectedPostId(null);
    }
  }, [selectedPostId, posts, setSelectedPostId, scrollToIndex]);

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
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([id, video]) => {
      if (!video) return;
      if (id !== activePostId) {
        if (!video.paused) video.pause();
        video.muted = true;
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
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      Object.values(videoRefs.current).forEach((video) => {
        if (video) {
          video.pause();
          video.muted = true;
        }
      });
    };
  }, []);

  // Reset to slide 0 once when live Supabase posts replace the initial mock fallback
  useEffect(() => {
    if (didHydrateDbRef.current || dbPosts.length === 0) return;
    didHydrateDbRef.current = true;
    if (!selectedPostId && feedMode === 'for-you') {
      setActiveIndex(0);
      setIsPlaying(true);
      scrollToIndex(0, 'auto');
    }
  }, [dbPosts.length, selectedPostId, feedMode, scrollToIndex]);

  // Reset to first video when switching between For You / Following
  useEffect(() => {
    setActiveIndex(0);
    setIsPlaying(true);
    scrollToIndex(0, 'auto');
  }, [feedMode, scrollToIndex]);

  // Keyboard navigation bound once (uses activeIndexRef)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current + 1, 'smooth');
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToIndex(activeIndexRef.current - 1, 'smooth');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scrollToIndex]);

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

  const handleToggleVideoPlay = useCallback((postId: string) => {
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

  const handleToggleLike = useCallback(
    (postId: string) => {
      void toggleInteraction('post', postId, 'like');
    },
    [toggleInteraction],
  );

  const handleToggleBookmark = useCallback(
    (postId: string) => {
      void toggleInteraction('post', postId, 'bookmark');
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

  const handleShare = useCallback(
    (postId: string) => {
      void recordShare(postId);
      setShareToast(true);
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => setShareToast(false), 1800);
    },
    [recordShare],
  );

  const handleDeletePost = useCallback(
    (post: DesktopFeedPost) => {
      if (!window.confirm('Delete this video? This cannot be undone.')) return;
      void deletePost(post.id, post.mediaUrl)
        .then(() => {
          setActiveIndex((prev) =>
            Math.max(0, Math.min(prev, postsLengthRef.current - 2)),
          );
          setIsPlaying(true);
        })
        .catch(() => {
          // ignore
        });
    },
    [deletePost],
  );

  const handleOpenProfile = useCallback(
    (artistId: string) => {
      onOpenProfile(artistId);
    },
    [onOpenProfile],
  );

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
      {/* Native CSS scroll-snap vertical feed with IntersectionObserver detection */}
      <div ref={containerRef} className="plazza-feed-scroll h-full w-full">
        {posts.map((post, idx) => {
          const dist = Math.abs(idx - activeIndex);
          const preload = dist <= 1 ? 'auto' : dist === 2 ? 'metadata' : 'none';
          const isActive = idx === activeIndex;

          return (
            <DesktopFeedCard
              key={post.id}
              post={post}
              index={idx}
              isActive={isActive}
              isPlaying={isActive && isPlaying}
              preload={preload}
              isLiked={hasInteraction('post', post.id, 'like')}
              isBookmarked={hasInteraction('post', post.id, 'bookmark')}
              isFollowed={hasInteraction('artist', post.artistId, 'follow')}
              onSlideRef={registerSlideRef}
              onVideoRef={handleVideoRef}
              onToggleVideoPlay={handleToggleVideoPlay}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onToggleFollow={handleToggleFollow}
              onOpenComments={handleOpenComments}
              onShare={handleShare}
              onDelete={handleDeletePost}
              onOpenProfile={handleOpenProfile}
              onVideoReady={handleVideoReady}
            />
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
          onClick={() => scrollToIndex(activeIndex - 1, 'smooth')}
          disabled={activeIndex === 0}
          aria-label="Previous video"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-[#141418]/85 text-white transition-all hover:border-[#FF7A1A]/60 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <span className="text-[11px] font-medium text-[#A4A4AE]">
          {activeIndex + 1}/{posts.length}
        </span>
        <button
          type="button"
          onClick={() => scrollToIndex(activeIndex + 1, 'smooth')}
          disabled={activeIndex === posts.length - 1}
          aria-label="Next video"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-[#141418]/85 text-white transition-all hover:border-[#FF7A1A]/60 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
