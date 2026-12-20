import { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  Compass,
  Flame,
  Pause,
  Play,
  Search,
  User,
} from 'lucide-react';
import type { ComponentType } from 'react';
import {
  FEATURED_RELEASES,
  GENRES,
  TRENDING_ARTISTS,
} from '../data/mockData';
import type { ExploreCategoryId, TabId } from '../types/plazza';
import { PageHeader } from '../components/layout/PageHeader';
import { SectionHeader } from '../components/ui/SectionHeader';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface ExplorePageProps {
  onNavigate: (tab: TabId) => void;
}

const CATEGORIES: {
  id: ExploreCategoryId;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'trending', label: 'Trending', icon: Flame },
  { id: 'artists', label: 'Artists', icon: User },
  { id: 'releases', label: 'Releases', icon: Compass },
  { id: 'anticipated', label: 'Anticipated', icon: Calendar },
];

export function ExplorePage({ onNavigate }: ExplorePageProps) {
  const { artists: dbArtists, setViewingArtistId } = usePlazzaData();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ExploreCategoryId>('trending');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [isPlayingFeatured, setIsPlayingFeatured] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('Pop');

  const activeFeatured = FEATURED_RELEASES[featuredIndex];

  const allArtists = useMemo(() => {
    if (dbArtists.length > 0) {
      return dbArtists.map((a) => ({
        id: a.id,
        displayName: a.display_name,
        fullName: a.full_name,
        handle: a.handle,
        genre: a.genre,
        avatarUrl: a.avatar_url,
        followers: a.followers_label,
      }));
    }
    return TRENDING_ARTISTS.map((a) => ({ ...a, handle: `@${a.id}` }));
  }, [dbArtists]);

  const filteredGenres = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GENRES;
    return GENRES.filter((g) => g.toLowerCase().includes(q));
  }, [searchQuery]);

  const filteredArtists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allArtists;
    return allArtists.filter(
      (a) =>
        a.displayName.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.handle.toLowerCase().includes(q) ||
        a.genre.toLowerCase().includes(q),
    );
  }, [searchQuery, allArtists]);

  return (
    <div className="flex h-full w-full flex-col bg-[#09090B]">
      <PageHeader
        title="Explore"
        rightSlot={
          <button
            type="button"
            aria-label="Notifications"
            className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={1.8} />
          </button>
        }
      />

      <div className="no-scrollbar flex-1 space-y-[18px] overflow-y-auto px-4 pb-5">
        {/* Search Input */}
        <label className="flex h-[42px] w-full items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#141418] px-3.5 transition-colors focus-within:border-[#FF7A1A]/60">
          <Search className="h-[17px] w-[17px] shrink-0 text-[#A4A4AE]" strokeWidth={1.9} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search artists, songs, genres..."
            className="w-full bg-transparent text-[13.5px] text-white placeholder-[#8E8E98] outline-none"
          />
        </label>

        {/* 4 Circular Category Buttons */}
        <div className="grid grid-cols-4 gap-2 pt-0.5">
          {CATEGORIES.map(({ id, label, icon: Icon }) => {
            const isActive = activeCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveCategory(id)}
                className="flex flex-col items-center gap-2 outline-none transition-transform active:scale-95"
              >
                <span
                  className={`flex h-[58px] w-[58px] items-center justify-center rounded-full transition-all ${
                    isActive
                      ? 'border border-[#FF7A1A]/50 bg-[#1B120D] shadow-[0_0_22px_rgba(255,107,26,0.3)]'
                      : 'border border-white/[0.12] bg-[#151519] hover:border-white/25'
                  }`}
                >
                  <Icon
                    strokeWidth={1.9}
                    className={`h-[24px] w-[24px] ${
                      isActive
                        ? 'fill-[#FF7A1A]/85 text-[#FF9B4A] drop-shadow-[0_0_10px_rgba(255,122,26,0.7)]'
                        : 'text-[#F0F0F4]'
                    }`}
                  />
                </span>
                <span
                  className={`text-[11.5px] font-medium leading-none ${
                    isActive ? 'text-[#FF8A38]' : 'text-[#D4D4DC]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Featured Release Hero Carousel */}
        <section className="space-y-2.5">
          <SectionHeader title="Featured Release" />
          <div className="relative h-[168px] w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-[#131317]">
            <img
              src={activeFeatured.imageUrl}
              alt={`${activeFeatured.artist} - ${activeFeatured.title}`}
              className="h-full w-full object-cover object-center transition-all duration-300"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(9,9,11,0.05) 0%, rgba(9,9,11,0.18) 50%, rgba(9,9,11,0.88) 100%)',
              }}
            />
            <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between">
              <div className="min-w-0">
                <p className="font-display truncate text-[17.5px] font-bold leading-tight text-white">
                  {activeFeatured.artist}
                </p>
                <p className="truncate text-[13px] text-[#E5E5EA]/90">
                  {activeFeatured.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPlayingFeatured((prev) => !prev)}
                aria-label={isPlayingFeatured ? 'Pause featured release' : 'Play featured release'}
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF8B3D] to-[#E95606] text-white shadow-[0_0_18px_rgba(255,107,26,0.55)] transition-transform active:scale-90"
              >
                {isPlayingFeatured ? (
                  <Pause className="h-[17px] w-[17px] fill-white" />
                ) : (
                  <Play className="h-[17px] w-[17px] translate-x-[1px] fill-white" />
                )}
              </button>
            </div>
          </div>

          {/* 4 Carousel Pagination Dots */}
          <div className="flex items-center justify-center gap-1.5 pt-0.5">
            {FEATURED_RELEASES.map((release, idx) => {
              const active = idx === featuredIndex;
              return (
                <button
                  key={release.id}
                  type="button"
                  onClick={() => {
                    setFeaturedIndex(idx);
                    setIsPlayingFeatured(false);
                  }}
                  aria-label={`View featured release ${idx + 1}`}
                  className={`h-[5px] rounded-full transition-all ${
                    active
                      ? 'w-3.5 bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.65)]'
                      : 'w-[5px] bg-white/30 hover:bg-white/50'
                  }`}
                />
              );
            })}
          </div>
        </section>

        {/* Genres 2×4 Pill Grid */}
        <section className="space-y-2.5">
          <SectionHeader title="Genres" actionLabel="See All" />
          <div className="grid grid-cols-4 gap-2">
            {filteredGenres.map((genre) => {
              const isSelected = selectedGenre === genre;
              const isMore = genre === 'More';
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => {
                    if (!isMore) setSelectedGenre(genre);
                  }}
                  className={`flex h-[32px] items-center justify-center gap-0.5 rounded-full px-1.5 text-[12px] font-medium transition-all active:scale-95 ${
                    isSelected
                      ? 'border border-[#FF7A1A] bg-[#FF7A1A]/18 text-white shadow-[0_0_12px_rgba(255,107,26,0.22)]'
                      : 'border border-white/[0.1] bg-[#141418] text-[#E5E5EA] hover:border-white/25'
                  }`}
                >
                  <span className="truncate">{genre}</span>
                  {isMore && <ChevronDown className="h-3 w-3 shrink-0 text-[#A4A4AE]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Trending Artists Row */}
        <section className="space-y-3">
          <SectionHeader
            title="Trending Artists"
            actionLabel="See All"
            onAction={() => onNavigate('profile')}
          />
          <div className="grid grid-cols-4 gap-2">
            {filteredArtists.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => {
                  setViewingArtistId(artist.id);
                  onNavigate('profile');
                }}
                className="flex flex-col items-center gap-2 outline-none transition-transform active:scale-95"
              >
                <ArtistAvatar
                  src={artist.avatarUrl}
                  alt={artist.fullName}
                  size={64}
                  ring
                />
                <span className="max-w-full truncate text-[12px] font-medium text-[#F0F0F4]">
                  {artist.displayName}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
