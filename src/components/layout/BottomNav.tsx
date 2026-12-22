import { Compass, Home, PlusSquare, Radio, User } from 'lucide-react';
import type { ComponentType } from 'react';
import type { TabId } from '../../types/plazza';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'discover', label: 'Discover', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'studio', label: 'Studio', icon: PlusSquare },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="safe-pb relative z-30 shrink-0 border-t border-white/[0.08] bg-[#0B0B0D]/95 backdrop-blur-md"
    >
      <div className="grid h-[64px] grid-cols-5 items-center px-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className="group relative flex flex-col items-center justify-center gap-1 py-1.5 outline-none transition-transform duration-200 ease-out active:scale-90"
            >
              {/* Soft warm radial glow behind active icon */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 h-8 w-11 rounded-full blur-md transition-opacity duration-200 ease-out ${
                  isActive ? 'opacity-90' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(circle, rgba(255, 122, 26, 0.5) 0%, rgba(255, 107, 26, 0) 75%)',
                }}
              />
              <Icon
                strokeWidth={isActive ? 2.1 : 1.7}
                className={`relative z-10 h-[22px] w-[22px] transition-all duration-200 ease-out ${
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
            </button>
          );
        })}
      </div>
    </nav>
  );
}
