import { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronDown,
  Compass,
  Flame,
  Music2,
  Pause,
  Play,
  Search,
  User,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { GENRES } from '../data/genres';
import type { ExploreCategoryId, TabId } from '../types/plazza';
import { PageHeader } from '../components/layout/PageHeader';
import { SectionHeader } from '../components/ui/SectionHeader';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { MediaThumb } from '../components/ui/MediaThumb';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface ExplorePageProps {
  onNavigate: (tab: TabId) => void;
}

type SearchFilterTab = 'all' | 'videos' | 'artists' | 'songs';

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

const SEARCH_TABS: { id: SearchFilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'videos', label: 'Videos' },
  { id: 'artists', label: 'Artists' },
  { id: 'songs', label: 'Songs' },
];

export function ExplorePage({ onNavigate }: ExplorePageProps) {
  const {
    artists: dbArtists,
    posts: dbPosts,
    releases: dbReleases,
    setViewingArtistId,
    setSelectedPostId,
    openNotifications,
    unreadNotificationsCount,
  } = usePlazzaData();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTab, setSearchTab] = useState<SearchFilterTab>('all');
  const [activeCategory, setActiveCategory] = useState<ExploreCategoryId>('trending');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [isPlayingFeatured, setIsPlayingFeatured] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('Pop');

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;
  const artistLookupForFeatured = useMemo(
    () => new Map(dbArtists.map((a) => [a.id, a])),
    [dbArtists],
  );
  const featuredReleases = useMemo(
    () =>
      dbReleases.map((r) => ({
        id: r.id,
        artist: artistLookupForFeatured.get(r.artist_id)?.full_name ?? 'Artist',
        title: r.title,
        subtitle: r.subtitle || r.release_type,
        imageUrl: r.cover_url,
      })),
    [dbReleases, artistLookupForFeatured],
  );
  const activeFeatured = featuredReleases[featuredIndex] ?? featuredReleases[0] ?? null;

  const allArtists = useMemo(
    () =>
      dbArtists.map((a) => ({
        id: a.id,
        displayName: a.display_name,
        fullName: a.full_name,
        handle: a.handle,
        genre: a.genre,
        avatarUrl: a.avatar_url,
        followers:
          typeof a.followers_count === 'number' && a.followers_count > 0
            ? String(a.followers_count)
            : a.followers_label,
      })),
    [dbArtists],
  );

  const artistLookup = useMemo(
    () => new Map(allArtists.map((a) => [a.id, a])),
    [allArtists],
  );

  const publishedPosts = useMemo(
    () => dbPosts.filter((p) => p.status === 'published'),
    [dbPosts],
  );

  const filteredGenres = useMemo(() => {
    if (!trimmedQuery) return GENRES;
    return GENRES.filter((g) => g.toLowerCase().includes(trimmedQuery));
  }, [trimmedQuery]);

  const filteredArtists = useMemo(() => {
    if (!trimmedQuery) return allArtists;
    return allArtists.filter(
      (a) =>
        a.displayName.toLowerCase().includes(trimmedQuery) ||
        a.fullName.toLowerCase().includes(trimmedQuery) ||
        a.handle.toLowerCase().includes(trimmedQuery) ||
        a.genre.toLowerCase().includes(trimmedQuery),
    );
  }, [trimmedQuery, allArtists]);

  const matchingVideos = useMemo(() => {
    if (!trimmedQuery) return [];
    return publishedPosts.filter((p) => {
      const artist = artistLookup.get(p.artist_id);
      return (
        p.title.toLowerCase().includes(trimmedQuery) ||
        p.subtitle.toLowerCase().includes(trimmedQuery) ||
        p.caption_line_1.toLowerCase().includes(trimmedQuery) ||
        p.caption_line_2.toLowerCase().includes(trimmedQuery) ||
        p.track_title.toLowerCase().includes(trimmedQuery) ||
        (artist?.fullName.toLowerCase().includes(trimmedQuery) ?? false) ||
        (artist?.handle.toLowerCase().includes(trimmedQuery) ?? false) ||
        (artist?.genre.toLowerCase().includes(trimmedQuery) ?? false)
      );
    });
  }, [publishedPosts, trimmedQuery, artistLookup]);

  const matchingSongs = useMemo(() => {
    if (!trimmedQuery) return [];
    return publishedPosts.filter((p) => {
      const artist = artistLookup.get(p.artist_id);
      return (
        p.track_title.toLowerCase().includes(trimmedQuery) ||
        p.title.toLowerCase().includes(trimmedQuery) ||
        (artist?.genre.toLowerCase().includes(trimmedQuery) ?? false)
      );
    });
  }, [publishedPosts, trimmedQuery, artistLookup]);

  const openArtist = (id: string) => {
    setViewingArtistId(id);
    onNavigate('profile');
  };

  const openPost = (id: string) => {
    setSelectedPostId(id);
    onNavigate('discover');
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#09090B]">
      <PageHeader
        title="Explore"
        rightSlot={
          <button
            type="button"
            onClick={openNotifications}
            aria-label="Notifications"
            className="relative text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={1.8} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -right-[1px] -top-[1px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
            )}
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
            placeholder="Search artists, songs, videos, genres..."
            className="w-full bg-transparent text-[13.5px] text-white placeholder-[#8E8E98] outline-none"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="rounded-full p-0.5 text-[#A4A4AE]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>

        {/* Live Search Results Panel on Mobile */}
        {isSearching && (
          <section className="space-y-3 rounded-2xl border border-[#FF7A1A]/35 bg-[#121216] p-3.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {SEARCH_TABS.map((tab) => {
                const active = searchTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchTab(tab.id)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                      active
                        ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white'
                        : 'border border-white/10 bg-[#18181D] text-[#C8C8D0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {(searchTab === 'all' || searchTab === 'artists') &&
              filteredArtists.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                    Artists
                  </p>
                  {filteredArtists.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => openArtist(a.id)}
                      className="flex w-full items-center gap-3 rounded-xl bg-[#18181D] p-2 text-left"
                    >
                      <ArtistAvatar src={a.avatarUrl} alt={a.fullName} size={38} ring />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-white">
                          {a.fullName}
                        </p>
                        <p className="truncate text-[11px] text-[#A4A4AE]">
                          {a.handle} · {a.genre}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

            {(searchTab === 'all' || searchTab === 'videos') &&
              matchingVideos.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                    Videos
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {matchingVideos.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => openPost(p.id)}
                        className="relative aspect-[16/10] overflow-hidden rounded-xl border border-white/10 bg-black text-left"
                      >
                        <MediaThumb
                          src={p.media_url}
                          alt={p.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2">
                          <p className="truncate text-[11px] font-semibold text-white">
                            {p.title}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {(searchTab === 'all' || searchTab === 'songs') &&
              matchingSongs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                    Songs
                  </p>
                  {matchingSongs.map((s) => (
                    <button
                      key={`ms-${s.id}`}
                      type="button"
                      onClick={() => openPost(s.id)}
                      className="flex w-full items-center gap-2.5 rounded-xl bg-[#18181D] p-2 text-left"
                    >
                      <Music2 className="h-4 w-4 shrink-0 text-[#FF7A1A]" />
                      <span className="truncate text-[12.5px] font-medium text-white">
                        {s.track_title || s.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}

            {filteredArtists.length === 0 &&
              matchingVideos.length === 0 &&
              matchingSongs.length === 0 && (
                <p className="py-4 text-center text-[12px] text-[#A4A4AE]">
                  No matches found.
                </p>
              )}
          </section>
        )}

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
        {activeFeatured && (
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

          <div className="flex items-center justify-center gap-1.5 pt-0.5">
            {featuredReleases.map((release, idx) => {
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
        )}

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
                    if (!isMore) {
                      setSelectedGenre(genre);
                      setSearchQuery(genre);
                    }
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
            {allArtists.slice(0, 4).map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => openArtist(artist.id)}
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
