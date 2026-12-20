import { useState } from 'react';
import {
  Bookmark,
  Forward,
  Heart,
  MessageCircleMore,
  Music2,
  Plus,
  Star,
} from 'lucide-react';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { PlazzaLogo } from '../ui/PlazzaLogo';

interface DesktopDiscoverViewProps {
  feedMode: 'for-you' | 'following';
  onOpenProfile: () => void;
}

const DESKTOP_FEED_POST = {
  forYou: {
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
      { label: 'Live', variant: 'music' as const },
      { label: 'Acoustic', variant: 'dot' as const },
      { label: 'New Release', variant: 'featured' as const },
    ],
  },
  following: {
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
      { label: 'Live', variant: 'music' as const },
      { label: 'Indie', variant: 'dot' as const },
      { label: 'Trending', variant: 'featured' as const },
    ],
  },
};

export function DesktopDiscoverView({
  feedMode,
  onOpenProfile,
}: DesktopDiscoverViewProps) {
  const post =
    feedMode === 'following'
      ? DESKTOP_FEED_POST.following
      : DESKTOP_FEED_POST.forYou;

  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  return (
    <div className="relative flex h-full w-full items-center justify-center px-8 py-6">
      {/* Centered vertical video stage + outside right action rail */}
      <div className="relative flex h-full max-h-[820px] items-end gap-5">
        {/* Vertical Concert Video Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsPlaying((p) => !p)}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              setIsPlaying((p) => !p);
            }
          }}
          aria-label={isPlaying ? 'Pause performance' : 'Play performance'}
          className="relative h-full aspect-[9/16] max-w-[440px] cursor-pointer overflow-hidden rounded-[22px] border border-white/[0.14] bg-[#0B0B0D] shadow-[0_28px_90px_rgba(0,0,0,0.85),0_0_55px_rgba(255,107,26,0.14)] outline-none"
        >
          <img
            src={post.mediaUrl}
            alt={`${post.artistName} — ${post.subtitle}`}
            className="h-full w-full object-cover object-center transition-transform duration-700"
          />

          {/* Subtle bottom gradient for crisp white overlay contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.45) 45%, rgba(9,9,11,0.92) 100%)',
            }}
          />

          {/* Bottom-left metadata & progress bar */}
          <div className="absolute inset-x-4 bottom-3.5 z-10 flex flex-col gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[17px] font-bold leading-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
                  {post.artistName}
                </span>
                {post.verified && (
                  <VerifiedBadge className="h-[15px] w-[15px]" />
                )}
              </div>
              <p className="mt-0.5 text-[13px] font-normal text-[#F0F0F4]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
                {post.subtitle}
              </p>
            </div>

            {/* Metadata Pills */}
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
                  className={`h-full rounded-l-full bg-gradient-to-r from-[#FF6B1A] to-[#FF9B4A] transition-all duration-300 ${
                    isPlaying ? 'w-[28%]' : 'w-[22%]'
                  }`}
                />
                <div className="h-full w-[16%] rounded-r-full bg-white/95" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Floating Action Rail (Outside the Video Card) */}
        <div className="mb-3 flex flex-col items-center gap-4">
          {/* Artist Avatar with Orange + Badge */}
          <div className="relative mb-1.5">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={`Open ${post.artistName} profile`}
              className="block h-[48px] w-[48px] overflow-hidden rounded-full border-[2px] border-white/90 bg-[#141418] shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-transform active:scale-95"
            >
              <img
                src={post.avatarUrl}
                alt={post.artistName}
                className="h-full w-full object-cover object-top"
              />
            </button>
            <button
              type="button"
              onClick={() => setIsFollowing((f) => !f)}
              aria-label={isFollowing ? 'Following artist' : 'Follow artist'}
              className={`absolute -bottom-2 left-1/2 flex h-[20px] w-[20px] -translate-x-1/2 items-center justify-center rounded-full border border-[#09090B] text-white shadow-[0_0_10px_rgba(255,107,26,0.6)] transition-transform active:scale-90 ${
                isFollowing ? 'bg-white text-[#09090B]' : 'bg-[#FF6B1A]'
              }`}
            >
              <Plus className="h-3 w-3" strokeWidth={2.8} />
            </button>
          </div>

          {/* Like */}
          <button
            type="button"
            onClick={() => setIsLiked((l) => !l)}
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

          {/* Comments */}
          <button
            type="button"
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

          {/* Bookmark */}
          <button
            type="button"
            onClick={() => setIsBookmarked((b) => !b)}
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

          {/* Share */}
          <button
            type="button"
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

          {/* Bottom Glowing Orange Music Note Disc */}
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label="Toggle audio"
            className="mt-1 flex h-[52px] w-[52px] items-center justify-center rounded-full border border-[#FF7A1A]/80 bg-[#120A05]/90 shadow-[0_0_24px_rgba(255,107,26,0.55),inset_0_0_14px_rgba(255,107,26,0.22)] transition-transform hover:scale-105 active:scale-95"
          >
            <PlazzaLogo className="h-[26px] w-[26px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
