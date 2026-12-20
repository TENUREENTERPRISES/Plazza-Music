import { memo } from 'react';
import { Music2, Pause, Play } from 'lucide-react';

interface AudioPlayerBarProps {
  title: string;
  artist: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
}

export const AudioPlayerBar = memo(function AudioPlayerBar({
  title,
  artist,
  isPlaying,
  onTogglePlay,
}: AudioPlayerBarProps) {
  return (
    <div className="flex h-[42px] w-full items-center justify-between rounded-xl border border-white/[0.12] bg-[#101014]/88 px-3">
      <div className="flex min-w-0 items-center gap-2">
        <Music2 className="h-3.5 w-3.5 shrink-0 text-[#E5E5EA]" strokeWidth={2} />
        <span className="truncate text-[12.5px] font-medium text-[#F4F4F6]">
          {title}
          <span className="mx-1.5 text-[#A4A4AE]">·</span>
          <span className="font-normal text-[#D4D4DC]">{artist}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Pause track' : 'Play track'}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#FF7A1A]/85 bg-[#FF7A1A]/15 text-[#FF8A38] transition-colors hover:bg-[#FF7A1A]/25 active:scale-95"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
        ) : (
          <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" strokeWidth={2} />
        )}
      </button>
    </div>
  );
});
