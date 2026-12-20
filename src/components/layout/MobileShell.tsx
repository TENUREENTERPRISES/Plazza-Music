import type { ReactNode } from 'react';

interface MobileShellProps {
  children: ReactNode;
}

export function MobileShell({ children }: MobileShellProps) {
  return (
    <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#060607]">
      {/* Subtle warm ambient backdrop visible only on larger desktop screens */}
      <div
        className="pointer-events-none hidden sm:block absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 40% at 50% 0%, rgba(255, 107, 26, 0.16) 0%, rgba(9, 9, 11, 0) 70%), radial-gradient(ellipse 45% 35% at 50% 100%, rgba(229, 82, 8, 0.12) 0%, rgba(9, 9, 11, 0) 70%)',
        }}
      />

      {/* Mobile Viewport Container: full-bleed on phones, crisp 393×852 frame on desktop */}
      <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#09090B] sm:h-[min(852px,94vh)] sm:w-[393px] sm:rounded-[40px] sm:border sm:border-white/12 sm:shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(255,107,26,0.08)]">
        {children}
      </div>
    </div>
  );
}
