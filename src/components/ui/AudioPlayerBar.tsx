import { memo } from 'react';
import {
  Heart,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';

interface AudioPlayerBarProps {
  title: string;
  artist: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
  artworkUrl?: string;
  isLiked?: boolean;
  onToggleLike?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  progress?: number;
}

export const AudioPlayerBar = memo(function AudioPlayerBar({
  title,
  artist,
  isPlaying,
  onTogglePlay,
  artworkUrl,
  isLiked = false,
  onToggleLike,
  onPrev,
  onNext,
  progress = 0.35,
}: AudioPlayerBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));

  return (
    <div className="w-full rounded-[20px] border border-white/[0.12] bg-[#141418]/92 px-3 pb-2.5 pt-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2.5">
        {/* Artwork + Orange Waveform + Track/Artist */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="h-[40px] w-[40px] shrink-0 rounded-xl border border-white/10 object-cover"
            />
          ) : (
            <div className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1B1B22]">
              <Music2 className="h-4 w-4 text-[#FF8A38]" strokeWidth={2} />
            </div>
          )}

          {/* 4-bar orange audio waveform */}
          <span
            aria-hidden="true"
            className="flex h-4 shrink-0 items-center gap-[2.5px] px-0.5"
          >
            <span className="h-2 w-[2px] rounded-full bg-[#FF7A1A]" />
            <span className="h-3.5 w-[2px] rounded-full bg-[#FF7A1A]" />
            <span className="h-2.5 w-[2px] rounded-full bg-[#FF7A1A]" />
            <span className="h-1.5 w-[2px] rounded-full bg-[#FF7A1A]" />
          </span>

          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
              {title}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] leading-tight text-[#A4A4AE]">
              {artist}
            </p>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {onToggleLike && (
            <button
              type="button"
              onClick={onToggleLike}
              aria-label={isLiked ? 'Remove from favourites' : 'Favourite track'}
              className="p-1 text-white/85 transition-transform hover:text-white active:scale-90"
            >
              <Heart
                className={`h-[18px] w-[18px] ${
                  isLiked ? 'fill-[#FF7A1A] text-[#FF7A1A]' : 'text-white/85'
                }`}
                strokeWidth={1.85}
              />
            </button>
          )}
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="p-1 text-white/90 transition-transform hover:text-white active:scale-90"
            >
              <SkipBack className="h-[17px] w-[17px] fill-current" strokeWidth={1.8} />
            </button>
          )}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause track' : 'Play track'}
            className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border border-[#FF9B4A]/80 bg-gradient-to-br from-[#FF8A38] to-[#E55A08] text-white shadow-[0_0_18px_rgba(255,122,26,0.55)] transition-transform active:scale-90"
          >
            {isPlaying ? (
              <Pause className="h-[16px] w-[16px] fill-current" strokeWidth={2} />
            ) : (
              <Play className="h-[16px] w-[16px] translate-x-[0.5px] fill-current" strokeWidth={2} />
            )}
          </button>
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="p-1 text-white/90 transition-transform hover:text-white active:scale-90"
            >
              <SkipForward className="h-[17px] w-[17px] fill-current" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {/* Rounded Orange Playback Progress Bar */}
      <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.14]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#FF7A1A] to-[#FF9B4A] transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
});
