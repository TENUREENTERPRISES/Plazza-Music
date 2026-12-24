import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  ListPlus,
  MessageCircleMore,
  MoreHorizontal,
  Music2,
  Pause,
  Play,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { ArtistAvatar } from '../ui/ArtistAvatar';
import { AudioPlayerBar } from '../ui/AudioPlayerBar';
import { openReportContentModal } from '../report/ReportContentModal';
import { isVideoUrl } from '../ui/MediaThumb';
import type { SongLink } from '../../lib/songLinks';

export interface MobileFeedItem {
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
  songLinks?: SongLink[];
  trackTitle: string;
  likes: string;
  comments: string;
  shares: string;
  isOwnPost: boolean;
}

interface MobileFeedCardProps {
  item: MobileFeedItem;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  preload: 'auto' | 'metadata' | 'none';
  isLiked: boolean;
  isFollowed: boolean;
  onSlideRef: (postId: string, index: number, el: HTMLElement | null) => void;
  onVideoRef: (postId: string, el: HTMLVideoElement | null) => void;
  onToggleVideoPlay: (postId: string, hasVideo: boolean) => void;
  onTogglePlayButton: () => void;
  playerCollapsed?: boolean;
  onTogglePlayerCollapse?: () => void;
  onToggleLike: (postId: string) => void;
  onToggleFollow: (artistId: string) => void;
  onOpenComments: (postId: string) => void;
  onAddToPlaylist: (postId: string) => void;
  onShare: (postId: string) => void;
  onDelete: (item: MobileFeedItem) => void;
  onOpenCreator: (artistId: string) => void;
  onVideoReady: (postId: string, video: HTMLVideoElement) => void;
  onRecordView?: (postId: string) => void;
  onPrevSlide?: () => void;
  onNextSlide?: () => void;
}

