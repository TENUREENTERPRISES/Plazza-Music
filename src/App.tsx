import { useEffect, useState } from 'react';
import { Bell, ChevronDown, User } from 'lucide-react';
import type { ProfileTabId, TabId } from './types/plazza';
import { MobileShell } from './components/layout/MobileShell';
import { BottomNav } from './components/layout/BottomNav';
import {
  DesktopSidebar,
  type DesktopNavId,
} from './components/layout/DesktopSidebar';
import { DesktopDiscoverView } from './components/desktop/DesktopDiscoverView';
import { DesktopExploreView } from './components/desktop/DesktopExploreView';
import { DesktopLiveView } from './components/desktop/DesktopLiveView';
import { DesktopProfileView } from './components/desktop/DesktopProfileView';
import { DesktopStudioView } from './components/desktop/DesktopStudioView';
import { DesktopCommunityPlaylistsView } from './components/desktop/DesktopCommunityPlaylistsView';
import { AuthModal } from './components/auth/AuthModal';
import { UploadVideoModal } from './components/studio/UploadVideoModal';
import { GoLiveModal } from './components/studio/GoLiveModal';
import { EditProfileModal } from './components/profile/EditProfileModal';
import { CommentsModal } from './components/comments/CommentsModal';
import { AddToPlaylistModal } from './components/playlists/AddToPlaylistModal';
import { BackgroundPlaylistPlayer } from './components/player/BackgroundPlaylistPlayer';
import { NotificationsModal } from './components/notifications/NotificationsModal';
import { CollectionReelModal } from './components/player/CollectionReelModal';
import { ReportContentModal } from './components/report/ReportContentModal';
import { ShareVideoModal } from './components/share/ShareVideoModal';
import { usePlazzaData } from './context/PlazzaDataContext';
import { DiscoverPage } from './pages/DiscoverPage';
import { ExplorePage } from './pages/ExplorePage';
import { StudioPage } from './pages/StudioPage';
import { LivePage } from './pages/LivePage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { HallOfFamePage } from './pages/HallOfFamePage';
import { MobileStartupSplash } from './components/ui/MobileStartupSplash';
import { getProfileSetupStatus } from './lib/profileSetup';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isDesktop;
}

function pauseAllVideos() {
  document.querySelectorAll('video').forEach((v) => {
    v.pause();
    v.muted = true;
  });
}

