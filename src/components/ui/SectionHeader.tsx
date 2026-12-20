import { ChevronRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="font-display text-[15.5px] font-semibold tracking-[-0.015em] text-[#F8F8FA]">
        {title}
      </h2>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="flex items-center gap-0.5 text-[12.5px] font-medium text-[#FF7A1A] transition-opacity hover:opacity-85 active:opacity-70"
        >
          <span>{actionLabel}</span>
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
      )}
    </div>
  );
}
