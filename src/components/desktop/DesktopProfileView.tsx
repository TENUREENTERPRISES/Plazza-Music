import { useEffect, useState } from 'react';
import {
  BarChart2,
  Bookmark,
  Heart,
  Link2,
  ListMusic,
  Play,
  Settings,
  Share,
} from 'lucide-react';
import {
  PROFILE_CONTENT_GRID,
  PROFILE_DATA,
  PROFILE_PLAYLISTS,
  PROFILE_RELEASES,
} from '../../data/mockData';
import type { ProfileTabId, TabId } from '../../types/plazza';
import { ArtistAvatar } from '../ui/ArtistAvatar';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { SectionHeader } from '../ui/SectionHeader';

interface DesktopProfileViewProps {
  initialTab?: ProfileTabId;
  sectionMode?: 'profile' | 'liked' | 'playlists' | 'saved';
  onNavigate: (tab: TabId) => void;
}

const PROFILE_TABS: { id: ProfileTabId; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'releases', label: 'Saved & Releases' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'liked', label: 'Liked Videos' },
];

const EXTRA_PLAYLISTS = [
  {
    id: 'pl-3',
    title: 'Midnight Drive Essentials',
    trackCount: 32,
    coverUrl: '/images/kairo-discover.jpg',
  },
  {
    id: 'pl-4',
    title: 'Acoustic Sunsets',
    trackCount: 16,
    coverUrl: '/images/skyline-silhouette.jpg',
  },
  {
    id: 'pl-5',
    title: 'Live in London Cuts',
    trackCount: 12,
    coverUrl: '/images/kairo-desktop-live.jpg',
  },
  {
    id: 'pl-6',
    title: 'Indie Spotlight',
    trackCount: 28,
    coverUrl: '/images/ella-portrait.jpg',
  },
];

const EXTRA_SAVED = [
  {
    id: 'rel-4',
    title: 'Falling Back',
    type: 'Single · Noah Rivers',
    year: '2026',
    plays: '11.3M',
    coverUrl: '/images/noah-featured.jpg',
  },
  {
    id: 'rel-5',
    title: 'Afterglow EP',
    type: 'EP · Sienna',
    year: '2026',
    plays: '6.8M',
    coverUrl: '/images/sienna-portrait.jpg',
  },
  {
    id: 'rel-6',
    title: 'Quiet Hours',
    type: 'Single · Ella V',
    year: '2025',
    plays: '4.1M',
    coverUrl: '/images/ella-portrait.jpg',
  },
];

