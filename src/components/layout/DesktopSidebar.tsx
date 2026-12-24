import {
  Bookmark,
  Compass,
  Heart,
  Home,
  ListMusic,
  PlusSquare,
  Radio,
  Search,
  Settings,
  User,
  Users,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { PlazzaLogo } from '../ui/PlazzaLogo';

export type DesktopNavId =
  | 'for-you'
  | 'following'
  | 'explore'
  | 'live'
  | 'community-playlists'
  | 'liked'
  | 'playlists'
  | 'saved'
  | 'studio'
  | 'profile'
  | 'settings';

interface DesktopSidebarProps {
  activeNav: DesktopNavId;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSelectNav: (nav: DesktopNavId) => void;
  profileBadge?: boolean;
}

interface SidebarItemConfig {
  id: DesktopNavId;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}

const DISCOVER_ITEMS: SidebarItemConfig[] = [
  { id: 'for-you', label: 'For You', icon: Home },
  { id: 'following', label: 'Following', icon: Users },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'community-playlists', label: 'Community Playlists', icon: ListMusic },
];

const YOUR_MUSIC_ITEMS: SidebarItemConfig[] = [
  { id: 'liked', label: 'Liked Videos', icon: Heart },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'saved', label: 'Saved', icon: Bookmark },
];

const CREATOR_ITEMS: SidebarItemConfig[] = [
  { id: 'studio', label: 'Studio', icon: PlusSquare },
  { id: 'profile', label: 'Profile', icon: User },
];

function SidebarRow({
  item,
  isActive,
  onClick,
  showRedDot = false,
}: {
  item: SidebarItemConfig;
  isActive: boolean;
  onClick: () => void;
  showRedDot?: boolean;
}) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`group flex w-full items-center gap-3.5 rounded-full px-3.5 py-[9px] text-[14px] transition-all duration-150 ${
        isActive
          ? 'border border-[#FF7A1A]/75 bg-[#FF7A1A]/[0.12] font-medium text-[#FF8A38] shadow-[0_0_20px_rgba(255,107,26,0.22),inset_0_1px_0_rgba(255,170,110,0.16)]'
          : 'border border-transparent font-normal text-[#E5E5EA]/90 hover:bg-white/[0.05] hover:text-white'
      }`}
    >
      <span className="relative shrink-0">
        <Icon
          strokeWidth={isActive ? 1.9 : 1.7}
          className={`h-[19px] w-[19px] transition-colors ${
            isActive
              ? 'text-[#FF8A38] drop-shadow-[0_0_8px_rgba(255,122,26,0.55)]'
              : 'text-[#E5E5EA]/85 group-hover:text-white'
          }`}
        />
        {showRedDot && (
          <span
            aria-label="Finish setting up your profile"
            className="absolute -right-1 -top-0.5 h-[8px] w-[8px] rounded-full bg-red-500 ring-2 ring-[#060607] shadow-[0_0_8px_rgba(239,68,68,0.9)]"
          />
        )}
      </span>
      <span className="truncate leading-none">{item.label}</span>
    </button>
  );
}

export function DesktopSidebar({
  activeNav,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onSelectNav,
  profileBadge = false,
}: DesktopSidebarProps) {
  return (
    <aside className="relative z-20 flex h-full w-[244px] shrink-0 flex-col justify-between px-5 pb-6 pt-5">
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Official PLAZZA | MUSIC Brand Lockup */}
        <button
          type="button"
          onClick={() => onSelectNav('for-you')}
          aria-label="PLAZZA Music home"
          className="mb-6 flex items-center gap-3 text-left outline-none"
        >
          <PlazzaLogo className="h-[44px] w-[44px]" />
          <span aria-hidden="true" className="h-[34px] w-[1px] bg-white/35" />
          <img
            src="/images/plazza-text.jpg"
            alt="PLAZZA MUSIC"
            draggable={false}
            className="h-[33px] w-auto select-none object-contain mix-blend-screen [filter:brightness(0.88)_contrast(2.1)_saturate(1.2)]"
          />
        </button>

        {/* Search Pill */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="mb-6"
        >
          <label className="flex h-[38px] w-full items-center gap-2.5 rounded-full border border-white/[0.08] bg-[#18181C]/90 px-3.5 transition-colors focus-within:border-[#FF7A1A]/55">
            <Search className="h-[16px] w-[16px] shrink-0 text-[#B4B4BE]" strokeWidth={1.9} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[13.5px] text-white placeholder-[#B4B4BE] outline-none"
            />
          </label>
        </form>

        {/* Scrollable Navigation Sections */}
        <nav
          aria-label="Desktop navigation"
          className="no-scrollbar flex-1 space-y-5 overflow-y-auto"
        >
          {/* DISCOVER */}
          <div className="space-y-1">
            <p className="mb-2 px-3.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8E8E98]">
              Discover
            </p>
            {DISCOVER_ITEMS.map((item) => (
              <SidebarRow
                key={item.id}
                item={item}
                isActive={activeNav === item.id}
                onClick={() => onSelectNav(item.id)}
              />
            ))}
          </div>

          <div className="border-t border-white/[0.08]" />

          {/* YOUR MUSIC */}
          <div className="space-y-1">
            <p className="mb-2 px-3.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8E8E98]">
              Your Music
            </p>
            {YOUR_MUSIC_ITEMS.map((item) => (
              <SidebarRow
                key={item.id}
                item={item}
                isActive={activeNav === item.id}
                onClick={() => onSelectNav(item.id)}
              />
            ))}
          </div>

          <div className="border-t border-white/[0.08]" />

          {/* CREATOR */}
          <div className="space-y-1">
            <p className="mb-2 px-3.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#8E8E98]">
              Creator
            </p>
            {CREATOR_ITEMS.map((item) => (
              <SidebarRow
                key={item.id}
                item={item}
                isActive={activeNav === item.id}
                showRedDot={item.id === 'profile' && profileBadge}
                onClick={() => onSelectNav(item.id)}
              />
            ))}
          </div>
        </nav>
      </div>

      {/* Bottom Utility Link */}
      <div className="mt-4 space-y-1 border-t border-white/[0.08] pt-3">
        <button
          type="button"
          onClick={() => onSelectNav('settings')}
          aria-current={activeNav === 'settings' ? 'page' : undefined}
          className={`group flex w-full items-center gap-3.5 rounded-full px-3.5 py-[9px] text-[14px] transition-all duration-150 ${
            activeNav === 'settings'
              ? 'border border-[#FF7A1A]/75 bg-[#FF7A1A]/[0.12] font-medium text-[#FF8A38] shadow-[0_0_20px_rgba(255,107,26,0.22),inset_0_1px_0_rgba(255,170,110,0.16)]'
              : 'border border-transparent font-normal text-[#E5E5EA]/90 hover:bg-white/[0.05] hover:text-white'
          }`}
        >
          <Settings
            strokeWidth={activeNav === 'settings' ? 1.9 : 1.7}
            className={`h-[19px] w-[19px] shrink-0 transition-colors ${
              activeNav === 'settings'
                ? 'text-[#FF8A38] drop-shadow-[0_0_8px_rgba(255,122,26,0.55)]'
                : 'text-[#E5E5EA]/85 group-hover:text-white'
            }`}
          />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
