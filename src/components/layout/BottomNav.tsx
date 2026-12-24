import { Compass, Home, PlusSquare, Radio, User } from 'lucide-react';
import type { ComponentType } from 'react';
import type { TabId } from '../../types/plazza';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  profileBadge?: boolean;
  lightBackdrop?: boolean;
}

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number; fill?: string }>;
}[] = [
  { id: 'discover', label: 'Discover', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'studio', label: 'Create', icon: PlusSquare },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  profileBadge = false,
  lightBackdrop = false,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`safe-pb relative z-30 shrink-0 px-3.5 pt-2 transition-colors duration-200 ${
        lightBackdrop ? 'bg-[#F6F6F8]' : 'bg-[#09090B]'
      }`}
    >
      <div className="plazza-liquid-glass grid h-[68px] grid-cols-5 items-center rounded-[28px] px-2">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className="group relative flex h-full flex-col items-center justify-center gap-1 outline-none transition-transform duration-200 ease-out active:scale-90"
            >
              {/* Soft warm radial glow behind active icon */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 h-8 w-11 rounded-full blur-md transition-opacity duration-200 ease-out ${
                  isActive ? 'opacity-90' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(251, 126, 28, 0.34) 0%, rgba(251, 126, 28, 0) 72%)',
                }}
              />
              <span className="relative z-10 flex items-center justify-center">
                <Icon
                  strokeWidth={isActive ? 2.1 : 1.75}
                  fill={isActive && id === 'discover' ? '#FB7E1C' : 'none'}
                  className={`h-[21px] w-[21px] transition-all duration-200 ease-out ${
                    isActive
                      ? 'scale-105 text-[#FB7E1C] drop-shadow-[0_0_8px_rgba(251,126,28,0.45)]'
                      : 'text-[#E5E5EA]/85 group-hover:text-white'
                  }`}
                />
                {id === 'profile' && profileBadge && (
                  <span
                    aria-label="Finish setting up your profile"
                    className="absolute -right-1 -top-0.5 h-[9px] w-[9px] rounded-full bg-red-500 ring-2 ring-[#141418] shadow-[0_0_8px_rgba(239,68,68,0.9)]"
                  />
                )}
              </span>
              <span
                className={`relative z-10 text-[10.5px] font-medium tracking-[-0.01em] transition-colors duration-200 ease-out ${
                  isActive ? 'text-[#FB7E1C]' : 'text-[#A4A4AE] group-hover:text-white'
                }`}
              >
                {label}
              </span>
              {/* Active orange bottom indicator bar */}
              <span
                aria-hidden="true"
                className={`absolute bottom-0 h-[2.5px] w-9 rounded-full bg-[#EC711B] shadow-[0_0_6px_rgba(236,113,27,0.55)] transition-all duration-200 ease-out ${
                  isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
