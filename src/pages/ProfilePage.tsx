import { useEffect, useState } from 'react';
import {
  BarChart2,
  Camera,
  CheckCircle2,
  FileText,
  Headphones,
  Link2,
  ListMusic,
  ListPlus,
  Play,
  Plus,
  Settings,
  Share,
  Trash2,
} from 'lucide-react';
import type { ProfileTabId, TabId } from '../types/plazza';
import { PageHeader } from '../components/layout/PageHeader';
import { ArtistAvatar } from '../components/ui/ArtistAvatar';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { MediaThumb } from '../components/ui/MediaThumb';
import { usePlazzaData } from '../context/PlazzaDataContext';
import { getProfileSetupStatus } from '../lib/profileSetup';

interface ProfilePageProps {
  onNavigate: (tab: TabId) => void;
  initialTab?: ProfileTabId;
}

const PROFILE_TABS: { id: ProfileTabId; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'releases', label: 'Releases' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'liked', label: 'Liked' },
];

export function ProfilePage({ onNavigate, initialTab = 'content' }: ProfilePageProps) {
  const {
    user,
    currentArtist,
    artists: dbArtists,
    posts: dbPosts,
    releases: dbReleases,
    playlists: dbPlaylists,
    viewingArtistId,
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
        followers: String(viewedArtist!.followers_count ?? 0),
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
          followers: String(currentArtist?.followers_count ?? 0),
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
    <div className="flex h-full w-full flex-col bg-[#09090B]">
      <PageHeader
        title="Profile"
        rightSlot={
          <>
            <button
              type="button"
              aria-label="Share profile"
              className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
            >
              <Share className="h-[20px] w-[20px]" strokeWidth={1.85} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
            >
              <Settings className="h-[20px] w-[20px]" strokeWidth={1.85} />
            </button>
          </>
        }
      />

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-5">
        {/* New Account Setup Prompt */}
        {!isViewingOther &&
          isSignedIn &&
          (() => {
            const setup = getProfileSetupStatus(currentArtist);
            if (!setup.needsSetup) return null;
            return (
              <div className="mb-4 mt-1 rounded-2xl border border-[#FF7A1A]/55 bg-gradient-to-br from-[#2A1408]/95 via-[#171110] to-[#111115] p-4 shadow-[0_0_24px_rgba(255,107,26,0.16)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FF8A38]">
                      Account Setup
                    </p>
                    <h3 className="font-display mt-0.5 text-[16px] font-bold text-white">
                      Finish setting up your profile
                    </h3>
                    <p className="mt-0.5 text-[12px] text-[#C8C8D0]">
                      Add a profile picture and bio so people can discover you on PLAZZA.
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-center gap-2.5 text-[12.5px]">
                    {setup.hasCustomPfp ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Camera className="h-4 w-4 shrink-0 text-[#FF8A38]" />
                    )}
                    <span
                      className={
                        setup.hasCustomPfp
                          ? 'text-[#9A9AA4] line-through'
                          : 'font-medium text-white'
                      }
                    >
                      Add a profile picture
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[12.5px]">
                    {setup.hasCustomBio ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <FileText className="h-4 w-4 shrink-0 text-[#FF8A38]" />
                    )}
                    <span
                      className={
                        setup.hasCustomBio
                          ? 'text-[#9A9AA4] line-through'
                          : 'font-medium text-white'
                      }
                    >
                      Write your bio
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openEditProfile}
                  className="mt-3.5 w-full rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-2 text-[13px] font-semibold text-white shadow-[0_0_16px_rgba(255,107,26,0.4)] transition-transform active:scale-95"
                >
                  Complete Profile
                </button>
              </div>
            );
          })()}

        {/* Profile Identity Row */}
        <div className="flex items-center gap-4 pt-1">
          <ArtistAvatar
            src={profileView.avatarUrl}
            alt={profileView.name}
            size={80}
            ring
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display truncate text-[21px] font-bold leading-tight text-[#F8F8FA]">
                {profileView.name}
              </h2>
              {profileView.verified && (
                <VerifiedBadge className="h-[16px] w-[16px]" />
              )}
            </div>
            <p className="mt-0.5 text-[13.5px] text-[#B4B4BE]">
              {profileView.handle}
            </p>
          </div>
        </div>

        {/* 3-Column Stats */}
        <div className="mt-5 grid grid-cols-3 text-center">
          <div>
            <p className="font-display text-[17.5px] font-bold leading-tight text-[#F8F8FA]">
              {profileView.followers}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#B4B4BE]">Followers</p>
          </div>
          <div>
            <p className="font-display text-[17.5px] font-bold leading-tight text-[#F8F8FA]">
              {profileView.following}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#B4B4BE]">Following</p>
          </div>
          <div>
            <p className="font-display text-[17.5px] font-bold leading-tight text-[#F8F8FA]">
              {profileView.releases}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#B4B4BE]">Releases</p>
          </div>
        </div>

        {/* Bio */}
        <div className="mt-4 space-y-0.5 text-[12.5px] leading-[1.45] text-[#E5E5EA]">
          <p>{profileView.bioLine1}</p>
          {profileView.bioLine2 && (
            <p className="flex items-center gap-1.5">
              <span>{profileView.bioLine2}</span>
              <Link2
                className="h-3.5 w-3.5 shrink-0 text-[#FF7A1A]"
                strokeWidth={2.2}
              />
            </p>
          )}
        </div>

        {/* Edit Profile / Follow + Analytics Row */}
        <div className="mt-3.5 flex items-center gap-2.5">
          {isViewingOther ? (
            <button
              type="button"
              onClick={() => void toggleInteraction('artist', profileView.id, 'follow')}
              className={`flex-1 rounded-full py-[9px] text-[13.5px] font-semibold transition-all active:scale-[0.98] ${
                hasInteraction('artist', profileView.id, 'follow')
                  ? 'border border-white/25 bg-white/10 text-white'
                  : 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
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
              className="flex-1 rounded-full border border-white/[0.12] bg-[#16161A] py-[9px] text-[13.5px] font-semibold text-[#F8F8FA] transition-colors hover:border-white/25 active:scale-[0.98]"
            >
              Edit Profile
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex-1 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-[9px] text-[13.5px] font-semibold text-white shadow-[0_0_16px_rgba(255,107,26,0.4)] active:scale-[0.98]"
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            aria-label="Open Studio analytics"
            className="flex h-[39px] w-[44px] shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#16161A] text-[#F8F8FA] transition-colors hover:border-[#FF7A1A]/50 active:scale-95"
          >
            <BarChart2 className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
        </div>

        {/* 4 Category Tabs */}
        <div className="mt-4 flex items-center justify-between gap-1">
          {PROFILE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full px-3.5 py-[6px] text-[12.5px] font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_14px_rgba(255,107,26,0.4)]'
                    : 'text-[#C8C8D0] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="mt-3.5">
          {activeTab === 'content' && (
            contentGrid.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#A4A4AE]">
                No uploaded videos yet.
              </p>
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