export function App() {
  const isDesktop = useIsDesktop();
  const [showMobileSplash, setShowMobileSplash] = useState<boolean>(
    () => !isDesktop,
  );
  const {
    user,
    currentArtist,
    setAuthModalOpen,
    openNotifications,
    unreadNotificationsCount,
    viewingArtistId,
    setViewingArtistId,
    setSelectedPostId,
    refreshCatalog,
    connected,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<TabId>('discover');
  const [profileLightMode, setProfileLightMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('plazza_profile_theme') === 'light';
    } catch {
      return false;
    }
  });
  const toggleProfileLightMode = () => {
    setProfileLightMode((prev) => {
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
  const needsProfileSetup = Boolean(
    user && getProfileSetupStatus(currentArtist).needsSetup,
  );
  const isViewingOtherProfile = Boolean(
    activeTab === 'profile' &&
      viewingArtistId &&
      (!user || viewingArtistId !== user.id),
  );

  // Support deep-linked ?video=<postId> URLs shared via WhatsApp/Snapchat
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const videoId = params.get('video');
      if (videoId) {
        setSelectedPostId(videoId);
        setDesktopNav('for-you');
        setActiveTab('discover');
      }
    } catch {
      // ignore URL parsing issues
    }
  }, [setSelectedPostId]);

  // Stop & mute all videos whenever switching tabs/pages or leaving the browser tab
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) pauseAllVideos();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', pauseAllVideos);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', pauseAllVideos);
    };
  }, []);
  const [desktopNav, setDesktopNav] = useState<DesktopNavId>('for-you');
  const [profileInitialTab, setProfileInitialTab] =
    useState<ProfileTabId>('content');
  const [desktopSearch, setDesktopSearch] = useState('');

  const handleDesktopSelect = (nav: DesktopNavId) => {
    if (nav !== 'for-you' && nav !== 'following') {
      pauseAllVideos();
    }
    setDesktopNav(nav);
    if (nav === 'for-you' || nav === 'following') {
      setActiveTab('discover');
      void refreshCatalog();
    } else if (nav === 'explore') {
      setActiveTab('explore');
    } else if (nav === 'live') {
      setActiveTab('live');
    } else if (nav === 'studio') {
      setActiveTab('studio');
    } else if (nav === 'liked') {
      setProfileInitialTab('liked');
      setActiveTab('profile');
    } else if (nav === 'playlists') {
      setProfileInitialTab('playlists');
      setActiveTab('profile');
    } else if (nav === 'saved') {
      setProfileInitialTab('releases');
      setActiveTab('profile');
    } else if (nav === 'profile') {
      setViewingArtistId(null);
      setProfileInitialTab('content');
      setActiveTab('profile');
    } else if (nav === 'settings') {
      setActiveTab('settings');
    }
  };

  const handleOpenArtistProfile = (artistId?: string) => {
    setViewingArtistId(artistId ?? null);
    setProfileInitialTab('content');
    setDesktopNav('profile');
    setActiveTab('profile');
  };

  const handleOpenPost = (postId: string) => {
    setSelectedPostId(postId);
    setDesktopNav('for-you');
    setActiveTab('discover');
  };

  const handleMobileNavigate = (tab: TabId) => {
    if (tab !== 'discover') {
      pauseAllVideos();
    }
    setActiveTab(tab);
    if (tab === 'discover') {
      setDesktopNav('for-you');
      void refreshCatalog();
    } else if (tab === 'explore') setDesktopNav('explore');
    else if (tab === 'studio') setDesktopNav('studio');
    else if (tab === 'live') setDesktopNav('live');
    else if (tab === 'profile') {
      setProfileInitialTab('content');
      setDesktopNav('profile');
    } else if (tab === 'settings') {
      setDesktopNav('settings');
    } else if (tab === 'hall-of-fame') {
      setDesktopNav('explore');
    }
  };

  return (
    <>
      {!isDesktop ? (
        /* Mobile App (< 768px) — Only mounted on mobile so no hidden desktop video plays */
        <div className="h-[100dvh] w-full">
          <MobileShell>
            <main className="relative min-h-0 flex-1 overflow-hidden">
              <div key={activeTab} className="plazza-page-enter h-full w-full">
                {activeTab === 'discover' && (
                  <DiscoverPage onNavigate={handleMobileNavigate} />
                )}
                {activeTab === 'explore' && (
                  <ExplorePage onNavigate={handleMobileNavigate} />
                )}
                {activeTab === 'studio' && (
                  <StudioPage onNavigate={handleMobileNavigate} />
                )}
                {activeTab === 'live' && <LivePage />}
                {activeTab === 'profile' && (
                  <ProfilePage
                    onNavigate={handleMobileNavigate}
                    initialTab={profileInitialTab}
                    isLight={profileLightMode}
                    onToggleLight={toggleProfileLightMode}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsPage
                    onNavigate={handleMobileNavigate}
                    variant="mobile"
                  />
                )}
                {activeTab === 'hall-of-fame' && (
                  <HallOfFamePage
                    onNavigate={handleMobileNavigate}
                    onOpenArtist={handleOpenArtistProfile}
                  />
                )}
              </div>
            </main>
            {!isViewingOtherProfile && activeTab !== 'hall-of-fame' && (
              <BottomNav
                activeTab={activeTab}
                onSelectTab={(tab) => {
                  if (tab === 'profile') setViewingArtistId(null);
                  handleMobileNavigate(tab);
                }}
                profileBadge={needsProfileSetup}
                lightBackdrop={activeTab === 'profile' && profileLightMode}
              />
            )}
          </MobileShell>
        </div>
      ) : (
        /* Desktop App (>= 768px) — Only mounted on desktop so no hidden mobile video plays */
        <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[#060607]">
        {/* Ambient Fiery Orange Stage-Light Bokeh Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform [transform:translateZ(0)] [contain:strict]"
        >
          {/* Left glowing amber stage light bank (3×2 bokeh bulbs) */}
          <div
            className="absolute left-[18%] top-[20%] h-[340px] w-[380px] rounded-full opacity-55 blur-[76px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,112,26,0.8) 0%, rgba(229,82,8,0.32) 48%, rgba(6,6,7,0) 75%)',
            }}
          />
          <div className="absolute left-[22%] top-[23%] grid -rotate-[12deg] grid-cols-3 gap-2.5 opacity-60 blur-[14px]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={`lb-${i}`}
                className="h-[52px] w-[52px] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,190,120,0.95) 0%, rgba(255,118,32,0.85) 50%, rgba(229,82,8,0.2) 85%, transparent 100%)',
                }}
              />
            ))}
          </div>
          {/* Right glowing amber stage light bank (3×2 bokeh bulbs) */}
          <div
            className="absolute right-[4%] top-[19%] h-[360px] w-[420px] rounded-full opacity-60 blur-[80px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,118,32,0.85) 0%, rgba(229,82,8,0.34) 48%, rgba(6,6,7,0) 75%)',
            }}
          />
          <div className="absolute right-[10%] top-[22%] grid rotate-[11deg] grid-cols-3 gap-3 opacity-70 blur-[14px]">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={`rb-${i}`}
                className="h-[58px] w-[58px] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,195,125,0.98) 0%, rgba(255,122,36,0.88) 52%, rgba(229,82,8,0.22) 85%, transparent 100%)',
                }}
              />
            ))}
          </div>
          {/* Subtle dark radial vignette */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 85% 80% at 50% 45%, rgba(6,6,7,0.12) 0%, rgba(6,6,7,0.68) 72%, rgba(4,4,5,0.94) 100%)',
            }}
          />
        </div>

        {/* Left Sidebar */}
        <DesktopSidebar
          activeNav={desktopNav}
          searchQuery={desktopSearch}
          onSearchChange={setDesktopSearch}
          onSearchSubmit={() => handleDesktopSelect('explore')}
          onSelectNav={handleDesktopSelect}
          profileBadge={needsProfileSetup}
        />

        {/* Top-Right Floating Profile & Bell Controls */}
        <div className="absolute right-6 top-5 z-30 flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#141418]/85 px-3 py-1.5 text-[12px] font-medium text-[#E5E5EA] backdrop-blur-md transition-colors hover:border-[#FF7A1A]/60 hover:text-white"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                connected ? 'bg-[#34D399]' : 'bg-[#FF7A1A]'
              }`}
              title={connected ? 'Connected to Supabase' : 'Connecting...'}
            />
            <span>
              {user
                ? currentArtist?.display_name || user.email?.split('@')[0]
                : 'Sign In'}
            </span>
          </button>

          <button
            type="button"
            onClick={openNotifications}
            aria-label="Notifications"
            className="relative p-1 text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[22px] w-[22px]" strokeWidth={1.85} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute right-[3px] top-[3px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDesktopSelect('profile')}
            aria-label="Open profile"
            className="flex items-center gap-2 outline-none transition-transform active:scale-95"
          >
            <span className="flex h-[38px] w-[38px] items-center justify-center overflow-hidden rounded-full border border-[#FF7A1A]/75 bg-[#141418] p-[1.5px] shadow-[0_0_14px_rgba(255,107,26,0.3)]">
              {currentArtist?.avatar_url ? (
                <img
                  src={currentArtist.avatar_url}
                  alt={currentArtist.full_name}
                  className="h-full w-full rounded-full object-cover object-top"
                />
              ) : (
                <User className="h-4 w-4 text-[#D4D4DC]" strokeWidth={1.9} />
              )}
            </span>
            <ChevronDown className="h-4 w-4 text-[#D4D4DC]" strokeWidth={2} />
          </button>
        </div>

        {/* Center Main Stage */}
        <main className="relative z-10 flex min-w-0 flex-1 items-center justify-center overflow-hidden">
          <div
            key={desktopNav}
            className="plazza-page-enter flex h-full w-full items-center justify-center"
          >
            {desktopNav === 'for-you' || desktopNav === 'following' ? (
              <DesktopDiscoverView
                feedMode={desktopNav}
                onOpenProfile={handleOpenArtistProfile}
              />
            ) : desktopNav === 'community-playlists' ? (
              <DesktopCommunityPlaylistsView onNavigate={handleMobileNavigate} />
            ) : activeTab === 'hall-of-fame' ? (
              <HallOfFamePage
                onNavigate={handleMobileNavigate}
                onOpenArtist={handleOpenArtistProfile}
              />
            ) : activeTab === 'explore' ? (
              <DesktopExploreView
                searchQuery={desktopSearch}
                onSearchChange={setDesktopSearch}
                onNavigate={handleMobileNavigate}
                onOpenArtist={handleOpenArtistProfile}
                onOpenPost={handleOpenPost}
              />
            ) : activeTab === 'live' ? (
              <DesktopLiveView />
            ) : activeTab === 'studio' ? (
              <DesktopStudioView onNavigate={handleMobileNavigate} />
            ) : activeTab === 'settings' ? (
              <SettingsPage
                onNavigate={handleMobileNavigate}
                variant="desktop"
              />
            ) : (
              <DesktopProfileView
                initialTab={profileInitialTab}
                sectionMode={
                  desktopNav === 'liked'
                    ? 'liked'
                    : desktopNav === 'playlists'
                      ? 'playlists'
                      : desktopNav === 'saved'
                        ? 'saved'
                        : 'profile'
                }
                onNavigate={handleMobileNavigate}
                onOpenPost={handleOpenPost}
              />
            )}
          </div>
        </main>
      </div>
      )}
      <AuthModal />
      <UploadVideoModal />
      <GoLiveModal onNavigate={handleMobileNavigate} />
      <EditProfileModal />
      <CommentsModal onOpenArtistProfile={handleOpenArtistProfile} />
      <AddToPlaylistModal />
      <NotificationsModal
        onOpenPost={handleOpenPost}
        onOpenArtistProfile={handleOpenArtistProfile}
      />
      <CollectionReelModal />
      <ReportContentModal />
      <ShareVideoModal />
      <BackgroundPlaylistPlayer />
      {!isDesktop && showMobileSplash && (
        <MobileStartupSplash onComplete={() => setShowMobileSplash(false)} />
      )}
    </>
  );
}

export default App;
