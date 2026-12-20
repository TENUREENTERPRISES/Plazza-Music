import { useMemo, useState } from 'react';
import {
  Bookmark,
  Heart,
  ListMusic,
  Play,
  Search,
  Users,
} from 'lucide-react';
import type { TabId } from '../../types/plazza';
import { SectionHeader } from '../ui/SectionHeader';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface DesktopCommunityPlaylistsViewProps {
  onNavigate: (tab: TabId) => void;
}

interface CommunityPlaylist {
  id: string;
  title: string;
  curator: string;
  mood: string;
  tracks: number;
  saves: string;
  coverUrl: string;
  description: string;
}

const MOOD_FILTERS = ['All', 'Pop', 'Indie', 'R&B', 'Acoustic', 'Live Sets', 'Late Night'];

const FEATURED_PLAYLIST: CommunityPlaylist = {
  id: 'cp-featured',
  title: 'After Hours on PLAZZA',
  curator: '@plazzaeditorial',
  mood: 'Late Night',
  tracks: 42,
  saves: '128K',
  coverUrl: '/images/live-concert.jpg',
  description:
    'Warm lights, live cuts, and rising independent voices curated by the PLAZZA community.',
};

const COMMUNITY_PLAYLISTS: CommunityPlaylist[] = [
  {
    id: 'cp-1',
    title: 'Midnight Drive Vibes',
    curator: '@kairofans',
    mood: 'Pop',
    tracks: 28,
    saves: '41.2K',
    coverUrl: '/images/kairo-discover.jpg',
    description: 'Night-city pop anthems and atmospheric synth cuts.',
  },
  {
    id: 'cp-2',
    title: 'Live Stage Highlights',
    curator: '@stagevault',
    mood: 'Live Sets',
    tracks: 19,
    saves: '29.8K',
    coverUrl: '/images/kairo-desktop-live.jpg',
    description: 'Unforgettable live vocal takes and festival encores.',
  },
  {
    id: 'cp-3',
    title: 'Quiet Studio Sessions',
    curator: '@ellav_club',
    mood: 'Acoustic',
    tracks: 24,
    saves: '22.5K',
    coverUrl: '/images/ella-portrait.jpg',
    description: 'Intimate stripped-back demos and acoustic covers.',
  },
  {
    id: 'cp-4',
    title: 'Velvet R&B Nights',
    curator: '@siennadaily',
    mood: 'R&B',
    tracks: 31,
    saves: '34.9K',
    coverUrl: '/images/sienna-portrait.jpg',
    description: 'Smooth modern R&B and late-night vocal grooves.',
  },
  {
    id: 'cp-5',
    title: 'Rooftop Horizon',
    curator: '@indiescout',
    mood: 'Indie',
    tracks: 26,
    saves: '18.4K',
    coverUrl: '/images/skyline-silhouette.jpg',
    description: 'Dusk skyline melodies and emerging indie songwriting.',
  },
  {
    id: 'cp-6',
    title: 'Producer Desk Selects',
    curator: '@beatlab',
    mood: 'Late Night',
    tracks: 35,
    saves: '27.1K',
    coverUrl: '/images/studio-headphones.jpg',
    description: 'Fresh beats, mixes, and behind-the-board favorites.',
  },
];

