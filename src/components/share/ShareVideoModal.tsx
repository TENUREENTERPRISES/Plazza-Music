import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Flag,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { openReportContentModal } from '../report/ReportContentModal';

const OPEN_SHARE_EVENT = 'plazza:open-share-modal';
const PUBLIC_WEB_ORIGIN = 'https://plazza-music.appfinder2026.workers.dev';

export function openShareVideoModal(postId: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SHARE_EVENT, { detail: { postId } }));
}

export function ShareVideoModal() {
  const { posts, artists, recordShare } = usePlazzaData();
  const [postId, setPostId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ postId?: string }>;
      if (custom.detail?.postId) {
        setPostId(custom.detail.postId);
        setCopied(false);
      }
    };
    window.addEventListener(OPEN_SHARE_EVENT, handler);
    return () => window.removeEventListener(OPEN_SHARE_EVENT, handler);
  }, []);

  if (!postId) return null;

  const post = posts.find((p) => p.id === postId);
  if (!post) return null;

  const artist = artists.find((a) => a.id === post.artist_id);
  const title = post.title || post.track_title || 'PLAZZA Music Video';
  const creatorName = artist?.full_name || 'PLAZZA Artist';
  const shareUrl = `${PUBLIC_WEB_ORIGIN}/?video=${encodeURIComponent(post.id)}`;
  const shareText = `Watch "${title}" by ${creatorName} on PLAZZA Music`;
  const shareMessage = `${shareText}\n${shareUrl}`;

  const markShared = () => {
    void recordShare(post.id);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
    markShared();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const openNativeShare = async () => {
    markShared();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
        setPostId(null);
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    await copyLink();
  };

  const shareToWhatsApp = () => {
    markShared();
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
      '_blank',
      'noopener,noreferrer',
    );
    setPostId(null);
  };

  const shareToSnapchat = async () => {
    markShared();
    // On iOS / mobile, native share sheet lets the user pick Snapchat directly with the link attached
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
        setPostId(null);
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    window.open(
      `https://www.snapchat.com/scan?attachmentUrl=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer',
    );
    setPostId(null);
  };

  const shareToMessages = () => {
    markShared();
    window.location.href = `sms:&body=${encodeURIComponent(shareMessage)}`;
    setPostId(null);
  };

  return (
    <div
      onClick={() => setPostId(null)}
      className="fixed inset-0 z-[130] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] rounded-t-[26px] border border-white/[0.14] bg-[#121216] px-5 pb-7 pt-4 shadow-[0_24px_80px_rgba(0,0,0,0.95)] sm:rounded-[26px]"
      >
        {/* Drag Handle (mobile) */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-[17px] font-bold text-white">
              Send to
            </h2>
            <p className="truncate text-[12px] text-[#9A9AA4]">
              {title} · {creatorName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPostId(null)}
            aria-label="Close share sheet"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.08] text-[#B4B4BE] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* App Targets Row */}
        <div className="mt-5 grid grid-cols-5 gap-2 text-center">
          {/* WhatsApp */}
          <button
            type="button"
            onClick={shareToWhatsApp}
            className="flex flex-col items-center gap-1.5 active:scale-95"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_6px_18px_rgba(37,211,102,0.35)]">
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.07c-.24.68-1.4 1.3-1.95 1.38-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.48.13.66-.07.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.34.07.12.07.7-.17 1.38z" />
              </svg>
            </span>
            <span className="text-[11px] font-medium text-[#D4D4DC]">WhatsApp</span>
          </button>

          {/* Snapchat */}
          <button
            type="button"
            onClick={() => void shareToSnapchat()}
            className="flex flex-col items-center gap-1.5 active:scale-95"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#FFFC00] text-black shadow-[0_6px_18px_rgba(255,252,0,0.3)]">
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                <path d="M12 2.5c-2.75 0-4.96 1.98-4.96 4.98 0 .64.08 1.33.17 1.98-.32.14-.67.15-.96.05-.33-.11-.65.06-.74.38-.09.32.09.65.41.76.57.19.99.51 1.16.92-.43 1.13-1.45 2.08-2.8 2.49-.34.1-.55.44-.47.79.08.35.42.57.77.5.75-.15 1.37.13 1.72.55.16.2.15.49.14.78-.02.41.27.76.68.82.58.09 1.13.34 1.66.6.73.36 1.49.74 2.68.74s1.95-.38 2.68-.74c.53-.26 1.08-.51 1.66-.6.41-.06.7-.41.68-.82-.01-.29-.02-.58.14-.78.35-.42.97-.7 1.72-.55.35.07.69-.15.77-.5.08-.35-.13-.69-.47-.79-1.35-.41-2.37-1.36-2.8-2.49.17-.41.59-.73 1.16-.92.32-.11.5-.44.41-.76-.09-.32-.41-.49-.74-.38-.29.1-.64.09-.96-.05.09-.65.17-1.34.17-1.98C16.96 4.48 14.75 2.5 12 2.5z" />
              </svg>
            </span>
            <span className="text-[11px] font-medium text-[#D4D4DC]">Snapchat</span>
          </button>

          {/* Messages */}
          <button
            type="button"
            onClick={shareToMessages}
            className="flex flex-col items-center gap-1.5 active:scale-95"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#34C759] text-white shadow-[0_6px_18px_rgba(52,199,89,0.3)]">
              <MessageCircle className="h-6 w-6 fill-current" />
            </span>
            <span className="text-[11px] font-medium text-[#D4D4DC]">Messages</span>
          </button>

          {/* Copy Link */}
          <button
            type="button"
            onClick={() => void copyLink()}
            className="flex flex-col items-center gap-1.5 active:scale-95"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-white/[0.15] bg-[#1D1D24] text-white">
              {copied ? (
                <Check className="h-5.5 w-5.5 text-[#FF8A38]" />
              ) : (
                <Copy className="h-5 w-5" />
              )}
            </span>
            <span className="text-[11px] font-medium text-[#D4D4DC]">
              {copied ? 'Copied!' : 'Copy Link'}
            </span>
          </button>

          {/* More / Native Share */}
          <button
            type="button"
            onClick={() => void openNativeShare()}
            className="flex flex-col items-center gap-1.5 active:scale-95"
          >
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-to-br from-[#FF8424] to-[#F25C05] text-white shadow-[0_6px_18px_rgba(255,107,26,0.35)]">
              <Share2 className="h-5 w-5" />
            </span>
            <span className="text-[11px] font-medium text-[#D4D4DC]">More</span>
          </button>
        </div>

        {/* Share Link Preview + Report */}
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#191920] px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-[12px] text-[#9A9AA4]">
            {shareUrl}
          </p>
          <button
            type="button"
            onClick={() => {
              const id = post.id;
              setPostId(null);
              openReportContentModal(id);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-[#D4D4DC] hover:text-white"
          >
            <Flag className="h-3 w-3" />
            <span>Report</span>
          </button>
        </div>
      </div>
    </div>
  );
}
