import { useEffect, useRef } from 'react';
import {
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { usePlazzaData } from '../../context/PlazzaDataContext';

/**
 * Persistent Spotify-style background audio player mounted at the app root.
 * Uses an HTML <audio> element + navigator.mediaSession so playlists keep
 * auto-playing when the phone screen is locked or the user switches apps/tabs,
 * complete with Lock Screen / Control Center / headset controls.
 */
export function BackgroundPlaylistPlayer() {
  const {
    audioQueue,
    posts,
    artists,
    toggleAudioQueuePlay,
    nextAudioTrack,
    prevAudioTrack,
    toggleAudioShuffle,
    stopAudioQueue,
  } = usePlazzaData();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentPostId = audioQueue?.postIds[audioQueue.currentIndex] ?? null;
  const currentPost = currentPostId
    ? (posts.find((p) => p.id === currentPostId) ?? null)
    : null;
  const currentArtist = currentPost
    ? (artists.find((a) => a.id === currentPost.artist_id) ?? null)
    : null;
  const mediaUrl = currentPost?.media_url || currentPost?.mobile_media_url || '';

  // Keep <audio> playing / paused in sync with queue state
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioQueue || !mediaUrl) return;

    if (audio.src !== mediaUrl) {
      audio.src = mediaUrl;
      audio.load();
    }

    if (audioQueue.isPlaying) {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Will retry on next explicit user tap
        });
      }
    } else {
      audio.pause();
    }
  }, [audioQueue?.isPlaying, mediaUrl, audioQueue?.currentIndex]);

  // Register MediaSession metadata & hardware / lock-screen controls
  useEffect(() => {
    if (!audioQueue || !currentPost || !('mediaSession' in navigator)) return;

    const artworkUrl =
      currentArtist?.avatar_url || '/images/plazza-icon.png';

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentPost.track_title || currentPost.title,
      artist: currentArtist?.full_name || 'PLAZZA Artist',
      album: audioQueue.title,
      artwork: [
        { src: artworkUrl, sizes: '512x512', type: 'image/png' },
      ],
    });
    navigator.mediaSession.playbackState = audioQueue.isPlaying
      ? 'playing'
      : 'paused';

    const setHandler = (
      action: MediaSessionAction,
      handler: MediaSessionActionHandler | null,
    ) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser
      }
    };

    setHandler('play', () => {
      if (!audioQueue.isPlaying) toggleAudioQueuePlay();
    });
    setHandler('pause', () => {
      if (audioQueue.isPlaying) toggleAudioQueuePlay();
    });
    setHandler('previoustrack', prevAudioTrack);
    setHandler('nexttrack', nextAudioTrack);
    setHandler('seekto', (details) => {
      if (audioRef.current && typeof details.seekTime === 'number') {
        audioRef.current.currentTime = details.seekTime;
      }
    });

    return () => {
      setHandler('play', null);
      setHandler('pause', null);
      setHandler('previoustrack', null);
      setHandler('nexttrack', null);
      setHandler('seekto', null);
    };
  }, [
    audioQueue,
    currentPost,
    currentArtist,
    toggleAudioQueuePlay,
    prevAudioTrack,
    nextAudioTrack,
  ]);

  if (!audioQueue || !currentPost) return null;

  return (
    <div className="fixed inset-x-0 bottom-[74px] z-40 flex justify-center px-3 md:bottom-4 md:left-[260px] md:right-4">
      <audio
        ref={audioRef}
        playsInline
        preload="auto"
        onEnded={nextAudioTrack}
      />

      <div className="flex w-full max-w-[520px] items-center justify-between gap-3 rounded-2xl border border-[#FF7A1A]/45 bg-[#121216]/95 px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.85),0_0_24px_rgba(255,107,26,0.18)] backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <img
            src={currentArtist?.avatar_url || '/images/plazza-icon.png'}
            alt={currentArtist?.full_name || 'PLAZZA'}
            className="h-10 w-10 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-white">
              {currentPost.track_title || currentPost.title}
            </p>
            <p className="truncate text-[11px] text-[#FF9B4A]">
              {audioQueue.title} · {audioQueue.currentIndex + 1}/{audioQueue.postIds.length}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAudioShuffle}
            aria-label="Toggle shuffle"
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              audioQueue.shuffle ? 'text-[#FF7A1A]' : 'text-[#A4A4AE] hover:text-white'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={prevAudioTrack}
            aria-label="Previous track"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <SkipBack className="h-4 w-4 fill-white" />
          </button>
          <button
            type="button"
            onClick={toggleAudioQueuePlay}
            aria-label={audioQueue.isPlaying ? 'Pause playlist' : 'Play playlist'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_14px_rgba(255,107,26,0.5)]"
          >
            {audioQueue.isPlaying ? (
              <Pause className="h-4 w-4 fill-white" />
            ) : (
              <Play className="h-4 w-4 translate-x-[0.5px] fill-white" />
            )}
          </button>
          <button
            type="button"
            onClick={nextAudioTrack}
            aria-label="Next track"
            className="flex h-8 w-8 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <SkipForward className="h-4 w-4 fill-white" />
          </button>
          <button
            type="button"
            onClick={stopAudioQueue}
            aria-label="Close player"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#A4A4AE] hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
