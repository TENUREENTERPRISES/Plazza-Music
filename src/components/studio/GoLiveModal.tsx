import { useEffect, useRef, useState } from 'react';
import { Calendar, Camera, Radio, X } from 'lucide-react';
import type { TabId } from '../../types/plazza';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface GoLiveModalProps {
  onNavigate: (tab: TabId) => void;
}

type LiveMode = 'now' | 'schedule';

function formatScheduleLabel(value: string): string {
  if (!value) return 'Upcoming · TBA';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const time = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${day} · ${time}`;
}

export function GoLiveModal({ onNavigate }: GoLiveModalProps) {
  const {
    goLiveModalOpen,
    setGoLiveModalOpen,
    createLiveEvent,
    currentArtist,
  } = usePlazzaData();

  const [mode, setMode] = useState<LiveMode>('now');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!goLiveModalOpen) {
      stopCamera();
      setError(null);
      setCameraError(null);
    }
    return () => stopCamera();
  }, [goLiveModalOpen]);

  const startCameraPreview = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera permission was blocked or unavailable. You can still start the live session.');
    }
  };

  if (!goLiveModalOpen) return null;

  const handleClose = () => {
    stopCamera();
    setGoLiveModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a title for your live stream.');
      return;
    }
    if (mode === 'schedule' && !scheduledAt) {
      setError('Please choose a date and time for your scheduled live.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await createLiveEvent({
        title: cleanTitle,
        subtitle:
          subtitle.trim() ||
          (mode === 'now'
            ? `${currentArtist?.full_name || 'Artist'} is live now`
            : 'Scheduled live performance'),
        status: mode === 'now' ? 'live_now' : 'upcoming',
        date_time_label:
          mode === 'now' ? 'Live Now' : formatScheduleLabel(scheduledAt),
      });
      setTitle('');
      setSubtitle('');
      setScheduledAt('');
      stopCamera();
      setGoLiveModalOpen(false);
      onNavigate('live');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create live session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-[24px] border border-white/[0.12] bg-[#111115] p-6 shadow-[0_28px_90px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close Go Live modal"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A20] text-[#D4D4DC] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-[22px] font-bold text-white">Go Live</h2>
        <p className="mt-1 text-[13px] text-[#A4A4AE]">
          Start a live session right now or schedule one for your fans.
        </p>

        {/* Mode Switch */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.08] bg-[#18181D] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('now');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-semibold transition-all ${
              mode === 'now'
                ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                : 'text-[#C8C8D0] hover:text-white'
            }`}
          >
            <Radio className="h-4 w-4" />
            Go Live Now
          </button>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('schedule');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-semibold transition-all ${
              mode === 'schedule'
                ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                : 'text-[#C8C8D0] hover:text-white'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Schedule Live
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          {mode === 'now' && (
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0B0B0D]">
              {cameraActive ? (
                <div className="relative aspect-video w-full">
                  <video
                    ref={videoRef}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#E5252A] px-2.5 py-0.5 text-[10.5px] font-bold uppercase text-white">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    Preview
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCameraPreview()}
                  className="flex w-full flex-col items-center justify-center gap-2 py-8 text-center transition-colors hover:bg-white/[0.03]"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#FF7A1A]/45 bg-[#FF7A1A]/15 text-[#FF9B4A]">
                    <Camera className="h-5 w-5" />
                  </span>
                  <span className="text-[13px] font-semibold text-white">
                    Enable Camera Preview
                  </span>
                  <span className="text-[11.5px] text-[#A4A4AE]">
                    Optional — check your framing before going live
                  </span>
                </button>
              )}
              {cameraError && (
                <p className="border-t border-white/[0.08] px-3 py-2 text-[11.5px] text-[#FF9B4A]">
                  {cameraError}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[#D4D4DC]">
              Stream Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                mode === 'now'
                  ? 'e.g. Late Night Acoustic Session'
                  : 'e.g. New Single Release Listening Party'
              }
              maxLength={80}
              className="w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#767680] outline-none focus:border-[#FF7A1A]/75"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[#D4D4DC]">
              Description / Location
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Live from the studio"
              maxLength={100}
              className="w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#767680] outline-none focus:border-[#FF7A1A]/75"
            />
          </div>

          {mode === 'schedule' && (
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[#D4D4DC]">
                Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 py-2.5 text-[13.5px] text-white outline-none focus:border-[#FF7A1A]/75 [color-scheme:dark]"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/12 px-3 py-2 text-[12.5px] text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-3 text-[14px] font-semibold text-white shadow-[0_0_20px_rgba(255,107,26,0.45)] transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {submitting
              ? mode === 'now'
                ? 'Starting Live...'
                : 'Scheduling...'
              : mode === 'now'
                ? 'Start Live Now'
                : 'Schedule Live Event'}
          </button>
        </form>
      </div>
    </div>
  );
}
