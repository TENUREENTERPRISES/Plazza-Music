import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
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
import { GENRES } from '../../data/genres';
import type { ExploreCategoryId, TabId } from '../../types/plazza';
import { SectionHeader } from '../ui/SectionHeader';
import { ArtistAvatar } from '../ui/ArtistAvatar';
import { MediaThumb } from '../ui/MediaThumb';
import { supabase } from '../../lib/supabase';
import { formatCompactCount } from '../../lib/formatCount';
import {
  usePlazzaData,
  type DbArtist,
  type DbPost,
} from '../../context/PlazzaDataContext';

interface DesktopExploreViewProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigate: (tab: TabId) => void;
  onOpenArtist: (artistId: string) => void;
  onOpenPost: (postId: string) => void;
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

export function DesktopExploreView({
  searchQuery,
  onSearchChange,
  onNavigate,
  onOpenArtist,
  onOpenPost,
}: DesktopExploreViewProps) {
  const {
    user,
    artists: dbArtists,
    posts: dbPosts,
    releases: dbReleases,
    hasInteraction,
    toggleInteraction,
  } = usePlazzaData();

  const [activeCategory, setActiveCategory] = useState<ExploreCategoryId>('trending');
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [isPlayingFeatured, setIsPlayingFeatured] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState('Pop');
  const [searchTab, setSearchTab] = useState<SearchFilterTab>('all');

  // Remote live search results from Supabase so brand-new accounts/videos always appear
  const [remoteArtists, setRemoteArtists] = useState<DbArtist[]>([]);
  const [remotePosts, setRemotePosts] = useState<DbPost[]>([]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  useEffect(() => {
    if (!trimmedQuery) {
      setRemoteArtists([]);
      setRemotePosts([]);
      return;
    }
    const safe = trimmedQuery.replace(/[,%()]/g, '');
    if (!safe) return;

    const timer = window.setTimeout(() => {
      void Promise.all([
        supabase
          .from('artists')
          .select('*')
          .or(
            `full_name.ilike.%${safe}%,display_name.ilike.%${safe}%,handle.ilike.%${safe}%,genre.ilike.%${safe}%`,
          )
          .limit(30),
        supabase
          .from('posts')
          .select('*')
          .eq('status', 'published')
          .or(
            `title.ilike.%${safe}%,track_title.ilike.%${safe}%,subtitle.ilike.%${safe}%,caption_line_1.ilike.%${safe}%,caption_line_2.ilike.%${safe}%`,
          )
          .limit(30),
      ]).then(([aRes, pRes]) => {
        if (!aRes.error && aRes.data) setRemoteArtists(aRes.data as DbArtist[]);
        if (!pRes.error && pRes.data) setRemotePosts(pRes.data as DbPost[]);
      });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const dbArtistMap = useMemo(
    () => new Map(dbArtists.map((a) => [a.id, a])),
    [dbArtists],
  );
  const featuredReleases = useMemo(
    () =>
      dbReleases.map((r) => ({
        id: r.id,
        artist: dbArtistMap.get(r.artist_id)?.full_name ?? 'Artist',
        title: r.title,
        subtitle: r.subtitle || r.release_type,
        imageUrl: r.cover_url,
      })),
    [dbReleases, dbArtistMap],
  );
  const activeFeatured = featuredReleases[featuredIndex] ?? featuredReleases[0] ?? null;

  // Merge catalog artists + live search artists uniquely
  const mergedArtists = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        displayName: string;
        fullName: string;
        handle: string;
        genre: string;
        avatarUrl: string;
        followers: string;
      }
    >();
    for (const a of [...dbArtists, ...remoteArtists]) {
      if (!map.has(a.id)) {
        map.set(a.id, {
          id: a.id,
          displayName: a.display_name,
          fullName: a.full_name,
          handle: a.handle,
          genre: a.genre,
          avatarUrl: a.avatar_url,
          followers:
            typeof a.followers_count === 'number' && a.followers_count > 0
              ? formatCompactCount(a.followers_count)
              : a.followers_label,
        });
      }
    }
    return Array.from(map.values());
  }, [dbArtists, remoteArtists]);

  const artistLookup = useMemo(
    () => new Map(mergedArtists.map((a) => [a.id, a])),
    [mergedArtists],
  );

  // Merge catalog posts + live search posts uniquely (published only)
  const mergedPosts = useMemo(() => {
    const map = new Map<string, DbPost>();
    for (const p of [...dbPosts, ...remotePosts]) {
      if (p.status === 'published' && !map.has(p.id)) {
        map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [dbPosts, remotePosts]);

  const filteredGenres = useMemo(() => {
    if (!trimmedQuery) return GENRES;
    return GENRES.filter((g) => g.toLowerCase().includes(trimmedQuery));
  }, [trimmedQuery]);

  const filteredArtists = useMemo(() => {
    if (!trimmedQuery) return mergedArtists;
    return mergedArtists.filter(
      (a) =>
        a.displayName.toLowerCase().includes(trimmedQuery) ||
        a.fullName.toLowerCase().includes(trimmedQuery) ||
        a.handle.toLowerCase().includes(trimmedQuery) ||
        a.genre.toLowerCase().includes(trimmedQuery),
    );
  }, [trimmedQuery, mergedArtists]);

  const matchingVideos = useMemo(() => {
    if (!trimmedQuery) return mergedPosts;
    return mergedPosts.filter((p) => {
      const artist = artistLookup.get(p.artist_id);
      const tagText = Array.isArray(p.tags)
        ? p.tags.map((t) => t.label).join(' ')
        : '';
      return (
        p.title.toLowerCase().includes(trimmedQuery) ||
        p.subtitle.toLowerCase().includes(trimmedQuery) ||
        p.caption_line_1.toLowerCase().includes(trimmedQuery) ||
        p.caption_line_2.toLowerCase().includes(trimmedQuery) ||
        p.track_title.toLowerCase().includes(trimmedQuery) ||
        tagText.toLowerCase().includes(trimmedQuery) ||
        (artist?.fullName.toLowerCase().includes(trimmedQuery) ?? false) ||
        (artist?.handle.toLowerCase().includes(trimmedQuery) ?? false) ||
        (artist?.genre.toLowerCase().includes(trimmedQuery) ?? false)
      );
    });
  }, [mergedPosts, trimmedQuery, artistLookup]);

  const matchingSongs = useMemo(() => {
    if (!trimmedQuery) return mergedPosts;
    return mergedPosts.filter((p) => {
      const artist = artistLookup.get(p.artist_id);
      return (
        p.track_title.toLowerCase().includes(trimmedQuery) ||
        p.title.toLowerCase().includes(trimmedQuery) ||
        (artist?.genre.toLowerCase().includes(trimmedQuery) ?? false) ||
        (artist?.fullName.toLowerCase().includes(trimmedQuery) ?? false)
      );
    });
  }, [mergedPosts, trimmedQuery, artistLookup]);

  const browseVideoCards = useMemo(
    () =>
      mergedPosts.map((p) => ({
        id: p.id,
        title: p.title,
        views: p.views_label,
        thumbnailUrl: p.media_url,
        objectPosition: p.object_position || 'center',
      })),
    [mergedPosts],
  );

  const cycleFeatured = (delta: number) => {
    if (featuredReleases.length === 0) return;
    setFeaturedIndex(
      (idx) => (idx + delta + featuredReleases.length) % featuredReleases.length,
    );
    setIsPlayingFeatured(false);
  };

  const showArtists =
    (searchTab === 'all' || searchTab === 'artists') && filteredArtists.length > 0;
  const showVideos =
    (searchTab === 'all' || searchTab === 'videos') && matchingVideos.length > 0;
  const showSongs =
    (searchTab === 'all' || searchTab === 'songs') && matchingSongs.length > 0;

  return (
    <div className="no-scrollbar h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-7 px-8 pb-12 pt-6">
        {/* Top Header + Search + Category Pills */}
        <header className="space-y-4 pr-56">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-[30px] font-bold leading-none tracking-[-0.025em] text-white">
                Explore
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[#A4A4AE]">
                Trending music, rising artists, genres and new releases.
              </p>
            </div>

            <label className="flex h-[42px] w-full max-w-[380px] items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#141418]/90 px-4 transition-colors focus-within:border-[#FF7A1A]/70 focus-within:shadow-[0_0_0_3px_rgba(255,107,26,0.14)]">
              <Search className="h-[17px] w-[17px] shrink-0 text-[#A4A4AE]" strokeWidth={1.9} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search artists, @handles, songs, videos, genres..."
                className="w-full bg-transparent text-[13.5px] text-white placeholder-[#8E8E98] outline-none"
              />
              {isSearching && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="rounded-full p-0.5 text-[#A4A4AE] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {CATEGORIES.map(({ id, label, icon: Icon }) => {
              const isActive = activeCategory === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveCategory(id)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-all active:scale-95 ${
                    isActive
                      ? 'border border-[#FF7A1A]/75 bg-[#FF7A1A]/18 text-[#FFB076] shadow-[0_0_16px_rgba(255,107,26,0.28)]'
                      : 'border border-white/[0.1] bg-[#141418]/90 text-[#E5E5EA] hover:border-white/25'
                  }`}
                >
                  <Icon
                    strokeWidth={1.9}
                    className={`h-4 w-4 ${isActive ? 'text-[#FF8A38]' : 'text-[#C8C8D0]'}`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Instant Live Search Results with 4 Categories: All / Videos / Artists / Songs */}
        {isSearching && (
          <section className="space-y-5 rounded-[22px] border border-[#FF7A1A]/35 bg-[#121216]/95 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.55)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[19px] font-bold text-white">
                  Results for &ldquo;{searchQuery.trim()}&rdquo;
                </h2>
                <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                  {matchingVideos.length} videos · {filteredArtists.length} artists ·{' '}
                  {matchingSongs.length} songs
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="rounded-full border border-white/15 bg-[#1A1A20] px-3.5 py-1.5 text-[12px] font-medium text-[#E5E5EA] hover:border-white/30"
              >
                Clear
              </button>
            </div>

            {/* Category Tabs: All | Videos | Artists | Songs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-3">
              {SEARCH_TABS.map((tab) => {
                const active = searchTab === tab.id;
                const count =
                  tab.id === 'all'
                    ? filteredArtists.length + matchingVideos.length
                    : tab.id === 'videos'
                      ? matchingVideos.length
                      : tab.id === 'artists'
                        ? filteredArtists.length
                        : matchingSongs.length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSearchTab(tab.id)}
                    className={`rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_14px_rgba(255,107,26,0.35)]'
                        : 'border border-white/[0.08] bg-[#18181D] text-[#C8C8D0] hover:text-white'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            {!showArtists && !showVideos && !showSongs ? (
              <div className="rounded-2xl border border-dashed border-white/12 py-10 text-center">
                <p className="text-[14.5px] font-semibold text-white">
                  No matches found
                </p>
                <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
                  Try searching by artist name, @handle, video title, song title, caption, or genre.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {showArtists && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                      Artists ({filteredArtists.length})
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredArtists.map((artist) => {
                        const isFollowed = hasInteraction('artist', artist.id, 'follow');
                        const isSelf = Boolean(user && artist.id === user.id);
                        return (
                          <div
                            key={artist.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#18181D] p-3 transition-colors hover:border-[#FF7A1A]/45"
                          >
                            <button
                              type="button"
                              onClick={() => onOpenArtist(artist.id)}
                              className="flex min-w-0 flex-1 items-center gap-3 text-left"
                            >
                              <ArtistAvatar
                                src={artist.avatarUrl}
                                alt={artist.fullName}
                                size={48}
                                ring
                              />
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-white">
                                  {artist.fullName}
                                </p>
                                <p className="truncate text-[12px] text-[#A4A4AE]">
                                  {artist.handle} · {artist.genre}
                                </p>
                              </div>
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() =>
                                  void toggleInteraction('artist', artist.id, 'follow')
                                }
                                className={`shrink-0 rounded-full px-3.5 py-1 text-[11.5px] font-semibold ${
                                  isFollowed
                                    ? 'border border-white/20 bg-white/10 text-white'
                                    : 'bg-[#FF7A1A]/20 text-[#FFB076] hover:bg-[#FF7A1A]/30'
                                }`}
                              >
                                {isFollowed ? 'Following' : 'Follow'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showVideos && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                      Videos ({matchingVideos.length})
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {matchingVideos.map((post) => {
                        const artist = artistLookup.get(post.artist_id);
                        return (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => onOpenPost(post.id)}
                            className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-colors hover:border-[#FF7A1A]/45"
                          >
                            <MediaThumb
                              src={post.media_url}
                              alt={post.title}
                              style={{ objectPosition: post.object_position || 'center' }}
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"
                            />
                            <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-[13.5px] font-semibold text-white">
                                  {post.title}
                                </p>
                                <p className="truncate text-[11px] text-[#B4B4BE]">
                                  {artist?.fullName || 'Artist'} · {post.views_label} views
                                </p>
                              </div>
                              <Play className="h-4 w-4 shrink-0 fill-white text-white" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showSongs && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                      Songs ({matchingSongs.length})
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {matchingSongs.map((song) => {
                        const artist = artistLookup.get(song.artist_id);
                        return (
                          <button
                            key={`song-${song.id}`}
                            type="button"
                            onClick={() => onOpenPost(song.id)}
                            className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#18181D] p-2.5 text-left transition-colors hover:border-[#FF7A1A]/45"
                          >
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-black">
                              <MediaThumb
                                src={song.media_url}
                                alt={song.track_title || song.title}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13.5px] font-semibold text-white">
                                {song.track_title || song.title}
                              </p>
                              <p className="flex items-center gap-1 truncate text-[11.5px] text-[#A4A4AE]">
                                <Music2 className="h-3 w-3 shrink-0 text-[#FF7A1A]" />
                                {artist?.fullName || 'Artist'} · {artist?.genre || 'Music'}
                              </p>
                            </div>
                            <Play className="h-4 w-4 shrink-0 fill-white text-white" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Widescreen Featured Release Hero Banner */}
        {activeFeatured && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionHeader title="Featured Release" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => cycleFeatured(-1)}
                aria-label="Previous release"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#141418] text-white transition-colors hover:border-[#FF7A1A]/50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleFeatured(1)}
                aria-label="Next release"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#141418] text-white transition-colors hover:border-[#FF7A1A]/50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative h-[280px] w-full overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#131317] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
            <img
              src={activeFeatured.imageUrl}
              alt={`${activeFeatured.artist} — ${activeFeatured.title}`}
              className="h-full w-full object-cover object-center transition-all duration-500"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(9,9,11,0.92) 0%, rgba(9,9,11,0.52) 45%, rgba(9,9,11,0.18) 100%)',
              }}
            />
            <div className="absolute inset-y-0 left-0 flex flex-col justify-end p-8">
              <span className="mb-2 inline-flex w-fit items-center rounded-full border border-[#FF7A1A]/60 bg-[#FF7A1A]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FFC091]">
                {activeFeatured.subtitle}
              </span>
              <h2 className="font-display text-[34px] font-bold leading-tight text-white">
                {activeFeatured.artist}
              </h2>
              <p className="mt-1 text-[16px] text-[#E5E5EA]/90">
                {activeFeatured.title}
              </p>
              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlayingFeatured((p) => !p)}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF8B3D] to-[#E95606] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_0_20px_rgba(255,107,26,0.5)] transition-transform active:scale-95"
                >
                  {isPlayingFeatured ? (
                    <>
                      <Pause className="h-4 w-4 fill-white" />
                      <span>Playing</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-white" />
                      <span>Play Now</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-[13.5px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/15"
                >
                  View Artist
                </button>
              </div>
            </div>

            <div className="absolute bottom-5 right-6 flex items-center gap-2">
              {featuredReleases.map((rel, idx) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setFeaturedIndex(idx);
                    setIsPlayingFeatured(false);
                  }}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-[6px] rounded-full transition-all ${
                    idx === featuredIndex
                      ? 'w-5 bg-[#FF7A1A] shadow-[0_0_10px_rgba(255,122,26,0.8)]'
                      : 'w-[6px] bg-white/35 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          </div>
        </section>
        )}

        {/* Genres Pill Row */}
        <section className="space-y-3">
          <SectionHeader title="Genres" actionLabel="See All" />
          <div className="flex flex-wrap items-center gap-2.5">
            {filteredGenres.map((genre) => {
              const isSelected = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => {
                    setSelectedGenre(genre);
                    if (genre !== 'More') onSearchChange(genre);
                  }}
                  className={`rounded-full px-5 py-2 text-[13px] font-medium transition-all active:scale-95 ${
                    isSelected
                      ? 'border border-[#FF7A1A] bg-[#FF7A1A]/18 text-white shadow-[0_0_14px_rgba(255,107,26,0.28)]'
                      : 'border border-white/[0.1] bg-[#141418]/90 text-[#E5E5EA] hover:border-white/25'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </section>

        {/* Trending Artists — 4-Column Desktop Grid */}
        <section className="space-y-3">
          <SectionHeader
            title="Trending Artists"
            actionLabel="See All"
            onAction={() => onNavigate('profile')}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {mergedArtists.map((artist) => {
              const isFollowed = hasInteraction('artist', artist.id, 'follow');
              const isSelf = Boolean(user && artist.id === user.id);
              return (
                <div
                  key={artist.id}
                  className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#131317]/90 p-5 text-center transition-colors hover:border-[#FF7A1A]/40"
                >
                  <ArtistAvatar
                    src={artist.avatarUrl}
                    alt={artist.fullName}
                    size={84}
                    ring
                    onClick={() => onOpenArtist(artist.id)}
                  />
                  <button
                    type="button"
                    onClick={() => onOpenArtist(artist.id)}
                    className="font-display mt-3.5 text-[15.5px] font-semibold text-white hover:text-[#FFB076]"
                  >
                    {artist.fullName}
                  </button>
                  <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                    {artist.handle} · {artist.genre}
                  </p>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => void toggleInteraction('artist', artist.id, 'follow')}
                      className={`mt-3.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition-all active:scale-95 ${
                        isFollowed
                          ? 'border border-white/20 bg-white/10 text-white'
                          : 'border border-[#FF7A1A]/80 bg-[#FF7A1A]/15 text-[#FFB076] hover:bg-[#FF7A1A]/25'
                      }`}
                    >
                      {isFollowed ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Trending Videos — 3-Column Desktop Grid */}
        <section className="space-y-3">
          <SectionHeader
            title="Trending Music Videos"
            actionLabel="Open Feed"
            onAction={() => onNavigate('discover')}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {browseVideoCards.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenPost(item.id)}
                className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-all hover:border-[#FF7A1A]/45"
              >
                <MediaThumb
                  src={item.thumbnailUrl}
                  alt={item.title}
                  style={{ objectPosition: item.objectPosition ?? 'center' }}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0) 30%, rgba(9,9,11,0.9) 100%)',
                  }}
                />
                <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                  <div>
                    <p className="text-[14.5px] font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-[#B4B4BE]">{item.views} views</p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors group-hover:bg-[#FF7A1A]">
                    <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
