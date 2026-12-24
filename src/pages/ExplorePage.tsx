import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioWaveform,
  Bell,
  Calendar,
  ChevronRight,
  Eye,
  Flame,
  Heart,
  ListMusic,
  MoreHorizontal,
  Music2,
  Play,
  Repeat,
  Scan,
  Search,
  Trophy,
  User,
  Video,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { TabId } from '../types/plazza';
import { PlazzaLogo } from '../components/ui/PlazzaLogo';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { MediaThumb } from '../components/ui/MediaThumb';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { openReportContentModal } from '../components/report/ReportContentModal';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface ExplorePageProps {
  onNavigate: (tab: TabId) => void;
}

type SearchFilterTab = 'all' | 'videos' | 'artists' | 'songs';
type ExploreCategoryTab = 'for-you' | 'releases' | 'artists' | 'playlists';
type TrendingFilterTab = 'songs' | 'videos' | 'playlists';
type LeaderboardMetric = 'followers' | 'likes' | 'views';

const CATEGORY_TILES: {
  id: ExploreCategoryTab;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'for-you', label: 'For You', icon: Flame },
  { id: 'releases', label: 'Releases', icon: Calendar },
  { id: 'artists', label: 'Artists', icon: User },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
];

const SEARCH_TABS: { id: SearchFilterTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'videos', label: 'Videos' },
  { id: 'artists', label: 'Artists' },
  { id: 'songs', label: 'Songs' },
];

const HERO_SLIDES = [
  {
    eyebrow: 'PLAZZA RANKINGS',
    title: 'Explore Rising Talent',
    body: 'Discover top accounts, fastest growing artists and the most liked music on PLAZZA.',
    cta: 'View Rankings',
    image: '/images/live-concert.jpg',
  },
  {
    eyebrow: 'NEW RELEASES',
    title: 'Fresh Studio Drops',
    body: 'Stream newly uploaded sessions, live vocals, and original tracks from rising creators.',
    cta: 'Explore Drops',
    image: '/images/kairo-desktop-live.jpg',
  },
  {
    eyebrow: 'COMMUNITY PICKS',
    title: 'Top Curated Sounds',
    body: 'Save your favourite performances and listen anywhere with background playlist playback.',
    cta: 'Open Feed',
    image: '/images/skyline-silhouette.jpg',
  },
];

const FALLBACK_PLAYLIST_COVERS = [
  '/images/live-concert.jpg',
  '/images/skyline-silhouette.jpg',
  '/images/studio-headphones.jpg',
  '/images/noah-featured.jpg',
];

