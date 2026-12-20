import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  rightSlot?: ReactNode;
}

export function PageHeader({ title, rightSlot }: PageHeaderProps) {
  return (
    <header className="safe-pt flex shrink-0 items-center justify-between px-4 pb-3">
      <h1 className="font-display text-[26px] font-bold leading-none tracking-[-0.025em] text-[#F8F8FA]">
        {title}
      </h1>
      {rightSlot && <div className="flex items-center gap-3">{rightSlot}</div>}
    </header>
  );
}
