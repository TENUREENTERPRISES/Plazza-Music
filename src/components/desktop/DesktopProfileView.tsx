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
  Trash2,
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
import { MediaThumb } from '../ui/MediaThumb';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface DesktopProfileViewProps {
  initialTab?: ProfileTabId;
  sectionMode?: 'profile' | 'liked' | 'playlists' | 'saved';
  onNavigate: (tab: TabId) => void;
  onOpenPost?: (postId: string) => void;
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
  onOpenPost,
}: DesktopProfileViewProps) {
  const {
    user,
    currentArtist,
    artists: dbArtists,
    posts: dbPosts,
    playlists: dbPlaylists,
    viewingArtistId,
    openEditProfile,
    openUploadVideo,
    deletePost,
    hasInteraction,
    toggleInteraction,
    getInteractionCount,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const viewedArtist =
    viewingArtistId && sectionMode === 'profile'
      ? (dbArtists.find((a) => a.id === viewingArtistId) ?? null)
      : null;
  const isViewingOther = Boolean(
    viewedArtist && (!user || viewedArtist.id !== user.id),
  );
  const isSignedIn = Boolean(user);

  const myUploadedPosts = isViewingOther
    ? dbPosts.filter(
        (p) =>
          p.status === 'published' &&
          (p.artist_id === viewedArtist!.id || p.owner_user_id === viewedArtist!.id),
      )
    : isSignedIn
      ? dbPosts.filter((p) => p.artist_id === user!.id || p.owner_user_id === user!.id)
      : [];

  const profileView = isViewingOther
    ? {
        id: viewedArtist!.id,
        name: viewedArtist!.full_name,
        handle: viewedArtist!.handle,
        verified: viewedArtist!.verified,
        avatarUrl: viewedArtist!.avatar_url,
        followers:
          typeof viewedArtist!.followers_count === 'number' &&
          (viewedArtist!.followers_count > 0 || !viewedArtist!.verified)
            ? String(viewedArtist!.followers_count)
            : viewedArtist!.followers_label,
        following: String(viewedArtist!.following_count),
        releases: String(myUploadedPosts.length),
        bioLine1: viewedArtist!.bio_line_1 || 'Creator on PLAZZA Music.',
        bioLine2: viewedArtist!.bio_line_2 || '',
        linkLabel: viewedArtist!.link_label || '',
      }
    : isSignedIn
      ? {
          id: user!.id,
          name: currentArtist?.full_name || user!.email?.split('@')[0] || 'Artist',
          handle: currentArtist?.handle || `@${user!.email?.split('@')[0] || 'artist'}`,
          verified: currentArtist?.verified ?? false,
          avatarUrl: currentArtist?.avatar_url || PROFILE_DATA.avatarUrl,
          followers: String(currentArtist?.followers_count ?? 0),
          following: String(
            currentArtist?.following_count ?? getInteractionCount('artist', 'follow'),
          ),
          releases: String(myUploadedPosts.length),
          bioLine1: currentArtist?.bio_line_1 || 'Creator on PLAZZA Music.',
          bioLine2: currentArtist?.bio_line_2 || '',
          linkLabel: currentArtist?.link_label || '',
        }
      : { ...PROFILE_DATA, id: 'kairo' };

  const contentGridItems =
    isViewingOther || isSignedIn
      ? myUploadedPosts.map((p) => ({
          id: p.id,
          title: p.title,
          views: p.views_label,
          thumbnailUrl: p.media_url,
          objectPosition: p.object_position || 'center',
        }))
      : PROFILE_CONTENT_GRID;

  const likedGridItems = isSignedIn
    ? dbPosts
        .filter((p) => hasInteraction('post', p.id, 'like'))
        .map((p) => ({
          id: p.id,
          title: p.title,
          views: p.views_label,
          thumbnailUrl: p.media_url,
          objectPosition: p.object_position || 'center',
        }))
    : PROFILE_CONTENT_GRID;

  const allPlaylists =
    dbPlaylists.length > 0
      ? dbPlaylists.map((p) => ({
          id: p.id,
          title: p.title,
          trackCount: p.track_count,
          coverUrl: p.cover_url,
        }))
      : [...PROFILE_PLAYLISTS, ...EXTRA_PLAYLISTS];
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
        <header className="flex items-end justify-between gap-4 pr-56">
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
                src={profileView.avatarUrl}
                alt={profileView.name}
                size={92}
                ring
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[26px] font-bold leading-tight text-white">
                    {profileView.name}
                  </h2>
                  {profileView.verified && (
                    <VerifiedBadge className="h-[18px] w-[18px]" />
                  )}
                </div>
                <p className="text-[14px] text-[#A4A4AE]">{profileView.handle}</p>
                <p className="mt-2 text-[13px] text-[#E5E5EA]">
                  {profileView.bioLine1}
                </p>
                {(profileView.bioLine2 || profileView.linkLabel) && (
                  <p className="flex items-center gap-1.5 text-[13px] text-[#D4D4DC]">
                    <span>{profileView.bioLine2 || profileView.linkLabel}</span>
                    <Link2 className="h-3.5 w-3.5 text-[#FF7A1A]" strokeWidth={2.2} />
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col items-end gap-4">
              <div className="flex items-center gap-8 text-center">
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {profileView.followers}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Followers</p>
                </div>
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {profileView.following}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Following</p>
                </div>
                <div>
                  <p className="font-display text-[22px] font-bold text-white">
                    {profileView.releases}
                  </p>
                  <p className="text-[12px] text-[#A4A4AE]">Releases</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {isViewingOther ? (
                  <button
                    type="button"
                    onClick={() => void toggleInteraction('artist', profileView.id, 'follow')}
                    className={`rounded-full px-6 py-2 text-[13px] font-semibold transition-all active:scale-95 ${
                      hasInteraction('artist', profileView.id, 'follow')
                        ? 'border border-white/25 bg-white/10 text-white'
                        : 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_18px_rgba(255,107,26,0.45)]'
                    }`}
                  >
                    {hasInteraction('artist', profileView.id, 'follow')
                      ? 'Following'
                      : 'Follow'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openEditProfile}
                    className="rounded-full border border-white/[0.14] bg-[#1A1A20] px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:border-[#FF7A1A]/60 active:scale-95"
                  >
                    Edit Profile
                  </button>
                )}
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
            <SectionHeader title="Uploaded Videos" actionLabel={isSignedIn ? 'Upload Video' : 'Open Feed'} onAction={() => (isSignedIn ? openUploadVideo() : onNavigate('discover'))} />
            {contentGridItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-6 py-14 text-center">
                <p className="font-display text-[17px] font-semibold text-white">
                  No uploaded videos yet
                </p>
                <p className="mt-1 max-w-[320px] text-[13px] text-[#A4A4AE]">
                  Share your first music video, acoustic take, or studio session to appear here and on For You.
                </p>
                <button
                  type="button"
                  onClick={() => openUploadVideo('upload')}
                  className="mt-4 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-6 py-2.5 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.4)] transition-transform active:scale-95"
                >
                  Upload Your First Video
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {contentGridItems.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() =>
                    onOpenPost ? onOpenPost(video.id) : onNavigate('discover')
                  }
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-all hover:border-[#FF7A1A]/45"
                >
                  <MediaThumb
                    src={video.thumbnailUrl}
                    alt={video.title}
                    style={{ objectPosition: video.objectPosition ?? 'center' }}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {isSignedIn && !isViewingOther && (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Delete ${video.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!window.confirm('Delete this video? This cannot be undone.')) return;
                        void deletePost(video.id, video.thumbnailUrl);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          e.preventDefault();
                          if (!window.confirm('Delete this video? This cannot be undone.')) return;
                          void deletePost(video.id, video.thumbnailUrl);
                        }
                      }}
                      className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white/90 backdrop-blur-sm transition-colors hover:bg-red-500/80 hover:text-white"
                    >
                      <Trash2 className="h-4 w-4" />
                    </span>
                  )}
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
            )}
          </section>
        )}

        {activeTab === 'liked' && (
          <section className="space-y-3">
            <SectionHeader title={`${likedGridItems.length} Liked Videos`} />
            {likedGridItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-6 py-14 text-center">
                <p className="font-display text-[17px] font-semibold text-white">
                  No liked videos yet
                </p>
                <p className="mt-1 max-w-[320px] text-[13px] text-[#A4A4AE]">
                  Tap the heart icon on any video in For You or Following to save it here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="mt-4 rounded-full border border-[#FF7A1A]/75 bg-[#FF7A1A]/15 px-5 py-2 text-[13px] font-semibold text-[#FFB076]"
                >
                  Explore For You
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {likedGridItems.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() =>
                    onOpenPost ? onOpenPost(video.id) : onNavigate('discover')
                  }
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317] text-left transition-all hover:border-[#FF7A1A]/45"
                >
                  <MediaThumb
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
            )}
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