export function DesktopCommunityPlaylistsView({
  onNavigate,
}: DesktopCommunityPlaylistsViewProps) {
  const { playlists: dbPlaylists, hasInteraction, toggleInteraction } = usePlazzaData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState('All');

  const liveCommunity: CommunityPlaylist[] = dbPlaylists
    .filter((p) => p.is_community && !p.is_featured)
    .map((p) => ({
      id: p.id,
      title: p.title,
      curator: p.curator,
      mood: p.mood,
      tracks: p.track_count,
      saves: p.saves_label,
      coverUrl: p.cover_url,
      description: p.description,
    }));

  const sourcePlaylists =
    liveCommunity.length > 0 ? liveCommunity : COMMUNITY_PLAYLISTS;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sourcePlaylists.filter((pl) => {
      const matchesMood = selectedMood === 'All' || pl.mood === selectedMood;
      const matchesQuery =
        !q ||
        pl.title.toLowerCase().includes(q) ||
        pl.curator.toLowerCase().includes(q) ||
        pl.mood.toLowerCase().includes(q);
      return matchesMood && matchesQuery;
    });
  }, [searchQuery, selectedMood, sourcePlaylists]);

  const toggleSave = (id: string) => {
    void toggleInteraction('playlist', id, 'save');
  };

  const isPlaylistSaved = (id: string) => hasInteraction('playlist', id, 'save');

  return (
    <div className="no-scrollbar h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-7 px-8 pb-12 pt-6">
        {/* Header + Search + Mood Pills */}
        <header className="space-y-4 pr-28">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-[30px] font-bold leading-none tracking-[-0.025em] text-white">
                Community Playlists
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[#A4A4AE]">
                Curated collections created by artists and listeners across PLAZZA Music.
              </p>
            </div>

            <label className="flex h-[42px] w-full max-w-[340px] items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#141418]/90 px-4 transition-colors focus-within:border-[#FF7A1A]/60">
              <Search className="h-[17px] w-[17px] shrink-0 text-[#A4A4AE]" strokeWidth={1.9} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search playlists or curators..."
                className="w-full bg-transparent text-[13.5px] text-white placeholder-[#8E8E98] outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {MOOD_FILTERS.map((mood) => {
              const active = selectedMood === mood;
              return (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setSelectedMood(mood)}
                  className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-all active:scale-95 ${
                    active
                      ? 'border border-[#FF7A1A]/80 bg-[#FF7A1A]/18 text-[#FFB076] shadow-[0_0_14px_rgba(255,107,26,0.28)]'
                      : 'border border-white/[0.1] bg-[#141418]/90 text-[#E5E5EA] hover:border-white/25'
                  }`}
                >
                  {mood}
                </button>
              );
            })}
          </div>
        </header>

        {/* Featured Community Playlist Hero Banner */}
        <section className="relative h-[240px] w-full overflow-hidden rounded-[22px] border border-[#FF7A1A]/30 bg-[#131317] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
          <img
            src={FEATURED_PLAYLIST.coverUrl}
            alt={FEATURED_PLAYLIST.title}
            className="h-full w-full object-cover object-[50%_22%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(9,9,11,0.94) 0%, rgba(9,9,11,0.62) 48%, rgba(9,9,11,0.2) 100%)',
            }}
          />
          <div className="absolute inset-y-0 left-0 flex max-w-[540px] flex-col justify-end p-7">
            <span className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#FF7A1A]/60 bg-[#FF7A1A]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FFC091]">
              <Users className="h-3 w-3" />
              Featured Community Mix
            </span>
            <h2 className="font-display text-[30px] font-bold leading-tight text-white">
              {FEATURED_PLAYLIST.title}
            </h2>
            <p className="mt-1 text-[13.5px] text-[#E5E5EA]/90">
              {FEATURED_PLAYLIST.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('discover')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF8B3D] to-[#E95606] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.5)] transition-transform active:scale-95"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                Play Mix
              </button>
              <button
                type="button"
                onClick={() => toggleSave(FEATURED_PLAYLIST.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium backdrop-blur-sm transition-colors ${
                  isPlaylistSaved(FEATURED_PLAYLIST.id)
                    ? 'border border-[#FF7A1A]/75 bg-[#FF7A1A]/20 text-[#FFD2B0]'
                    : 'border border-white/20 bg-white/10 text-white hover:bg-white/15'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isPlaylistSaved(FEATURED_PLAYLIST.id) ? 'fill-[#FF7A1A] text-[#FF7A1A]' : ''}`}
                />
                {isPlaylistSaved(FEATURED_PLAYLIST.id) ? 'Saved' : `Save · ${FEATURED_PLAYLIST.saves}`}
              </button>
              <span className="text-[12px] text-[#B4B4BE]">
                {FEATURED_PLAYLIST.curator} · {FEATURED_PLAYLIST.tracks} tracks
              </span>
            </div>
          </div>
        </section>

        {/* 3-Column Community Playlist Grid */}
        <section className="space-y-3">
          <SectionHeader title={`Curated by the Community (${filtered.length})`} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((pl) => {
              const isSaved = isPlaylistSaved(pl.id);
              return (
                <div
                  key={pl.id}
                  className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95 transition-colors hover:border-[#FF7A1A]/45"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={pl.coverUrl}
                      alt={pl.title}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-0.5 text-[10.5px] font-medium text-[#F4F4F6] backdrop-blur-sm">
                      {pl.mood}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('discover')}
                      aria-label={`Play ${pl.title}`}
                      className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm transition-colors hover:bg-[#FF7A1A]"
                    >
                      <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                    </button>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-white">
                          {pl.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#FF9B4A]">
                          {pl.curator}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSave(pl.id)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save playlist'}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 ${
                          isSaved
                            ? 'border-[#FF7A1A]/65 bg-[#FF7A1A]/15 text-[#FF7A1A]'
                            : 'border-white/10 bg-[#1A1A20] text-[#E5E5EA] hover:border-white/25'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isSaved ? 'fill-[#FF7A1A]' : ''}`} />
                      </button>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[12px] text-[#A4A4AE]">
                      {pl.description}
                    </p>
                    <p className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-[#B4B4BE]">
                      <ListMusic className="h-3.5 w-3.5 text-[#FF7A1A]" />
                      {pl.tracks} tracks · {pl.saves} saves
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
