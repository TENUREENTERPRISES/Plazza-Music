import { useState } from 'react';
import { Bell, ChevronDown } from 'lucide-react';
import type { ProfileTabId, TabId } from './types/plazza';
import { PROFILE_DATA } from './data/mockData';
import { MobileShell } from './components/layout/MobileShell';
import { BottomNav } from './components/layout/BottomNav';
import {
  DesktopSidebar,
  type DesktopNavId,
} from './components/layout/DesktopSidebar';
import { DesktopDiscoverView } from './components/desktop/DesktopDiscoverView';
import { DiscoverPage } from './pages/DiscoverPage';
import { ExplorePage } from './pages/ExplorePage';
import { StudioPage } from './pages/StudioPage';
import { LivePage } from './pages/LivePage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('discover');
  const [desktopNav, setDesktopNav] = useState<DesktopNavId>('for-you');
  const [profileInitialTab, setProfileInitialTab] =
    useState<ProfileTabId>('content');
  const [desktopSearch, setDesktopSearch] = useState('');

  const handleDesktopSelect = (nav: DesktopNavId) => {
    setDesktopNav(nav);
    if (nav === 'for-you' || nav === 'following') {
      setActiveTab('discover');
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
      setProfileInitialTab('content');
      setActiveTab('profile');
    }
  };

  const handleMobileNavigate = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'discover') setDesktopNav('for-you');
    else if (tab === 'explore') setDesktopNav('explore');
    else if (tab === 'studio') setDesktopNav('studio');
    else if (tab === 'live') setDesktopNav('live');
    else if (tab === 'profile') {
      setProfileInitialTab('content');
      setDesktopNav('profile');
    }
  };

  return (
    <>
      {/* Mobile App (< 768px) — Exact 1:1 Mobile UI */}
      <div className="h-[100dvh] w-full md:hidden">
        <MobileShell>
          <main className="relative min-h-0 flex-1 overflow-hidden">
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
              />
            )}
          </main>
          <BottomNav
            activeTab={activeTab}
            onSelectTab={handleMobileNavigate}
          />
        </MobileShell>
      </div>

      {/* Desktop App (>= 768px) — Exact 1:1 Desktop UI */}
      <div className="relative hidden h-[100dvh] w-full overflow-hidden bg-[#060607] md:flex">
        {/* Ambient Fiery Orange Stage-Light Bokeh Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Left soft glowing amber stage light bank */}
          <div
            className="absolute -left-[4%] top-[22%] h-[320px] w-[360px] rounded-full opacity-45 blur-[82px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,112,26,0.75) 0%, rgba(229,82,8,0.28) 45%, rgba(6,6,7,0) 75%)',
            }}
          />
          <div
            className="absolute left-[22%] top-[24%] h-[210px] w-[210px] -rotate-12 rounded-3xl opacity-35 blur-[36px]"
            style={{
              background:
                'radial-gradient(circle at 25% 28%, rgba(255,155,74,0.95) 0 18%, transparent 32%), radial-gradient(circle at 60% 24%, rgba(255,130,46,0.95) 0 18%, transparent 32%), radial-gradient(circle at 30% 62%, rgba(255,122,26,0.9) 0 18%, transparent 32%), radial-gradient(circle at 66% 58%, rgba(229,82,8,0.9) 0 18%, transparent 32%)',
            }}
          />
          {/* Right soft glowing amber stage light bank */}
          <div
            className="absolute right-[4%] top-[20%] h-[340px] w-[420px] rounded-full opacity-50 blur-[85px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255,118,32,0.8) 0%, rgba(229,82,8,0.3) 48%, rgba(6,6,7,0) 75%)',
            }}
          />
          <div
            className="absolute right-[10%] top-[23%] h-[220px] w-[240px] rotate-12 rounded-3xl opacity-45 blur-[34px]"
            style={{
              background:
                'radial-gradient(circle at 24% 28%, rgba(255,165,92,0.95) 0 18%, transparent 32%), radial-gradient(circle at 58% 26%, rgba(255,138,56,0.95) 0 18%, transparent 32%), radial-gradient(circle at 78% 24%, rgba(255,115,29,0.85) 0 16%, transparent 30%), radial-gradient(circle at 28% 64%, rgba(255,125,36,0.9) 0 18%, transparent 32%), radial-gradient(circle at 62% 62%, rgba(229,82,8,0.9) 0 18%, transparent 32%)',
            }}
          />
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
        />

        {/* Top-Right Floating Profile & Bell Controls */}
        <div className="absolute right-6 top-5 z-30 flex items-center gap-4">
          <button
            type="button"
            aria-label="Notifications"
            className="relative p-1 text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[22px] w-[22px]" strokeWidth={1.85} />
            <span className="absolute right-[3px] top-[3px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
          </button>

          <button
            type="button"
            onClick={() => handleDesktopSelect('profile')}
            aria-label="Open profile"
            className="flex items-center gap-2 outline-none transition-transform active:scale-95"
          >
            <span className="block h-[38px] w-[38px] overflow-hidden rounded-full border border-[#FF7A1A]/75 p-[1.5px] shadow-[0_0_14px_rgba(255,107,26,0.3)]">
              <img
                src={PROFILE_DATA.avatarUrl}
                alt={PROFILE_DATA.name}
                className="h-full w-full rounded-full object-cover object-top"
              />
            </span>
            <ChevronDown className="h-4 w-4 text-[#D4D4DC]" strokeWidth={2} />
          </button>
        </div>

        {/* Center Main Stage */}
        <main className="relative z-10 flex min-w-0 flex-1 items-center justify-center overflow-hidden">
          {desktopNav === 'for-you' || desktopNav === 'following' ? (
            <DesktopDiscoverView
              feedMode={desktopNav}
              onOpenProfile={() => handleDesktopSelect('profile')}
            />
          ) : (
            <div className="flex h-[min(840px,92dvh)] w-full max-w-[460px] flex-col overflow-hidden rounded-[26px] border border-white/[0.1] bg-[#09090B]/95 shadow-[0_24px_80px_rgba(0,0,0,0.8),0_0_40px_rgba(255,107,26,0.08)] backdrop-blur-md">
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
                />
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default App;
