import { Compass, Home, PlusSquare, Radio, User } from 'lucide-react';
import type { ComponentType } from 'react';
import type { TabId } from '../../types/plazza';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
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

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="safe-pb relative z-30 shrink-0 bg-[#09090B] px-3 pt-1"
    >
      <div className="grid h-[64px] grid-cols-5 items-center rounded-[24px] border border-white/[0.1] bg-[#141418]/92 px-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.75)] backdrop-blur-xl">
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
                    'radial-gradient(circle, rgba(255, 122, 26, 0.5) 0%, rgba(255, 107, 26, 0) 75%)',
                }}
              />
              <Icon
                strokeWidth={isActive ? 2.1 : 1.75}
                fill={isActive && id === 'discover' ? '#FF7A1A' : 'none'}
                className={`relative z-10 h-[21px] w-[21px] transition-all duration-200 ease-out ${
                  isActive
                    ? 'scale-105 text-[#FF7A1A] drop-shadow-[0_0_8px_rgba(255,122,26,0.55)]'
                    : 'text-[#E5E5EA]/85 group-hover:text-white'
                }`}
              />
              <span
                className={`relative z-10 text-[10.5px] font-medium tracking-[-0.01em] transition-colors duration-200 ease-out ${
                  isActive ? 'text-[#FF7A1A]' : 'text-[#A4A4AE] group-hover:text-white'
                }`}
              >
                {label}
              </span>
              {/* Active orange bottom indicator bar */}
              <span
                aria-hidden="true"
                className={`absolute bottom-[3px] h-[2.5px] w-7 rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.75)] transition-all duration-200 ease-out ${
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
