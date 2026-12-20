import { useState } from 'react';
import {
  Bell,
  Heart,
  MessageCircleMore,
  MoreHorizontal,
  Music2,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { DISCOVER_ITEMS } from '../data/mockData';
import type { DiscoverItem, TabId } from '../types/plazza';
import { PlazzaLogo } from '../components/ui/PlazzaLogo';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { AudioPlayerBar } from '../components/ui/AudioPlayerBar';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface DiscoverPageProps {
  onNavigate: (tab: TabId) => void;
}

type FeedMode = 'discover' | 'following';

export function DiscoverPage({ onNavigate }: DiscoverPageProps) {
  const { refreshCatalog } = usePlazzaData();
  const [feedMode, setFeedMode] = useState<FeedMode>('discover');
  const [items, setItems] = useState<DiscoverItem[]>(DISCOVER_ITEMS);
  const [playingId, setPlayingId] = useState<string>(DISCOVER_ITEMS[0].id);

  const displayedItems =
    feedMode === 'following'
      ? items.filter((item) => item.isFollowing || item.id === 'midnight-drive')
      : items;

  const toggleLike = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isLiked: !item.isLiked } : item)),
    );
  };

  const toggleFollow = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isFollowing: !item.isFollowing } : item,
      ),
    );
  };

  const togglePlay = (id: string) => {
    setPlayingId((curr) => (curr === id ? '' : id));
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
              onClick={() => setFeedMode('following')}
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

      {/* Full-bleed vertical snap feed */}
      <div className="no-scrollbar h-full w-full snap-y snap-mandatory overflow-y-auto">
        {displayedItems.map((item) => {
          const isPlaying = playingId === item.id;
          return (
            <section
              key={item.id}
              className="relative h-full w-full shrink-0 snap-start overflow-hidden"
            >
              {/* Background Editorial Photo */}
              <img
                src={item.mediaUrl}
                alt={`${item.artistName} - ${item.trackTitle}`}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />

              {/* Top Vignette Gradient */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-28"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,9,11,0.78) 0%, rgba(9,9,11,0.28) 55%, rgba(9,9,11,0) 100%)',
                }}
              />

              {/* Bottom Vignette Gradient for crisp overlay contrast */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.42) 38%, rgba(9,9,11,0.88) 78%, rgba(9,9,11,0.97) 100%)',
                }}
              />

              {/* Right Floating Action Rail */}
              <div className="absolute bottom-[132px] right-3 z-20 flex flex-col items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => toggleLike(item.id)}
                  aria-label={item.isLiked ? 'Unlike' : 'Like'}
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <Heart
                    className={`h-[26px] w-[26px] drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] ${
                      item.isLiked
                        ? 'fill-[#FF7A1A] text-[#FF7A1A]'
                        : 'text-white'
                    }`}
                    strokeWidth={1.9}
                  />
                  <span className="text-[11.5px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    {item.likes}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label="Comments"
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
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
                  aria-label="Share"
                  className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
                >
                  <Send
                    className="h-[23px] w-[23px] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                    strokeWidth={1.9}
                  />
                  <span className="text-[11.5px] font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    {item.shares}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label="More options"
                  className="mt-0.5 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] active:scale-90 transition-transform"
                >
                  <MoreHorizontal className="h-[22px] w-[22px]" strokeWidth={2} />
                </button>
              </div>

              {/* Bottom Left Artist Overlay + Tags + Audio Bar */}
              <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2.5 px-3.5 pb-3">
                {/* Artist Info Row */}
                <div className="flex items-center gap-2.5 pr-14">
                  <ArtistAvatar
                    src={item.avatarUrl}
                    alt={item.artistName}
                    size={42}
                    ring
                    onClick={() => onNavigate('profile')}
                  />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('profile')}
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
                  <button
                    type="button"
                    onClick={() => toggleFollow(item.id)}
                    className={`ml-1 rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all active:scale-95 ${
                      item.isFollowing
                        ? 'border border-white/25 bg-white/15 text-white'
                        : 'border border-[#FF7A1A]/85 bg-[#FF7A1A]/15 text-[#FFB076] hover:bg-[#FF7A1A]/25'
                    }`}
                  >
                    {item.isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>

                {/* Caption */}
                <div className="pr-14 text-[13px] leading-[1.35] text-[#F4F4F6]">
                  <p className="font-medium">{item.captionLine1}</p>
                  <p className="text-[#E5E5EA]/90">{item.captionLine2}</p>
                </div>

                {/* Metadata Pill Tags */}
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

                {/* Bottom Audio Bar */}
                <AudioPlayerBar
                  title={item.trackTitle}
                  artist={item.trackArtist}
                  isPlaying={isPlaying}
                  onTogglePlay={() => togglePlay(item.id)}
                />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
