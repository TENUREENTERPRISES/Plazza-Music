import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart2,
  Camera,
  CheckCircle2,
  FileText,
  Headphones,
  Link2,
  ListMusic,
  ListPlus,
  Moon,
  Play,
  Plus,
  Settings,
  Share,
  Sun,
  Trash2,
} from 'lucide-react';
import type { ProfileTabId, TabId } from '../types/plazza';
import { formatCompactCount } from '../lib/formatCount';
import { PlazzaLogo } from '../components/ui/PlazzaLogo';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { MediaThumb } from '../components/ui/MediaThumb';
import { usePlazzaData } from '../context/PlazzaDataContext';
import { getProfileSetupStatus } from '../lib/profileSetup';

interface ProfilePageProps {
  onNavigate: (tab: TabId) => void;
  initialTab?: ProfileTabId;
  isLight?: boolean;
  onToggleLight?: () => void;
}

const PROFILE_TABS: { id: ProfileTabId; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'releases', label: 'Releases' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'liked', label: 'Liked' },
];

export function ProfilePage({
  onNavigate,
  initialTab = 'content',
  isLight: controlledLight,
  onToggleLight,
}: ProfilePageProps) {
  const {
    user,
    currentArtist,
    artists: dbArtists,
    posts: dbPosts,
    releases: dbReleases,
    playlists: dbPlaylists,
    viewingArtistId,
    setViewingArtistId,
    setSelectedPostId,
    openEditProfile,
    setAuthModalOpen,
    deletePost,
    openAddToPlaylist,
    createPlaylist,
    deletePlaylist,
    getPlaylistPostIds,
    openFeedCollection,
    startAudioQueue,
    hasInteraction,
    toggleInteraction,
    getInteractionCount,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [localLight, setLocalLight] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('plazza_profile_theme') === 'light';
    } catch {
      return false;
    }
  });
  const isLight = controlledLight ?? localLight;

  const toggleProfileTheme = () => {
    if (onToggleLight) {
      onToggleLight();
      return;
    }
    setLocalLight((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          'plazza_profile_theme',
          next ? 'light' : 'dark',
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const viewedArtist = viewingArtistId
    ? (dbArtists.find((a) => a.id === viewingArtistId) ?? null)
    : null;
  const isViewingOther = Boolean(
    viewedArtist && (!user || viewedArtist.id !== user.id),
  );
  const isSignedIn = Boolean(user);

  const myPosts = isViewingOther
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
        bannerUrl: viewedArtist!.banner_url || '/images/live-concert.jpg',
        followers: formatCompactCount(viewedArtist!.followers_count ?? 0),
        following: String(viewedArtist!.following_count),
        releases: String(myPosts.length),
        bioLine1: viewedArtist!.bio_line_1 || 'Creator on PLAZZA Music.',
        bioLine2: viewedArtist!.bio_line_2 || '',
      }
    : isSignedIn
      ? {
          id: user!.id,
          name: currentArtist?.full_name || user!.email?.split('@')[0] || 'Artist',
          handle: currentArtist?.handle || `@${user!.email?.split('@')[0] || 'artist'}`,
          verified: currentArtist?.verified ?? false,
          avatarUrl: currentArtist?.avatar_url || '/images/plazza-icon.png',
          bannerUrl: currentArtist?.banner_url || '/images/live-concert.jpg',
          followers: formatCompactCount(currentArtist?.followers_count ?? 0),
          following: String(
            currentArtist?.following_count ?? getInteractionCount('artist', 'follow'),
          ),
          releases: String(myPosts.length),
          bioLine1: currentArtist?.bio_line_1 || 'Creator on PLAZZA Music.',
          bioLine2: currentArtist?.bio_line_2 || '',
        }
      : {
          id: '',
          name: 'Guest',
          handle: 'Sign in to view your profile',
          verified: false,
          avatarUrl: '/images/plazza-icon.png',
          bannerUrl: '/images/live-concert.jpg',
          followers: '0',
          following: '0',
          releases: '0',
          bioLine1: 'Sign in to upload videos, follow artists, and build playlists.',
          bioLine2: '',
        };

  const contentGrid = myPosts.map((p) => ({
    id: p.id,
    title: p.title,
    views: p.views_label,
    thumbnailUrl: p.media_url,
    objectPosition: p.object_position || 'center',
  }));

  const likedGrid = isSignedIn
    ? dbPosts
        .filter((p) => hasInteraction('post', p.id, 'like'))
        .map((p) => ({
          id: p.id,
          title: p.title,
          views: p.views_label,
          thumbnailUrl: p.media_url,
          objectPosition: p.object_position || 'center',
        }))
    : [];

  const releasesList = dbReleases
    .filter((r) => (profileView.id ? r.artist_id === profileView.id : false))
    .map((r) => ({
      id: r.id,
      title: r.title,
      type: r.release_type,
      year: r.year,
      plays: r.plays_label,
      coverUrl: r.cover_url,
    }));

  const playlistsList = dbPlaylists.map((p) => ({
    id: p.id,
    ownerUserId: p.owner_user_id,
    title: p.title,
    trackCount: p.track_count,
    coverUrl: p.cover_url,
  }));

  const likedPostIds = likedGrid.map((v) => v.id);

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlaylistTitle.trim();
    if (!clean) return;
    try {
      await createPlaylist(clean);
      setNewPlaylistTitle('');
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden transition-colors duration-200 ${
        isLight ? 'bg-[#F6F6F8] text-[#111115]' : 'bg-[#09090B] text-white'
      }`}
    >
      {/* Fixed Banner Backdrop (ends just above Following/Followers/Releases, stays fixed on scroll) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[248px] overflow-hidden"
      >
        <img
          src={profileView.bannerUrl}
          alt=""
          className={`h-full w-full scale-105 object-cover object-center ${
            profileView.bannerUrl === '/images/live-concert.jpg'
              ? isLight
                ? 'opacity-40 grayscale brightness-[0.85] blur-[2px]'
                : 'opacity-55 grayscale brightness-[0.5] contrast-125 blur-[2px]'
              : isLight
                ? 'opacity-80 brightness-[0.95]'
                : 'opacity-75 brightness-[0.75]'
          }`}
        />
        {!isLight && (
          <>
            {/* Left spotlight beam */}
            <div
              className="absolute left-[10%] top-[42px] h-[140px] w-[140px] -rotate-[28deg] opacity-65 blur-[22px]"
              style={{
                background:
                  'radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.85) 0%, rgba(210,220,235,0.22) 45%, rgba(9,9,11,0) 75%)',
              }}
            />
            {/* Right spotlight beam */}
            <div
              className="absolute right-[6%] top-[28px] h-[155px] w-[155px] rotate-[25deg] opacity-75 blur-[20px]"
              style={{
                background:
                  'radial-gradient(ellipse at 65% 20%, rgba(255,255,255,0.9) 0%, rgba(210,220,235,0.25) 45%, rgba(9,9,11,0) 75%)',
              }}
            />
          </>
        )}
        {/* Smooth fade into page background */}
        <div
          className="absolute inset-0"
          style={{
            background: isLight
              ? 'linear-gradient(180deg, rgba(246,246,248,0.25) 0%, rgba(246,246,248,0.18) 40%, rgba(246,246,248,0.86) 80%, rgba(246,246,248,1) 100%)'
              : 'linear-gradient(180deg, rgba(9,9,11,0.5) 0%, rgba(9,9,11,0.28) 42%, rgba(9,9,11,0.85) 82%, rgba(9,9,11,1) 100%)',
          }}
        />
      </div>

      {/* Top Brand Header Bar */}
      <header className="safe-pt relative z-20 flex shrink-0 items-center justify-between px-4 pb-2">
        <div className="flex items-center gap-2">
          {isViewingOther ? (
            <button
              type="button"
              onClick={() => {
                setViewingArtistId(null);
                onNavigate('discover');
              }}
              aria-label="Back"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors active:scale-95 ${
                isLight
                  ? 'border-black/15 bg-white/80 text-[#111115]'
                  : 'border-white/15 bg-black/50 text-white'
              }`}
            >
              <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>
          ) : (
            <>
              <PlazzaLogo className="h-[22px] w-[22px]" />
              <span
                className={`font-display text-[15px] font-bold tracking-[0.04em] ${
                  isLight ? 'text-[#111115]' : 'text-white'
                }`}
              >
                PLAZZA{' '}
                <span className="font-semibold tracking-normal text-[#F04438]">
                  Music
                </span>
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3.5">
          {!isViewingOther && (
            <button
              type="button"
              onClick={toggleProfileTheme}
              aria-label={isLight ? 'Switch Profile to Dark Mode' : 'Switch Profile to Light Mode'}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors active:scale-95 ${
                isLight
                  ? 'border-black/15 bg-white/80 text-[#111115]'
                  : 'border-white/15 bg-black/45 text-white/95'
              }`}
            >
              {isLight ? (
                <Moon className="h-[16px] w-[16px]" strokeWidth={2} />
              ) : (
                <Sun className="h-[16px] w-[16px]" strokeWidth={2} />
              )}
            </button>
          )}
          <button
            type="button"
            aria-label="Share profile"
            className={`transition-opacity hover:opacity-80 active:scale-95 ${
              isLight ? 'text-[#111115]' : 'text-white/95'
            }`}
          >
            <Share className="h-[20px] w-[20px]" strokeWidth={1.85} />
          </button>
          {!isViewingOther && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              className={`transition-opacity hover:opacity-80 active:scale-95 ${
                isLight ? 'text-[#111115]' : 'text-white/95'
              }`}
            >
              <Settings className="h-[20px] w-[20px]" strokeWidth={1.85} />
            </button>
          )}
        </div>
      </header>

      <div className="no-scrollbar relative z-10 flex-1 overflow-y-auto px-4 pb-5">
        {/* Centered Profile Identity */}
        <div className="flex flex-col items-center pt-3 text-center">
          <div
            className={`h-[106px] w-[106px] overflow-hidden rounded-full border-2 ${
              isLight
                ? 'border-white bg-white shadow-[0_10px_28px_rgba(0,0,0,0.18)]'
                : 'border-white/45 bg-[#16161B] shadow-[0_14px_34px_rgba(0,0,0,0.7)]'
            }`}
          >
            <img
              src={profileView.avatarUrl}
              alt={profileView.name}
              className="h-full w-full object-cover object-top"
            />
          </div>

          <div className="mt-3.5 flex items-center justify-center gap-1.5">
            <h2
              className={`font-display text-[25px] font-bold leading-tight tracking-[-0.015em] ${
                isLight ? 'text-[#111115]' : 'text-white'
              }`}
            >
              {profileView.name}
            </h2>
            {profileView.verified && (
              <VerifiedBadge variant="red" className="h-[18px] w-[18px]" />
            )}
          </div>

          <p className={`mt-0.5 text-[13px] ${isLight ? 'text-[#63636E]' : 'text-[#9A9AA4]'}`}>
            {profileView.handle}
          </p>

          <div
            className={`mt-2.5 max-w-[300px] space-y-0.5 text-[13.5px] leading-[1.4] ${
              isLight ? 'text-[#3A3A44]' : 'text-[#D4D4DC]'
            }`}
          >
            <p>{profileView.bioLine1}</p>
            {profileView.bioLine2 && (
              <p className="flex items-center justify-center gap-1.5">
                <span>{profileView.bioLine2}</span>
                <Link2
                  className="h-3.5 w-3.5 shrink-0 text-[#F04438]"
                  strokeWidth={2.2}
                />
              </p>
            )}
          </div>
        </div>

        {/* 3-Column Stats with Vertical Dividers */}
        <div
          className={`mt-5 grid grid-cols-3 divide-x text-center ${
            isLight ? 'divide-black/10' : 'divide-white/[0.1]'
          }`}
        >
          <div className="px-2">
            <p
              className={`font-display text-[20px] font-bold leading-tight tabular-nums ${
                isLight ? 'text-[#111115]' : 'text-white'
              }`}
            >
              {profileView.following}
            </p>
            <p className={`mt-0.5 text-[12px] ${isLight ? 'text-[#63636E]' : 'text-[#9A9AA4]'}`}>
              Following
            </p>
          </div>
          <div className="px-2">
            <p
              className={`font-display text-[20px] font-bold leading-tight tabular-nums ${
                isLight ? 'text-[#111115]' : 'text-white'
              }`}
            >
              {profileView.followers}
            </p>
            <p className={`mt-0.5 text-[12px] ${isLight ? 'text-[#63636E]' : 'text-[#9A9AA4]'}`}>
              Followers
            </p>
          </div>
          <div className="px-2">
            <p
              className={`font-display text-[20px] font-bold leading-tight tabular-nums ${
                isLight ? 'text-[#111115]' : 'text-white'
              }`}
            >
              {profileView.releases}
            </p>
            <p className={`mt-0.5 text-[12px] ${isLight ? 'text-[#63636E]' : 'text-[#9A9AA4]'}`}>
              Releases
            </p>
          </div>
        </div>

        {/* New Account Setup Prompt (only when pfp or bio incomplete) */}
        {!isViewingOther &&
          isSignedIn &&
          (() => {
            const setup = getProfileSetupStatus(currentArtist);
            if (!setup.needsSetup) return null;
            return (
              <div
                className={`mt-4 rounded-2xl border p-3.5 ${
                  isLight
                    ? 'border-[#F04438]/35 bg-white shadow-sm'
                    : 'border-[#F04438]/45 bg-[#161214]/95'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F04438]">
                  Finish setting up your profile
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]">
                  <span className="inline-flex items-center gap-1.5">
                    {setup.hasCustomPfp ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Camera className="h-3.5 w-3.5 text-[#F04438]" />
                    )}
                    <span
                      className={
                        setup.hasCustomPfp
                          ? 'text-[#8E8E98] line-through'
                          : isLight
                            ? 'font-medium text-[#111115]'
                            : 'font-medium text-white'
                      }
                    >
                      Add profile picture
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {setup.hasCustomBio ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 text-[#F04438]" />
                    )}
                    <span
                      className={
                        setup.hasCustomBio
                          ? 'text-[#8E8E98] line-through'
                          : isLight
                            ? 'font-medium text-[#111115]'
                            : 'font-medium text-white'
                      }
                    >
                      Write your bio
                    </span>
                  </span>
                </div>
              </div>
            );
          })()}

        {/* Edit Profile / Follow + Analytics Row */}
        <div className="mt-5 flex items-center gap-2.5">
          {isViewingOther ? (
            <button
              type="button"
              onClick={() =>
                void toggleInteraction('artist', profileView.id, 'follow')
              }
              className={`h-[44px] flex-1 rounded-full text-[14px] font-semibold transition-all active:scale-[0.98] ${
                hasInteraction('artist', profileView.id, 'follow')
                  ? isLight
                    ? 'border border-black/15 bg-white text-[#111115]'
                    : 'border border-white/25 bg-white/10 text-white'
                  : 'bg-[#F04438] text-white shadow-[0_0_16px_rgba(240,68,56,0.38)]'
              }`}
            >
              {hasInteraction('artist', profileView.id, 'follow')
                ? 'Following'
                : 'Follow'}
            </button>
          ) : isSignedIn ? (
            <button
              type="button"
              onClick={openEditProfile}
              className={`h-[44px] flex-1 rounded-full border text-[14px] font-semibold transition-colors active:scale-[0.98] ${
                isLight
                  ? 'border-black/12 bg-white text-[#111115] shadow-sm hover:border-black/25'
                  : 'border-white/[0.14] bg-[#161619] text-white hover:border-white/25'
              }`}
            >
              Edit Profile
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="h-[44px] flex-1 rounded-full bg-[#F04438] text-[14px] font-semibold text-white active:scale-[0.98]"
            >
              Sign In
            </button>
          )}
          {!isViewingOther && (
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              aria-label="Open Studio analytics"
              className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
                isLight
                  ? 'border-black/12 bg-white text-[#111115] shadow-sm hover:border-black/25'
                  : 'border-white/[0.14] bg-[#161619] text-white hover:border-white/25'
              }`}
            >
              <BarChart2 className="h-[19px] w-[19px]" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* 4 Underline Category Tabs */}
        <div
          className={`mt-5 grid grid-cols-4 border-b ${
            isLight ? 'border-black/10' : 'border-white/[0.08]'
          }`}
        >
          {PROFILE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-3 pt-1 text-center text-[13.5px] transition-colors ${
                  isActive
                    ? isLight
                      ? 'font-semibold text-[#111115]'
                      : 'font-semibold text-white'
                    : isLight
                      ? 'font-normal text-[#6E6E78] hover:text-[#111115]'
                      : 'font-normal text-[#9A9AA4] hover:text-white'
                }`}
              >
                {tab.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#EF4444] transition-all duration-200 ${
                    isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="mt-4">
          {activeTab === 'content' && (
            contentGrid.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                {/* 3x3 subtle grid icon matching reference */}
                <div
                  aria-hidden="true"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {Array.from({ length: 9 }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-[19px] w-[19px] rounded-[4px] ${
                        isLight ? 'bg-black/[0.08]' : 'bg-white/[0.09]'
                      }`}
                    />
                  ))}
                </div>
                <p
                  className={`font-display mt-5 text-[16px] font-bold ${
                    isLight ? 'text-[#111115]' : 'text-white'
                  }`}
                >
                  No content yet
                </p>
                <p className={`mt-1 text-[12.5px] ${isLight ? 'text-[#63636E]' : 'text-[#8E8E98]'}`}>
                  {isViewingOther
                    ? `${profileView.name} hasn't posted any videos yet.`
                    : 'Your videos and music will appear here.'}
                </p>
                {!isViewingOther && (
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className={`mt-5 inline-flex items-center gap-2 rounded-full border border-[#EF4444]/85 px-7 py-2 text-[13.5px] font-semibold transition-transform active:scale-95 ${
                      isLight
                        ? 'bg-[#EF4444]/10 text-[#111115]'
                        : 'bg-[#1B0E10]/85 text-white'
                    }`}
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.2} />
                    <span>Create</span>
                  </button>
                )}
              </div>
            ) : (
            <div className="grid grid-cols-3 gap-2">
              {contentGrid.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() => {
                    setSelectedPostId(video.id);
                    onNavigate('discover');
                  }}
                  className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-white/[0.06] bg-[#131317] text-left transition-transform active:scale-[0.97]"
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
                      className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white/90 backdrop-blur-sm transition-colors hover:bg-red-500/80 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.82) 100%)',
                    }}
                  />
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 text-[11.5px] font-semibold text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                    <Play className="h-[10px] w-[10px] fill-white" />
                    <span>{video.views}</span>
                  </div>
                </button>
              ))}
            </div>
            )
          )}

          {activeTab === 'releases' && (
            releasesList.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#A4A4AE]">
                No releases yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {releasesList.map((release) => (
                  <div
                    key={release.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5"
                  >
                    <img
                      src={release.coverUrl}
                      alt={release.title}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-white">
                        {release.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                        {release.type} · {release.year} · {release.plays} plays
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeTab === 'playlists' && (
            <div className="space-y-3">
              {isSignedIn && !isViewingOther && (
                <form onSubmit={(e) => void handleCreatePlaylist(e)} className="flex gap-2">
                  <input
                    type="text"
                    value={newPlaylistTitle}
                    onChange={(e) => setNewPlaylistTitle(e.target.value)}
                    placeholder="New playlist name..."
                    maxLength={50}
                    className="min-w-0 flex-1 rounded-xl border border-white/[0.12] bg-[#141418] px-3 py-2 text-[13px] text-white placeholder-[#767680] outline-none focus:border-[#FF7A1A]/75"
                  />
                  <button
                    type="submit"
                    disabled={!newPlaylistTitle.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New
                  </button>
                </form>
              )}
              {playlistsList.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[#A4A4AE]">
                  No playlists yet. Create one or tap the playlist icon on any video.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {playlistsList.map((playlist) => {
                    const postIds = getPlaylistPostIds(playlist.id);
                    const isOwner = Boolean(user && playlist.ownerUserId === user.id);
                    return (
                      <div
                        key={playlist.id}
                        className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5"
                      >
                        <img
                          src={playlist.coverUrl}
                          alt={playlist.title}
                          className="h-14 w-14 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-white">
                            {playlist.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#A4A4AE]">
                            <ListMusic className="h-3.5 w-3.5 text-[#FF7A1A]" />
                            {postIds.length || playlist.trackCount} tracks
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {postIds.length > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={() => startAudioQueue(playlist.title, postIds, 0)}
                                aria-label={`Play ${playlist.title} audio`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white"
                              >
                                <Headphones className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  openFeedCollection(playlist.title, postIds, postIds[0]);
                                }}
                                aria-label={`Scroll ${playlist.title}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#1C1C22] text-white"
                              >
                                <Play className="h-3.5 w-3.5 fill-white" />
                              </button>
                            </>
                          )}
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!window.confirm(`Delete playlist "${playlist.title}"?`)) return;
                                void deletePlaylist(playlist.id);
                              }}
                              aria-label={`Delete ${playlist.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-[#A4A4AE] hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'liked' && (
            likedGrid.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#A4A4AE]">
                No liked videos yet.
              </p>
            ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    openFeedCollection('Liked Videos', likedPostIds, likedPostIds[0]);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-[#18181D] py-2 text-[12.5px] font-semibold text-white"
                >
                  <Play className="h-3.5 w-3.5 fill-white" />
                  Scroll Liked
                </button>
                <button
                  type="button"
                  onClick={() => startAudioQueue('Liked Videos', likedPostIds, 0)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-2 text-[12.5px] font-semibold text-white"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  Auto-Play Audio
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {likedGrid.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => {
                      openFeedCollection('Liked Videos', likedPostIds, video.id);
                    }}
                    className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/[0.06] bg-[#131317] text-left"
                  >
                    <MediaThumb
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className="h-full w-full object-cover"
                    />
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Add ${video.title} to playlist`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openAddToPlaylist(video.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          e.preventDefault();
                          openAddToPlaylist(video.id);
                        }
                      }}
                      className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <ListPlus className="h-3.5 w-3.5" />
                    </span>
                    <div className="absolute bottom-2 left-2 flex items-center gap-1 text-[11.5px] font-semibold text-white">
                      <Play className="h-[10px] w-[10px] fill-white" />
                      <span>{video.views}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