export function DesktopProfileView({
  initialTab = 'content',
  sectionMode = 'profile',
  onNavigate,
}: DesktopProfileViewProps) {
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const allPlaylists = [...PROFILE_PLAYLISTS, ...EXTRA_PLAYLISTS];
  const allSaved = [...PROFILE_RELEASES, ...EXTRA_SAVED];

  const headerTitle =
    sectionMode === 'liked'
      ? 'Liked Videos'
      : sectionMode === 'playlists'
        ? 'Playlists'
        : sectionMode === 'saved'
          ? 'Saved'
          : 'Profile';

  const headerSubtitle =
    sectionMode === 'liked'
      ? 'Videos and performances you have liked across PLAZZA Music.'
      : sectionMode === 'playlists'
        ? 'Your curated collections and late-night mixes.'
        : sectionMode === 'saved'
          ? 'Saved releases, EPs and singles ready to replay.'
          : 'Your creator account, videos, releases and collections.';

  return (
    <div className="no-scrollbar h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-6 px-8 pb-12 pt-6">
        {/* Top Heading */}
        <header className="flex items-end justify-between gap-4 pr-28">
          <div>
            <h1 className="font-display text-[30px] font-bold leading-none tracking-[-0.025em] text-white">
              {headerTitle}
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#A4A4AE]">{headerSubtitle}</p>
          </div>
        </header>

        {/* Compact Identity Banner (shown on Profile view) */}
        {sectionMode === 'profile' && (
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-[22px] border border-white/[0.1] bg-[#131317]/90 p-6 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
            <div className="flex items-center gap-5">
              <ArtistAvatar
                src={PROFILE_DATA.avatarUrl}
                alt={PROFILE_DATA.name}
                size={92}
                ring
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[26px] font-bold leading-tight text-white">
                    {PROFILE_DATA.name}
                  </h2>
                  {PROFILE_DATA.verified && (
                    <VerifiedBadge className="h-[18px] w-[18px]" />
                  )}
                </div>
                <p className="text-[14px] text-[#A4A4AE]">{PROFILE_DATA.handle}</p>
                <p className="mt-2 text-[13px] text-[#E5E5EA]">
                  {PROFILE_DATA.bioLine1}
                </p>
                <p className="flex items-center gap-1.5 text-[13px] text-[#D4D4DC]">
                  <span>{PROFILE_DATA.bioLine2}</span>
                  <Link2 className="h-3.5 w-3.5 text-[#FF7A1A]" strokeWidth={2.2} />
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-4">
              <div className="flex items-center gap-8 text-center">
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {PROFILE_DATA.followers}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Followers</p>
                </div>
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {PROFILE_DATA.following}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Following</p>
                </div>
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {PROFILE_DATA.releases}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Releases</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  className="rounded-full border border-white/[0.14] bg-[#1A1A20] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:border-white/30 active:scale-95"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  aria-label="Open Studio analytics"
                  className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-white/[0.14] bg-[#1A1A20] text-white transition-colors hover:border-[#FF7A1A]/55"
                >
                  <BarChart2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Share profile"
                  className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-white/[0.14] bg-[#1A1A20] text-white transition-colors hover:border-white/30"
                >
                  <Share className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Settings"
                  className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-white/[0.14] bg-[#1A1A20] text-white transition-colors hover:border-white/30"
                >
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {PROFILE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-5 py-2 text-[13px] font-semibold transition-all active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                    : 'border border-white/[0.1] bg-[#141418]/90 text-[#D4D4DC] hover:border-white/25 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Desktop Content Grids */}
        {activeTab === 'content' && (
          <section className="space-y-3">
            <SectionHeader title="Uploaded Videos" actionLabel="Open Feed" onAction={() => onNavigate('discover')} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {PROFILE_CONTENT_GRID.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-all hover:border-[#FF7A1A]/45"
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    style={{ objectPosition: video.objectPosition ?? 'center' }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(9,9,11,0) 35%, rgba(9,9,11,0.9) 100%)',
                    }}
                  />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                    <div>
                      <p className="text-[14.5px] font-semibold text-white">
                        {video.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#B4B4BE]">
                        <Play className="h-3 w-3 fill-current" />
                        {video.views} views
                      </p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors group-hover:bg-[#FF7A1A]">
                      <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'liked' && (
          <section className="space-y-3">
            <SectionHeader title={`${PROFILE_CONTENT_GRID.length} Liked Videos`} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {PROFILE_CONTENT_GRID.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-all hover:border-[#FF7A1A]/45"
                >
                  <img
                    src={video.thumbnailUrl}
                    alt={video.title}
                    style={{ objectPosition: video.objectPosition ?? 'center' }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 backdrop-blur-sm">
                    <Heart className="h-4 w-4 fill-[#FF7A1A] text-[#FF7A1A]" />
                  </span>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(9,9,11,0) 35%, rgba(9,9,11,0.9) 100%)',
                    }}
                  />
                  <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                    <div>
                      <p className="text-[14.5px] font-semibold text-white">
                        {video.title}
                      </p>
                      <p className="text-[12px] text-[#B4B4BE]">{video.views} views</p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors group-hover:bg-[#FF7A1A]">
                      <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'playlists' && (
          <section className="space-y-3">
            <SectionHeader title={`${allPlaylists.length} Playlists`} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {allPlaylists.map((playlist) => (
                <button
                  key={playlist.id}
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95 text-left transition-all hover:border-[#FF7A1A]/45"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={playlist.coverUrl}
                      alt={playlist.title}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-sm transition-colors group-hover:bg-[#FF7A1A]">
                      <Play className="h-4 w-4 translate-x-[0.5px] fill-current" />
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="truncate text-[15px] font-semibold text-white">
                      {playlist.title}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#A4A4AE]">
                      <ListMusic className="h-3.5 w-3.5 text-[#FF7A1A]" />
                      {playlist.trackCount} tracks
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'releases' && (
          <section className="space-y-3">
            <SectionHeader title={`${allSaved.length} Saved Releases`} />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {allSaved.map((release) => (
                <div
                  key={release.id}
                  className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95 transition-colors hover:border-[#FF7A1A]/40"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={release.coverUrl}
                      alt={release.title}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 backdrop-blur-sm">
                      <Bookmark className="h-4 w-4 fill-[#FF7A1A] text-[#FF7A1A]" />
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="truncate text-[15px] font-semibold text-white">
                      {release.title}
                    </p>
                    <p className="mt-1 text-[12px] text-[#A4A4AE]">
                      {release.type} · {release.year} · {release.plays} plays
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