export const MobileFeedCard = memo(function MobileFeedCard({
  item,
  index,
  isActive,
  isPlaying,
  preload,
  isLiked,
  isFollowed,
  onSlideRef,
  onVideoRef,
  onToggleVideoPlay,
  onTogglePlayButton,
  playerCollapsed = false,
  onTogglePlayerCollapse,
  onToggleLike,
  onToggleFollow,
  onOpenComments,
  onAddToPlaylist,
  onShare,
  onDelete,
  onOpenCreator,
  onVideoReady,
  onRecordView,
  onPrevSlide,
  onNextSlide,
}: MobileFeedCardProps) {
  const [progress, setProgress] = useState(0);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const countedWatchRef = useRef(false);
  const hasVideo = isVideoUrl(item.mediaUrl);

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
        onRecordView(item.id);
      }
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [isActive, isPlaying, item.id, onRecordView]);

  const handleSectionRef = useCallback(
    (el: HTMLElement | null) => {
      onSlideRef(item.id, index, el);
    },
    [onSlideRef, item.id, index],
  );

  const handleVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      localVideoRef.current = el;
      onVideoRef(item.id, el);
    },
    [onVideoRef, item.id],
  );

  const handleSeek = useCallback((fraction: number) => {
    const vid = localVideoRef.current;
    if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    vid.currentTime = Math.max(0, Math.min(vid.duration, fraction * vid.duration));
    setProgress(fraction);
  }, []);

  const handleVideoReady = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (isActive && isPlaying && e.currentTarget.paused) {
        onVideoReady(item.id, e.currentTarget);
      }
    },
    [isActive, isPlaying, onVideoReady, item.id],
  );

  const handleOpenCreator = useCallback(() => {
    onOpenCreator(item.artistId);
  }, [onOpenCreator, item.artistId]);

  return (
    <section
      ref={handleSectionRef}
      className="plazza-feed-slide relative h-full w-full shrink-0 overflow-hidden"
      onClick={() => onToggleVideoPlay(item.id, hasVideo)}
    >
      {hasVideo ? (
        <>
          <video
            src={item.mediaUrl}
            loop
            playsInline
            disablePictureInPicture
            preload={preload}
            muted={!isActive}
            onLoadedData={handleVideoReady}
            onCanPlay={handleVideoReady}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0) setProgress(v.currentTime / v.duration);
            }}
            ref={handleVideoRef}
            className="absolute inset-0 h-full w-full object-cover object-center [transform:translateZ(0)]"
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
          src={item.mediaUrl}
          alt={`${item.artistName} - ${item.trackTitle}`}
          decoding="async"
          loading={preload === 'none' ? 'lazy' : 'eager'}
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
        className={`absolute right-3.5 z-20 flex flex-col items-center gap-[18px] transition-[bottom] duration-300 ease-out ${
          playerCollapsed ? 'bottom-[168px]' : 'bottom-[212px]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onToggleLike(item.id)}
          aria-label={isLiked ? 'Unlike' : 'Like'}
          className="flex flex-col items-center gap-1 transition-transform active:scale-90"
        >
          <Heart
            className={`h-[28px] w-[28px] drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] ${
              isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'fill-white/10 text-white'
            }`}
            strokeWidth={1.9}
          />
          <span className="text-[12px] font-semibold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {item.likes}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComments(item.id)}
          aria-label="Comments"
          className="flex flex-col items-center gap-1 transition-transform active:scale-90"
        >
          <MessageCircleMore
            className="h-[27px] w-[27px] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
            strokeWidth={1.9}
          />
          <span className="text-[12px] font-semibold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {item.comments}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onAddToPlaylist(item.id)}
          aria-label="Add to playlist"
          className="flex flex-col items-center gap-1 transition-transform active:scale-90"
        >
          <ListPlus
            className="h-[26px] w-[26px] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
            strokeWidth={1.9}
          />
        </button>

        <button
          type="button"
          onClick={() => onShare(item.id)}
          aria-label="Share"
          className="flex flex-col items-center gap-1 transition-transform active:scale-90"
        >
          <Send
            className="h-[25px] w-[25px] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
            strokeWidth={1.9}
          />
          <span className="text-[12px] font-semibold tabular-nums text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
            {item.shares}
          </span>
        </button>

        {item.isOwnPost && (
          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label="Delete video"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-red-400/40 bg-black/70 text-red-400 transition-transform active:scale-90"
          >
            <Trash2 className="h-[17px] w-[17px]" strokeWidth={2} />
          </button>
        )}

        <button
          type="button"
          onClick={() => openReportContentModal(item.id)}
          aria-label="More options"
          className="mt-0.5 text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)] transition-transform active:scale-90"
        >
          <MoreHorizontal className="h-[23px] w-[23px]" strokeWidth={2.2} />
        </button>
      </div>

      {/* Bottom Left Artist Overlay + Tags + Audio Bar */}
      <div
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col px-3.5 pb-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 pr-14">
          <ArtistAvatar
            src={item.avatarUrl}
            alt={item.artistName}
            size={42}
            ring
            onClick={handleOpenCreator}
          />
          <div className="min-w-0">
            <button
              type="button"
              onClick={handleOpenCreator}
              className="flex items-center gap-1.5 text-left"
            >
              <span className="font-display truncate text-[15.5px] font-bold leading-tight tracking-[-0.01em] text-white">
                {item.artistName}
              </span>
              {item.verified && (
                <VerifiedBadge variant="orange" className="h-[15px] w-[15px]" />
              )}
            </button>
            <p className="mt-0.5 truncate text-[12px] leading-tight text-[#C8C8D0]">
              {item.handle}
            </p>
          </div>
          {!item.isOwnPost && (
            <button
              type="button"
              onClick={() => onToggleFollow(item.artistId)}
              className={`ml-3 rounded-full px-5 py-[6px] text-[13px] font-semibold transition-all active:scale-95 ${
                isFollowed
                  ? 'border border-white/25 bg-white/15 text-white'
                  : 'border border-[#FF7A1A]/90 bg-black/55 text-white hover:bg-[#FF7A1A]/20'
              }`}
            >
              {isFollowed ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        <div className="mt-2.5 space-y-1 pr-14 text-[#F4F4F6]">
          <p className="font-display text-[24px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
            {item.captionLine1}
          </p>
          <p className="text-[13.5px] font-normal leading-[1.3] text-[#D4D4DC]">
            {item.captionLine2}
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 pr-12">
          {item.tags.map((tag) => {
            if (tag.variant === 'featured') {
              return (
                <span
                  key={tag.label}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/80 bg-[#241309]/85 px-3 py-[5px] text-[11.5px] font-medium text-[#FFC091]"
                >
                  <Sparkles className="h-3 w-3 fill-[#FF7A1A] text-[#FF7A1A]" />
                  {tag.label}
                </span>
              );
            }
            if (tag.variant === 'dot') {
              return (
                <span
                  key={tag.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-black/60 px-3 py-[5px] text-[11.5px] font-medium text-[#F0F0F4]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  {tag.label}
                </span>
              );
            }
            return (
              <span
                key={tag.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-black/60 px-3 py-[5px] text-[11.5px] font-medium text-[#F0F0F4]"
              >
                <Music2 className="h-3 w-3" strokeWidth={2.2} />
                {tag.label}
              </span>
            );
          })}
        </div>

        {/* Collapse / Expand Chevron (hidden once collapsed because the thin pill itself expands) */}
        <div
          className={`flex justify-center overflow-hidden transition-all duration-300 ease-out ${
            playerCollapsed ? 'my-0 max-h-0 opacity-0' : 'my-2 max-h-6 opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={onTogglePlayerCollapse}
            aria-label="Collapse music player"
            className="p-0.5 text-white/75 transition-transform duration-200 hover:text-white active:scale-90"
          >
            <ChevronDown className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        {/* Expanded Liquid Glass Mini-Player */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            playerCollapsed
              ? 'pointer-events-none max-h-0 scale-[0.98] opacity-0'
              : 'max-h-[92px] scale-100 opacity-100'
          }`}
        >
          <AudioPlayerBar
            title={item.trackTitle}
            artist={item.artistName}
            artworkUrl={item.avatarUrl}
            songLinks={item.songLinks}
            isPlaying={isActive && isPlaying}
            isLiked={isLiked}
            progress={hasVideo ? progress : 0.35}
            onTogglePlay={onTogglePlayButton}
            onToggleLike={() => onToggleLike(item.id)}
            onPrev={onPrevSlide}
            onNext={onNextSlide}
            onSeek={hasVideo ? handleSeek : undefined}
          />
        </div>

        {/* Collapsed Thin Liquid Glass Pill */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            playerCollapsed
              ? 'mt-2 max-h-[38px] scale-100 opacity-100'
              : 'pointer-events-none max-h-0 scale-[0.98] opacity-0'
          }`}
        >
          <div
            role="button"
            tabIndex={0}
            onClick={onTogglePlayerCollapse}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onTogglePlayerCollapse?.();
              }
            }}
            aria-label="Expand music player"
            className="plazza-liquid-glass flex h-[34px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-full px-3"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-3.5 shrink-0 items-center gap-[2px]"
              >
                <span className="h-1.5 w-[2px] rounded-full bg-[#FF7A1A]" />
                <span className="h-3 w-[2px] rounded-full bg-[#FF7A1A]" />
                <span className="h-2 w-[2px] rounded-full bg-[#FF7A1A]" />
              </span>
              <span className="truncate text-[12px] font-medium text-white">
                {item.trackTitle}
                <span className="mx-1.5 text-white/45">·</span>
                <span className="font-normal text-[#C8C8D0]">{item.artistName}</span>
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePlayButton();
                }}
                aria-label={isActive && isPlaying ? 'Pause track' : 'Play track'}
                className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF6A0A] to-[#F25A00] text-white"
              >
                {isActive && isPlaying ? (
                  <Pause className="h-2.5 w-2.5 fill-current" />
                ) : (
                  <Play className="h-2.5 w-2.5 translate-x-[0.5px] fill-current" />
                )}
              </button>
              <ChevronUp className="h-3.5 w-3.5 text-white/75" strokeWidth={2.2} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
