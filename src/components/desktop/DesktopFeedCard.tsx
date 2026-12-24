import { memo, useCallback, useEffect, useRef } from 'react';
import {
  Bookmark,
  Forward,
  Heart,
  ListPlus,
  MessageCircleMore,
  MoreHorizontal,
  Music2,
  Play,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { PlazzaLogo } from '../ui/PlazzaLogo';
import { openReportContentModal } from '../report/ReportContentModal';
import { isVideoUrl } from '../ui/MediaThumb';

export interface DesktopFeedPost {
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
  isOwnPost: boolean;
}

interface DesktopFeedCardProps {
  post: DesktopFeedPost;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  preload: 'auto' | 'metadata' | 'none';
  isLiked: boolean;
  isBookmarked: boolean;
  isFollowed: boolean;
  onSlideRef: (postId: string, index: number, el: HTMLElement | null) => void;
  onVideoRef: (postId: string, el: HTMLVideoElement | null) => void;
  onToggleVideoPlay: (postId: string) => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onToggleFollow: (artistId: string) => void;
  onOpenComments: (postId: string) => void;
  onAddToPlaylist: (postId: string) => void;
  onShare: (postId: string) => void;
  onDelete: (post: DesktopFeedPost) => void;
  onOpenProfile: (artistId: string) => void;
  onVideoReady: (postId: string, video: HTMLVideoElement) => void;
  onRecordView?: (postId: string) => void;
}

export const DesktopFeedCard = memo(function DesktopFeedCard({
  post,
  index,
  isActive,
  isPlaying,
  preload,
  isLiked,
  isBookmarked,
  isFollowed,
  onSlideRef,
  onVideoRef,
  onToggleVideoPlay,
  onToggleLike,
  onToggleBookmark,
  onToggleFollow,
  onOpenComments,
  onAddToPlaylist,
  onShare,
  onDelete,
  onOpenProfile,
  onVideoReady,
  onRecordView,
}: DesktopFeedCardProps) {
  const hasVideo = isVideoUrl(post.mediaUrl);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const staticProgressRef = useRef(0.24);
  const countedWatchRef = useRef(false);

  // Count exactly 1 view after > 1 second of active playback per watch session
  useEffect(() => {
    if (!isActive) {
      countedWatchRef.current = false;
      return;
    }
    if (!isPlaying || countedWatchRef.current || !onRecordView) return;
    const timer = window.setTimeout(() => {
      if (!countedWatchRef.current) {
        countedWatchRef.current = true;
        onRecordView(post.id);
      }
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [isActive, isPlaying, post.id, onRecordView]);

  const setProgressScale = useCallback((ratio: number) => {
    const el = progressFillRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    el.style.transform = `scaleX(${clamped})`;
  }, []);

  // Reset static bar when slide becomes inactive
  useEffect(() => {
    if (!isActive) {
      staticProgressRef.current = 0.24;
      setProgressScale(0.24);
    }
  }, [isActive, setProgressScale]);

  // Direct DOM transform animation for static image cards (0 React re-renders)
  useEffect(() => {
    if (hasVideo || !isActive || !isPlaying) return;
    const timer = window.setInterval(() => {
      staticProgressRef.current =
        staticProgressRef.current >= 1 ? 0 : staticProgressRef.current + 0.012;
      setProgressScale(staticProgressRef.current);
    }, 500);
    return () => window.clearInterval(timer);
  }, [hasVideo, isActive, isPlaying, setProgressScale]);

  const handleSectionRef = useCallback(
    (el: HTMLElement | null) => {
      onSlideRef(post.id, index, el);
    },
    [onSlideRef, post.id, index],
  );

  const handleVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      onVideoRef(post.id, el);
    },
    [onVideoRef, post.id],
  );

  const handleVideoReady = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (isActive && isPlaying && e.currentTarget.paused) {
        onVideoReady(post.id, e.currentTarget);
      }
    },
    [isActive, isPlaying, onVideoReady, post.id],
  );

  const handleTimeUpdate = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (!isActive) return;
      const vid = e.currentTarget;
      if (vid.duration > 0) {
        setProgressScale(vid.currentTime / vid.duration);
      }
    },
    [isActive, setProgressScale],
  );

  const handleCardToggle = useCallback(() => {
    onToggleVideoPlay(post.id);
  }, [onToggleVideoPlay, post.id]);

  return (
    <section
      ref={handleSectionRef}
      className="plazza-feed-slide flex h-full w-full shrink-0 items-center justify-center px-8 py-6"
    >
      <div className="relative flex h-full max-h-[820px] items-end gap-5">
        {/* Vertical Concert Video Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={handleCardToggle}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              handleCardToggle();
            }
          }}
          aria-label={isPlaying ? 'Pause performance' : 'Play performance'}
          className="relative h-full aspect-[9/16] max-w-[440px] cursor-pointer overflow-hidden rounded-[22px] border border-white/[0.14] bg-[#0B0B0D] shadow-[0_28px_90px_rgba(0,0,0,0.85),0_0_55px_rgba(255,107,26,0.14)] outline-none"
        >
          {hasVideo ? (
            <>
              <video
                src={post.mediaUrl}
                loop
                playsInline
                disablePictureInPicture
                preload={preload}
                muted={!isActive}
                onLoadedData={handleVideoReady}
                onCanPlay={handleVideoReady}
                onTimeUpdate={handleTimeUpdate}
                ref={handleVideoRef}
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
              src={post.mediaUrl}
              alt={`${post.artistName} — ${post.subtitle}`}
              decoding="async"
              loading={preload === 'none' ? 'lazy' : 'eager'}
              className="h-full w-full object-cover object-center"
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
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#FF7A1A]/85 bg-black/68 px-3 py-[4px] text-[11.5px] font-medium text-[#FFD9BD]"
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
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/68 px-3 py-[4px] text-[11.5px] font-medium text-[#F4F4F6]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      {tag.label}
                    </span>
                  );
                }
                return (
                  <span
                    key={tag.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/68 px-3 py-[4px] text-[11.5px] font-medium text-[#F4F4F6]"
                  >
                    <Music2 className="h-3 w-3" strokeWidth={2} />
                    {tag.label}
                  </span>
                );
              })}
            </div>

            {/* Sleek Horizontal Playback Progress Bar (GPU scaleX, zero reflow) */}
            <div className="relative mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/25">
              <div
                ref={progressFillRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF6B1A] to-[#FF9B4A] will-change-transform"
                style={{ transform: 'scaleX(0.24)' }}
              />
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
                decoding="async"
                className="h-full w-full object-cover object-top"
              />
            </button>
            {!post.isOwnPost && (
              <button
                type="button"
                onClick={() => onToggleFollow(post.artistId)}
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
            onClick={() => onToggleLike(post.id)}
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
            onClick={() => onOpenComments(post.id)}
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
            onClick={() => onToggleBookmark(post.id)}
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
            onClick={() => onAddToPlaylist(post.id)}
            aria-label="Add to playlist"
            className="flex flex-col items-center gap-1 transition-transform active:scale-90"
          >
            <ListPlus
              className="h-[24px] w-[24px] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
              strokeWidth={1.8}
            />
          </button>

          <button
            type="button"
            onClick={() => onShare(post.id)}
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

          <button
            type="button"
            onClick={() => openReportContentModal(post.id)}
            aria-label="More options"
            className="flex h-9 w-9 items-center justify-center rounded-full text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] transition-transform hover:bg-white/10 active:scale-90"
          >
            <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={2} />
          </button>

          {post.isOwnPost && (
            <button
              type="button"
              onClick={() => onDelete(post)}
              aria-label="Delete video"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-red-400/35 bg-black/68 text-red-400 transition-all hover:bg-red-500/20 active:scale-90"
            >
              <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
          )}

          <button
            type="button"
            onClick={handleCardToggle}
            aria-label="Toggle audio"
            className="mt-1 flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#FF7A1A]/80 bg-[#120A05]/90 shadow-[0_0_24px_rgba(255,107,26,0.55),inset_0_0_14px_rgba(255,107,26,0.22)] transition-transform hover:scale-105 active:scale-95"
          >
            <PlazzaLogo className="h-[26px] w-[26px]" />
          </button>
        </div>
      </div>
    </section>
  );
});