export function ExplorePage({ onNavigate }: ExplorePageProps) {
  const {
    user,
    artists: dbArtists,
    posts: dbPosts,
    playlists: dbPlaylists,
    currentArtist,
    setViewingArtistId,
    setSelectedPostId,
    openNotifications,
    unreadNotificationsCount,
    hasInteraction,
    toggleInteraction,
    getPlaylistPostIds,
    openFeedCollection,
    startAudioQueue,
  } = usePlazzaData();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchTab, setSearchTab] = useState<SearchFilterTab>('all');
  const [activeCategory, setActiveCategory] = useState<ExploreCategoryTab>('for-you');
  const [heroIndex, setHeroIndex] = useState(0);
  const [trendingTab, setTrendingTab] = useState<TrendingFilterTab>('songs');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardMetric, setLeaderboardMetric] =
    useState<LeaderboardMetric>('followers');
  const trendingSectionRef = useRef<HTMLElement | null>(null);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const allArtists = useMemo(
    () =>
      dbArtists.map((a) => ({
        id: a.id,
        displayName: a.display_name || a.full_name,
        fullName: a.full_name,
        handle: a.handle,
        genre: a.genre,
        verified: a.verified,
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

  const topPlaylistsCards = useMemo(() => {
    return dbPlaylists.map((pl, idx) => {
      const postIds = getPlaylistPostIds(pl.id);
      const count = postIds.length || pl.track_count || 0;
      return {
        id: pl.id,
        title: pl.title,
        subtitle: `${count} ${count === 1 ? 'track' : 'tracks'}`,
        coverUrl:
          pl.cover_url ||
          FALLBACK_PLAYLIST_COVERS[idx % FALLBACK_PLAYLIST_COVERS.length],
        postIds,
      };
    });
  }, [dbPlaylists, getPlaylistPostIds]);

  const trendingRows = useMemo(() => {
    if (trendingTab === 'playlists') {
      return topPlaylistsCards.slice(0, 5).map((pl) => ({
        id: pl.id,
        title: pl.title,
        subtitle: pl.subtitle,
        mediaUrl: pl.coverUrl,
        postId: pl.postIds[0] ?? null,
        playlistPostIds: pl.postIds,
      }));
    }
    const sorted = [...publishedPosts].sort(
      (a, b) => (b.likes_count ?? 0) - (a.likes_count ?? 0),
    );
    return sorted.slice(0, 6).map((p) => {
      const artist = artistLookup.get(p.artist_id);
      return {
        id: p.id,
        title:
          trendingTab === 'songs'
            ? p.track_title || p.title
            : p.title || p.caption_line_1,
        subtitle: artist?.fullName ?? 'PLAZZA Artist',
        mediaUrl: p.mobile_media_url || p.media_url,
        postId: p.id,
        playlistPostIds: null as string[] | null,
      };
    });
  }, [trendingTab, topPlaylistsCards, publishedPosts, artistLookup]);

  const rankedAccounts = useMemo(() => {
    const likesByArtist = new Map<string, number>();
    const viewsByArtist = new Map<string, number>();
    const postsByArtist = new Map<string, number>();
    for (const p of publishedPosts) {
      const aid = p.artist_id;
      likesByArtist.set(aid, (likesByArtist.get(aid) ?? 0) + (p.likes_count ?? 0));
      viewsByArtist.set(aid, (viewsByArtist.get(aid) ?? 0) + (p.views_count ?? 0));
      postsByArtist.set(aid, (postsByArtist.get(aid) ?? 0) + 1);
    }

    const enriched = allArtists.map((a) => {
      const followersNum = parseInt(a.followers.replace(/[^0-9]/g, ''), 10) || 0;
      const totalLikes = likesByArtist.get(a.id) ?? 0;
      const totalViews = viewsByArtist.get(a.id) ?? 0;
      const postCount = postsByArtist.get(a.id) ?? 0;
      return {
        ...a,
        followersNum,
        totalLikes,
        totalViews,
        postCount,
      };
    });

    return enriched.sort((a, b) => {
      if (leaderboardMetric === 'likes') {
        return b.totalLikes - a.totalLikes || b.followersNum - a.followersNum;
      }
      if (leaderboardMetric === 'views') {
        return b.totalViews - a.totalViews || b.totalLikes - a.totalLikes;
      }
      return b.followersNum - a.followersNum || b.totalLikes - a.totalLikes;
    });
  }, [allArtists, publishedPosts, leaderboardMetric]);

  const openArtist = (id: string) => {
    setViewingArtistId(id);
    onNavigate('profile');
  };

  const openPost = (id: string) => {
    setSelectedPostId(id);
    onNavigate('discover');
  };

  const activeSlide = HERO_SLIDES[heroIndex] ?? HERO_SLIDES[0];

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#070709]">
      {/* Blurred Stadium Lights & Spotlights Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Blurred arena / stadium concert backdrop */}
        <img
          src="/images/live-concert.jpg"
          alt=""
          className="absolute inset-0 h-full w-full scale-110 object-cover object-top opacity-[0.22] blur-[32px]"
        />
        {/* Tilted stadium floodlight bank at top center-right */}
        <div className="absolute left-[42%] top-[18px] flex rotate-[28deg] items-center gap-2.5 opacity-85 blur-[5px]">
          <span className="h-[18px] w-[26px] rounded-md bg-white/95 shadow-[0_0_24px_rgba(220,235,255,0.95)]" />
          <span className="h-[18px] w-[26px] rounded-md bg-white/90 shadow-[0_0_24px_rgba(220,235,255,0.9)]" />
          <span className="h-[18px] w-[26px] rounded-md bg-white/85 shadow-[0_0_24px_rgba(220,235,255,0.85)]" />
        </div>
        {/* Sweeping diagonal volumetric spotlight beam */}
        <div
          className="absolute -right-12 -top-10 h-[340px] w-[360px] rotate-[28deg] opacity-65 blur-[42px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(225, 238, 255, 0.42) 0%, rgba(150, 180, 225, 0.2) 48%, rgba(7, 7, 9, 0) 100%)',
          }}
        />
        {/* Warm amber arena stage glow lower down */}
        <div
          className="absolute -left-12 top-[34%] h-[280px] w-[320px] rounded-full opacity-35 blur-[68px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 118, 26, 0.55) 0%, rgba(229, 82, 8, 0.16) 52%, rgba(7, 7, 9, 0) 78%)',
          }}
        />
        {/* Dark vignette for crisp readability */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(7,7,9,0.28) 0%, rgba(7,7,9,0.62) 38%, rgba(7,7,9,0.86) 72%, rgba(7,7,9,0.96) 100%)',
          }}
        />
      </div>

      {/* Main Scrollable Content */}
      <div className="no-scrollbar relative z-10 flex-1 overflow-y-auto px-4 pb-5">
        {/* Top Brand + Notifications + Avatar Row */}
        <header className="safe-pt flex items-center justify-between pb-1">
          <div className="flex items-center gap-2">
            <PlazzaLogo className="h-[22px] w-[22px]" />
            <span className="font-display text-[15px] font-bold tracking-[0.04em] text-white">
              PLAZZA{' '}
              <span className="font-semibold tracking-normal text-[#F04438]">
                Music
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={openNotifications}
              aria-label="Notifications"
              className="relative text-white/95 transition-opacity hover:opacity-80 active:scale-95"
            >
              <Bell className="h-[22px] w-[22px]" strokeWidth={1.85} />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -right-[1px] -top-[1px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setViewingArtistId(null);
                onNavigate('profile');
              }}
              aria-label="Open profile"
              className="flex h-[34px] w-[34px] items-center justify-center overflow-hidden rounded-full border-[1.5px] border-[#FF7A1A] bg-[#16161B] p-[1.5px] active:scale-95"
            >
              {currentArtist?.avatar_url ? (
                <img
                  src={currentArtist.avatar_url}
                  alt={currentArtist.full_name}
                  className="h-full w-full rounded-full object-cover object-top"
                />
              ) : (
                <User className="h-4 w-4 text-[#D4D4DC]" />
              )}
            </button>
          </div>
        </header>

        {/* Page Title + Subtitle */}
        <div className="mt-1">
          <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-[-0.025em] text-white">
            Discover
          </h1>
          <p className="mt-1 text-[13px] font-normal text-[#B8B8C2]">
            Find, listen, watch and explore.
          </p>
        </div>

        {/* Search Input Pill */}
        <div className="mt-3.5">
          <label className="flex h-[44px] w-full items-center gap-2.5 rounded-full border border-white/[0.12] bg-[#15151A]/90 px-3.5 backdrop-blur-md transition-colors focus-within:border-[#FF7A1A]/65">
            <Search
              className="h-[18px] w-[18px] shrink-0 text-[#A4A4AE]"
              strokeWidth={1.9}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search artists, songs, videos, playlists..."
              className="w-full bg-transparent text-[13.5px] text-white placeholder-[#8E8E98] outline-none"
            />
            {isSearching ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="rounded-full p-0.5 text-[#A4A4AE] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <Scan
                className="h-[18px] w-[18px] shrink-0 text-[#B4B4BE]"
                strokeWidth={1.8}
              />
            )}
          </label>
        </div>

        {/* Live Search Results Panel */}
        {isSearching && (
          <section className="mt-3.5 space-y-3 rounded-2xl border border-[#FF7A1A]/35 bg-[#121216] p-3.5">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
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
                      <ArtistAvatar
                        src={a.avatarUrl}
                        alt={a.fullName}
                        size={38}
                        ring
                      />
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
                  {matchingVideos.slice(0, 6).map((v) => {
                    const creator = artistLookup.get(v.artist_id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => openPost(v.id)}
                        className="flex w-full items-center gap-3 rounded-xl bg-[#18181D] p-2 text-left"
                      >
                        <MediaThumb
                          src={v.mobile_media_url || v.media_url}
                          alt={v.title}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {v.title}
                          </p>
                          <p className="truncate text-[11px] text-[#A4A4AE]">
                            {creator?.fullName ?? 'Creator'} · {v.track_title}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            {(searchTab === 'all' || searchTab === 'songs') &&
              matchingSongs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[#FF9B4A]">
                    Songs
                  </p>
                  {matchingSongs.slice(0, 6).map((s) => {
                    const creator = artistLookup.get(s.artist_id);
                    return (
                      <button
                        key={`song-${s.id}`}
                        type="button"
                        onClick={() => openPost(s.id)}
                        className="flex w-full items-center gap-3 rounded-xl bg-[#18181D] p-2 text-left"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF7A1A]/15 text-[#FF8A38]">
                          <Music2 className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {s.track_title || s.title}
                          </p>
                          <p className="truncate text-[11px] text-[#A4A4AE]">
                            {creator?.fullName ?? 'Artist'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            {filteredArtists.length === 0 &&
              matchingVideos.length === 0 &&
              matchingSongs.length === 0 && (
                <p className="py-2 text-center text-[12.5px] text-[#9A9AA4]">
                  No results found for &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
          </section>
        )}

        {/* Hero Banner Card — PLAZZA RANKINGS */}
        <section className="relative mt-4 h-[172px] w-full overflow-hidden rounded-[20px] border border-white/[0.12] bg-[#0D0D11]">
          <img
            src={activeSlide.image}
            alt={activeSlide.title}
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(10,10,13,0.97) 0%, rgba(10,10,13,0.86) 44%, rgba(10,10,13,0.28) 76%, rgba(10,10,13,0.12) 100%)',
            }}
          />
          <div className="relative z-10 flex h-full flex-col justify-between p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FF8A38]">
                {activeSlide.eyebrow}
              </p>
              <h2 className="font-display mt-1 text-[21px] font-bold leading-tight tracking-[-0.015em] text-white">
                {activeSlide.title}
              </h2>
              <p className="mt-1.5 max-w-[198px] text-[12px] leading-[1.35] text-[#D4D4DC]">
                {activeSlide.body}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A1A] to-[#F25C05] px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0_0_16px_rgba(255,107,26,0.4)] transition-transform active:scale-95"
              >
                <span>{activeSlide.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>

              <div className="flex items-center gap-1.5 pr-1">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.eyebrow}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setHeroIndex(idx)}
                    className={`h-[6px] w-[6px] rounded-full transition-colors ${
                      idx === heroIndex ? 'bg-[#FF7A1A]' : 'bg-white/35'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4 Category Tiles */}
        <section className="mt-3.5 grid grid-cols-4 gap-2">
          {CATEGORY_TILES.map(({ id, label, icon: Icon }) => {
            const isActive = activeCategory === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveCategory(id);
                  if (id === 'playlists') setTrendingTab('playlists');
                  else if (id === 'releases') setTrendingTab('songs');
                }}
                className={`flex h-[58px] flex-col items-center justify-center gap-1 rounded-[14px] border transition-all active:scale-95 ${
                  isActive
                    ? 'border-[#FF7A1A] bg-gradient-to-b from-[#3A1C0A] to-[#1A0D06] text-white shadow-[0_0_14px_rgba(255,107,26,0.22)]'
                    : 'border-white/[0.1] bg-[#141418] text-[#D4D4DC] hover:border-white/20'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${
                    isActive ? 'text-white' : 'text-[#E5E5EA]'
                  }`}
                  strokeWidth={1.9}
                />
                <span className="text-[11px] font-medium leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </section>

        {/* Category-Filtered Views */}
        {activeCategory === 'releases' && (
          <section className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-[17px] font-bold text-white">
                  New Releases
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#9A9AA4]">
                  Latest uploaded songs and music videos on PLAZZA.
                </p>
              </div>
              <span className="text-[11.5px] font-medium text-[#FF8A38]">
                {publishedPosts.length} drops
              </span>
            </div>

            {publishedPosts.length === 0 ? (
              <p className="rounded-2xl border border-white/[0.08] bg-[#111115]/90 py-10 text-center text-[13px] text-[#9A9AA4]">
                No releases published yet.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.07] overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#111115]/95">
                {publishedPosts.map((post) => {
                  const creator = artistLookup.get(post.artist_id);
                  const isLiked = hasInteraction('post', post.id, 'like');
                  return (
                    <div
                      key={post.id}
                      onClick={() => openPost(post.id)}
                      className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
                    >
                      <MediaThumb
                        src={post.mobile_media_url || post.media_url}
                        alt={post.title}
                        className="h-[46px] w-[46px] shrink-0 rounded-[10px] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {post.track_title || post.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#9A9AA4]">
                          {creator?.fullName ?? 'PLAZZA Artist'} ·{' '}
                          {post.views_label || '0'} views
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleInteraction('post', post.id, 'like');
                        }}
                        aria-label={isLiked ? 'Unlike' : 'Like'}
                        className="p-1.5 text-white/80 active:scale-90"
                      >
                        <Heart
                          className={`h-[17px] w-[17px] ${
                            isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'text-white/80'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeCategory === 'artists' && (
          <section className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-[17px] font-bold text-white">
                  Rising Artists
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#9A9AA4]">
                  Tap any artist to view their full profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF8A38]"
              >
                <Trophy className="h-3.5 w-3.5" />
                Rankings
              </button>
            </div>

            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#111115]/95">
              {rankedAccounts.map((artist) => {
                const isOwn = Boolean(user && artist.id === user.id);
                const isFollowed = hasInteraction('artist', artist.id, 'follow');
                return (
                  <div
                    key={artist.id}
                    onClick={() => openArtist(artist.id)}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
                  >
                    <span className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-[#FF7A1A] p-[1.5px]">
                      <img
                        src={artist.avatarUrl}
                        alt={artist.fullName}
                        className="h-full w-full rounded-full object-cover object-top"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {artist.fullName}
                        </p>
                        {artist.verified && (
                          <VerifiedBadge variant="orange" className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-[#9A9AA4]">
                        {artist.handle} · {artist.followersNum} followers ·{' '}
                        {artist.totalLikes} likes
                      </p>
                    </div>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleInteraction('artist', artist.id, 'follow');
                        }}
                        className={`shrink-0 rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-all active:scale-95 ${
                          isFollowed
                            ? 'border border-white/20 bg-white/10 text-white'
                            : 'border border-[#FF7A1A]/85 bg-[#FF7A1A]/20 text-[#FFB076]'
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
        )}

        {activeCategory === 'playlists' && (
          <section className="mt-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-[17px] font-bold text-white">
                  All Playlists
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#9A9AA4]">
                  Real curated playlists from PLAZZA creators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-[12px] font-semibold text-[#FF8A38]"
              >
                Create +
              </button>
            </div>

            {topPlaylistsCards.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#111115]/90 p-6 text-center">
                <p className="text-[13.5px] font-semibold text-white">
                  No playlists yet
                </p>
                <p className="mt-1 text-[12px] text-[#9A9AA4]">
                  Create your first playlist from any video or your Profile.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {topPlaylistsCards.map((pl) => (
                  <div
                    key={pl.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (pl.postIds.length > 0) {
                        openFeedCollection(pl.title, pl.postIds);
                      } else {
                        onNavigate('profile');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (pl.postIds.length > 0) {
                          openFeedCollection(pl.title, pl.postIds);
                        } else {
                          onNavigate('profile');
                        }
                      }
                    }}
                    className="relative aspect-square cursor-pointer overflow-hidden rounded-[16px] border border-white/[0.1] bg-[#141418] text-left transition-transform active:scale-95"
                  >
                    <MediaThumb
                      src={pl.coverUrl}
                      alt={pl.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(8,8,10,0.08) 0%, rgba(8,8,10,0.45) 52%, rgba(8,8,10,0.92) 100%)',
                      }}
                    />
                    <div className="relative z-10 flex h-full flex-col justify-end p-3">
                      <p className="truncate text-[13px] font-bold text-white">
                        {pl.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[11px] text-[#C8C8D0]">
                          {pl.subtitle}
                        </span>
                        <button
                          type="button"
                          aria-label={`Play ${pl.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (pl.postIds.length > 0) {
                              startAudioQueue(pl.title, pl.postIds, 0);
                            } else {
                              onNavigate('profile');
                            }
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/65 bg-black/50 text-white"
                        >
                          <Play className="h-3 w-3 translate-x-[0.5px] fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeCategory === 'for-you' && (
        <>
        {/* Top Playlists Section */}
        <section className="mt-5">
          <div className="mb-2.5 flex items-end justify-between">
            <div>
              <h2 className="font-display text-[17px] font-bold leading-tight text-white">
                Top Playlists
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#9A9AA4]">
                The most played and liked playlists on PLAZZA.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-[#FF8A38] hover:text-[#FFB076]"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>

          {topPlaylistsCards.length === 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-white/[0.1] bg-[#141418]/85 px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white">
                  No playlists yet
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#9A9AA4]">
                  Create a playlist from any video or your Profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="shrink-0 rounded-full border border-[#FF7A1A]/75 bg-[#FF7A1A]/15 px-3.5 py-1.5 text-[11.5px] font-semibold text-[#FFB076]"
              >
                Playlists
              </button>
            </div>
          ) : (
            <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4">
              {topPlaylistsCards.map((pl) => (
                <div
                  key={pl.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (pl.postIds.length > 0) {
                      openFeedCollection(pl.title, pl.postIds);
                    } else {
                      onNavigate('profile');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (pl.postIds.length > 0) {
                        openFeedCollection(pl.title, pl.postIds);
                      } else {
                        onNavigate('profile');
                      }
                    }
                  }}
                  className="relative h-[120px] w-[114px] shrink-0 cursor-pointer overflow-hidden rounded-[14px] border border-white/[0.1] bg-[#141418] text-left transition-transform active:scale-95"
                >
                  <MediaThumb
                    src={pl.coverUrl}
                    alt={pl.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(8,8,10,0.08) 0%, rgba(8,8,10,0.45) 52%, rgba(8,8,10,0.92) 100%)',
                    }}
                  />
                  <div className="relative z-10 flex h-full flex-col justify-end p-2">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-[11.5px] font-semibold leading-tight text-white">
                        {pl.title}
                      </span>
                      <VerifiedBadge
                        variant="orange"
                        className="h-[11px] w-[11px]"
                      />
                    </div>
                    <div className="mt-0.5 flex items-center justify-between">
                      <span className="truncate text-[10px] text-[#C8C8D0]">
                        {pl.subtitle}
                      </span>
                      <button
                        type="button"
                        aria-label={`Play ${pl.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (pl.postIds.length > 0) {
                            startAudioQueue(pl.title, pl.postIds, 0);
                          } else {
                            onNavigate('profile');
                          }
                        }}
                        className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border border-white/65 bg-black/50 text-white hover:border-[#FF7A1A]"
                      >
                        <Play className="h-2.5 w-2.5 translate-x-[0.5px] fill-current" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* For You — Daily Mix & On Repeat */}
        <section className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="font-display text-[17px] font-bold leading-tight text-white">
              For You
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-[#FF8A38] hover:text-[#FFB076]"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Daily Mix */}
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="relative h-[82px] overflow-hidden rounded-[16px] border border-white/[0.12] bg-[#121216] p-3 text-left transition-transform active:scale-95"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 95% 85% at 78% 12%, rgba(255, 118, 28, 0.72) 0%, rgba(220, 68, 12, 0.34) 44%, rgba(18, 18, 22, 0.92) 82%)',
                }}
              />
              <div className="relative z-10 flex h-full flex-col justify-between">
                <AudioWaveform
                  className="h-[16px] w-[16px] text-white/95"
                  strokeWidth={2}
                />
                <div className="flex items-end justify-between gap-1">
                  <div className="min-w-0">
                    <p className="font-display truncate text-[14px] font-bold leading-tight text-white">
                      Daily Mix
                    </p>
                    <p className="truncate text-[10.5px] text-[#D4D4DC]">
                      Your personal mix
                    </p>
                  </div>
                  <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full border border-white/65 bg-black/35 text-white">
                    <Play className="h-2.5 w-2.5 translate-x-[0.5px] fill-current" />
                  </span>
                </div>
              </div>
            </button>

            {/* On Repeat */}
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="relative h-[82px] overflow-hidden rounded-[16px] border border-white/[0.12] bg-[#121216] p-3 text-left transition-transform active:scale-95"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 95% 85% at 78% 12%, rgba(40, 178, 255, 0.65) 0%, rgba(16, 108, 196, 0.32) 44%, rgba(18, 18, 22, 0.92) 82%)',
                }}
              />
              <div className="relative z-10 flex h-full flex-col justify-between">
                <Repeat
                  className="h-[16px] w-[16px] text-white/95"
                  strokeWidth={2}
                />
                <div className="flex items-end justify-between gap-1">
                  <div className="min-w-0">
                    <p className="font-display truncate text-[14px] font-bold leading-tight text-white">
                      On Repeat
                    </p>
                    <p className="truncate text-[10.5px] text-[#D4D4DC]">
                      Songs you can&apos;t stop
                    </p>
                  </div>
                  <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full border border-white/65 bg-black/35 text-white">
                    <Play className="h-2.5 w-2.5 translate-x-[0.5px] fill-current" />
                  </span>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Trending Artists */}
        <section className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[17px] font-bold leading-tight text-white">
              Trending Artists
            </h2>
            <button
              type="button"
              onClick={() => {
                if (allArtists[0]) openArtist(allArtists[0].id);
              }}
              className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-[#FF8A38] hover:text-[#FFB076]"
            >
              <span>See All</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>

          <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4">
            {allArtists.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => openArtist(artist.id)}
                className="flex w-[78px] shrink-0 flex-col items-center gap-1.5 text-center transition-transform active:scale-95"
              >
                <span className="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-[2px] border-[#FF7A1A] bg-[#16161B] p-[2px] shadow-[0_0_14px_rgba(255,122,26,0.22)]">
                  <img
                    src={artist.avatarUrl}
                    alt={artist.fullName}
                    className="h-full w-full rounded-full object-cover object-top"
                  />
                </span>
                <span className="flex max-w-full items-center justify-center gap-1">
                  <span className="truncate text-[11.5px] font-medium text-[#F4F4F6]">
                    {artist.displayName}
                  </span>
                  {artist.verified && (
                    <VerifiedBadge
                      variant="orange"
                      className="h-[12px] w-[12px]"
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Trending Now */}
        <section ref={trendingSectionRef} className="mt-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h2 className="font-display shrink-0 text-[17px] font-bold leading-tight text-white">
              Trending Now
            </h2>

            <div className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#141418] p-0.5">
              <button
                type="button"
                onClick={() => setTrendingTab('songs')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                  trendingTab === 'songs'
                    ? 'bg-gradient-to-r from-[#FF7A1A] to-[#F25C05] text-white shadow-[0_0_10px_rgba(255,107,26,0.35)]'
                    : 'text-[#C8C8D0] hover:text-white'
                }`}
              >
                <Play className="h-2.5 w-2.5 fill-current" />
                <span>Songs</span>
              </button>
              <button
                type="button"
                onClick={() => setTrendingTab('videos')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                  trendingTab === 'videos'
                    ? 'bg-gradient-to-r from-[#FF7A1A] to-[#F25C05] text-white shadow-[0_0_10px_rgba(255,107,26,0.35)]'
                    : 'text-[#C8C8D0] hover:text-white'
                }`}
              >
                <Video className="h-3 w-3" strokeWidth={2} />
                <span>Videos</span>
              </button>
              <button
                type="button"
                onClick={() => setTrendingTab('playlists')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                  trendingTab === 'playlists'
                    ? 'bg-gradient-to-r from-[#FF7A1A] to-[#F25C05] text-white shadow-[0_0_10px_rgba(255,107,26,0.35)]'
                    : 'text-[#C8C8D0] hover:text-white'
                }`}
              >
                <ListMusic className="h-3 w-3" strokeWidth={2} />
                <span>Playlists</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/[0.07] overflow-hidden rounded-[16px] border border-white/[0.08] bg-[#111115]/95">
            {trendingRows.map((row, idx) => {
              const isLiked = row.postId
                ? hasInteraction('post', row.postId, 'like')
                : false;
              return (
                <div
                  key={row.id}
                  onClick={() => {
                    if (row.playlistPostIds && row.playlistPostIds.length > 0) {
                      openFeedCollection(row.title, row.playlistPostIds);
                    } else if (row.postId) {
                      openPost(row.postId);
                    } else {
                      onNavigate('discover');
                    }
                  }}
                  className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
                >
                  <span className="w-4 text-center text-[13px] font-semibold tabular-nums text-[#C8C8D0]">
                    {idx + 1}
                  </span>
                  <MediaThumb
                    src={row.mediaUrl}
                    alt={row.title}
                    className="h-[40px] w-[40px] shrink-0 rounded-[8px] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                      {row.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-[#9A9AA4]">
                      {row.subtitle}
                    </p>
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {row.postId && (
                      <button
                        type="button"
                        onClick={() =>
                          void toggleInteraction('post', row.postId!, 'like')
                        }
                        aria-label={isLiked ? 'Unlike' : 'Like'}
                        className="p-1 text-white/80 transition-transform active:scale-90"
                      >
                        <Heart
                          className={`h-[17px] w-[17px] ${
                            isLiked
                              ? 'fill-[#FF7A1A] text-[#FF7A1A]'
                              : 'text-white/80'
                          }`}
                          strokeWidth={1.85}
                        />
                      </button>
                    )}
                    {row.postId && (
                      <button
                        type="button"
                        onClick={() => openReportContentModal(row.postId!)}
                        aria-label="More options"
                        className="p-1 text-white/75 hover:text-white active:scale-90"
                      >
                        <MoreHorizontal className="h-[17px] w-[17px]" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </>
        )}
      </div>

      {/* PLAZZA Rankings Leaderboard Modal */}
      {leaderboardOpen && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[86dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[26px] border border-white/[0.14] bg-[#111115] shadow-[0_24px_80px_rgba(0,0,0,0.95)] sm:rounded-[26px]">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.45)]">
                  <Trophy className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-[18px] font-bold leading-tight text-white">
                    PLAZZA Rankings
                  </h2>
                  <p className="text-[11.5px] text-[#9A9AA4]">
                    Live creator leaderboard across PLAZZA Music
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(false)}
                aria-label="Close rankings"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#1A1A20] text-[#B4B4BE] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Metric Tabs */}
            <div className="grid grid-cols-3 gap-1.5 border-b border-white/[0.08] px-4 py-3">
              {(
                [
                  { id: 'followers', label: 'Followers', icon: User },
                  { id: 'likes', label: 'Likes', icon: Heart },
                  { id: 'views', label: 'Views', icon: Eye },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = leaderboardMetric === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setLeaderboardMetric(id)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[12px] font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#FF7A1A] to-[#F25C05] text-white shadow-[0_0_12px_rgba(255,107,26,0.35)]'
                        : 'border border-white/[0.1] bg-[#18181D] text-[#C8C8D0] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Ranked Accounts List */}
            <div className="no-scrollbar flex-1 divide-y divide-white/[0.07] overflow-y-auto px-4 pb-6">
              {rankedAccounts.map((account, idx) => {
                const rank = idx + 1;
                const badgeColor =
                  rank === 1
                    ? 'bg-amber-400/20 text-amber-300 border-amber-400/50'
                    : rank === 2
                      ? 'bg-slate-300/20 text-slate-200 border-slate-300/40'
                      : rank === 3
                        ? 'bg-orange-500/20 text-orange-300 border-orange-500/45'
                        : 'bg-white/[0.05] text-[#9A9AA4] border-white/[0.08]';
                const primaryStat =
                  leaderboardMetric === 'likes'
                    ? `${account.totalLikes} likes`
                    : leaderboardMetric === 'views'
                      ? `${account.totalViews} views`
                      : `${account.followersNum} followers`;
                const isOwn = Boolean(user && account.id === user.id);
                const isFollowed = hasInteraction('artist', account.id, 'follow');

                return (
                  <div
                    key={account.id}
                    onClick={() => {
                      setLeaderboardOpen(false);
                      openArtist(account.id);
                    }}
                    className="flex cursor-pointer items-center gap-3 py-3 transition-colors hover:bg-white/[0.02]"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[12px] font-bold tabular-nums ${badgeColor}`}
                    >
                      {rank}
                    </span>
                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FF7A1A]/75 p-[1.5px]">
                      <img
                        src={account.avatarUrl}
                        alt={account.fullName}
                        className="h-full w-full rounded-full object-cover object-top"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-[13.5px] font-semibold text-white">
                          {account.fullName}
                        </p>
                        {account.verified && (
                          <VerifiedBadge variant="orange" className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <p className="truncate text-[11.5px] text-[#9A9AA4]">
                        {primaryStat} · {account.postCount}{' '}
                        {account.postCount === 1 ? 'video' : 'videos'}
                      </p>
                    </div>
                    {!isOwn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleInteraction('artist', account.id, 'follow');
                        }}
                        className={`shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold active:scale-95 ${
                          isFollowed
                            ? 'border border-white/20 bg-white/10 text-white'
                            : 'border border-[#FF7A1A]/85 bg-[#FF7A1A]/20 text-[#FFB076]'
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
        </div>
      )}
    </div>
  );
}
