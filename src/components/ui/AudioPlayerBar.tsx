import { memo, useCallback, useRef, useState } from 'react';
import {
  Heart,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { getPlatformLabel, type SongLink } from '../../lib/songLinks';
import { MusicPlatformIcon } from './MusicPlatformIcon';

interface AudioPlayerBarProps {
  title: string;
  artist: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
  artworkUrl?: string;
  songLinks?: SongLink[];
  isLiked?: boolean;
  onToggleLike?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSeek?: (fraction: number) => void;
  progress?: number;
}

export const AudioPlayerBar = memo(function AudioPlayerBar({
  title,
  artist,
  isPlaying,
  onTogglePlay,
  artworkUrl,
  songLinks = [],
  isLiked = false,
  onToggleLike,
  onPrev,
  onNext,
  onSeek,
  progress = 0.35,
}: AudioPlayerBarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const seekFromClientX = useCallback(
    (clientX: number) => {
      if (!onSeek || !trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const fraction = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      onSeek(fraction);
    },
    [onSeek],
  );

  const pct = Math.max(0, Math.min(100, progress * 100));

  return (
    <div className="plazza-liquid-glass w-full rounded-[22px] px-3.5 pb-3 pt-3">
      <div className="flex items-center justify-between gap-2.5">
        {/* Artwork + Orange Waveform + Track/Artist */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt={title}
              className="h-[44px] w-[44px] shrink-0 rounded-xl border border-white/10 object-cover"
            />
          ) : (
            <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1B1B22]">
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
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                {title}
              </p>
              {songLinks.length > 0 && (
                <div className="flex shrink-0 items-center gap-1">
                  {songLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Open on ${getPlatformLabel(link.platform)}`}
                      title={`Listen on ${getPlatformLabel(link.platform)}`}
                      className="flex h-[20px] w-[20px] items-center justify-center rounded-full border border-white/15 bg-black/50 transition-transform hover:scale-110 active:scale-95"
                    >
                      <MusicPlatformIcon
                        platform={link.platform}
                        className="h-3 w-3"
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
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
            className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#FF8533]/50 bg-gradient-to-br from-[#FF6A0A] to-[#F25A00] text-white shadow-[0_0_16px_rgba(255,96,6,0.45)] transition-transform active:scale-90"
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

      {/* Interactive Scrubbable Orange Playback Progress Bar */}
      <div
        ref={trackRef}
        role="slider"
        aria-label="Seek video playback"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        onPointerDown={(e) => {
          if (!onSeek) return;
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          seekFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          e.stopPropagation();
          seekFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          if (!dragging) return;
          e.stopPropagation();
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          setDragging(false);
        }}
        onPointerCancel={() => setDragging(false)}
        className={`mt-1.5 py-1.5 ${onSeek ? 'cursor-pointer touch-none' : ''}`}
      >
        <div className="relative h-[3.5px] w-full rounded-full bg-[#353432]/85">
          <div
            className={`h-full rounded-full bg-gradient-to-r from-[#F65F00] to-[#FF7A1A] ${
              dragging ? '' : 'transition-[width] duration-100'
            }`}
            style={{ width: `${pct}%` }}
          />
          {onSeek && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)] transition-all ${
                dragging ? 'h-3 w-3 opacity-100' : 'h-2 w-2 opacity-90'
              }`}
              style={{ left: `${pct}%` }}
            />
          )}
        </div>
      </div>
    </div>
  );
});
