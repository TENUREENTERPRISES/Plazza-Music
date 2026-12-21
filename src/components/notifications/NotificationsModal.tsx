import {
  Bell,
  CheckCheck,
  Heart,
  MessageCircleMore,
  Radio,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { usePlazzaData, type DbNotification } from '../../context/PlazzaDataContext';

interface NotificationsModalProps {
  onOpenPost: (postId: string) => void;
  onOpenArtistProfile: (artistId: string) => void;
}

function formatTimeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function NotificationIcon({ type }: { type: DbNotification['type'] }) {
  if (type === 'like') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF7A1A]/18 text-[#FF8A38]">
        <Heart className="h-3.5 w-3.5 fill-current" />
      </span>
    );
  }
  if (type === 'comment') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500/18 text-sky-400">
        <MessageCircleMore className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (type === 'follow') {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/18 text-emerald-400">
        <UserPlus className="h-3.5 w-3.5" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E5252A]/18 text-[#FF6B6B]">
      <Radio className="h-3.5 w-3.5" />
    </span>
  );
}

export function NotificationsModal({
  onOpenPost,
  onOpenArtistProfile,
}: NotificationsModalProps) {
  const {
    user,
    artists,
    notifications,
    unreadNotificationsCount,
    notificationsModalOpen,
    closeNotifications,
    markAllNotificationsRead,
    deleteNotification,
    setAuthModalOpen,
  } = usePlazzaData();

  if (!notificationsModalOpen) return null;

  const artistMap = new Map(artists.map((a) => [a.id, a]));

  const handleClickNotification = (n: DbNotification) => {
    closeNotifications();
    if (n.type === 'follow' && n.actor_user_id) {
      onOpenArtistProfile(n.actor_user_id);
    } else if ((n.type === 'like' || n.type === 'comment') && n.entity_id) {
      onOpenPost(n.entity_id);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-16 backdrop-blur-sm sm:justify-end sm:pr-6 sm:pt-[70px]"
      onClick={closeNotifications}
    >
      <div
        className="relative flex max-h-[75dvh] w-full max-w-[400px] flex-col overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#111115]/98 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#FF8A38]" strokeWidth={2} />
            <h2 className="font-display text-[17px] font-bold text-white">
              Notifications
            </h2>
            {unreadNotificationsCount > 0 && (
              <span className="rounded-full bg-[#FF7A1A] px-2 py-[1px] text-[10.5px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {unreadNotificationsCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#1A1A20] px-2.5 py-1 text-[11px] font-medium text-[#E5E5EA] hover:border-[#FF7A1A]/50 hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5 text-[#FF8A38]" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={closeNotifications}
              aria-label="Close notifications"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#1A1A20] text-[#D4D4DC] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 overflow-y-auto p-3">
          {!user ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#FF7A1A]/35 bg-[#FF7A1A]/12 text-[#FF9B4A]">
                <Bell className="h-5 w-5" />
              </span>
              <p className="text-[14.5px] font-semibold text-white">
                Sign in for notifications
              </p>
              <p className="mt-1 max-w-[240px] text-[12px] text-[#A4A4AE]">
                See likes, comments, and new followers on your account.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeNotifications();
                  setAuthModalOpen(true);
                }}
                className="mt-4 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-5 py-2 text-[12.5px] font-semibold text-white"
              >
                Sign In
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#18181D] text-[#8E8E98]">
                <Bell className="h-5 w-5" />
              </span>
              <p className="text-[14px] font-semibold text-white">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-[12px] text-[#A4A4AE]">
                Likes, comments, and follows will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {notifications.map((n) => {
                const actor = n.actor_user_id ? artistMap.get(n.actor_user_id) : null;
                return (
                  <div
                    key={n.id}
                    className={`group flex items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${
                      n.is_read
                        ? 'border-white/[0.05] bg-[#16161B]/60 hover:bg-[#1B1B22]'
                        : 'border-[#FF7A1A]/35 bg-[#FF7A1A]/10 hover:bg-[#FF7A1A]/14'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleClickNotification(n)}
                      className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                    >
                      {actor?.avatar_url ? (
                        <img
                          src={actor.avatar_url}
                          alt={actor.full_name}
                          className="h-9 w-9 shrink-0 rounded-full object-cover object-top"
                        />
                      ) : (
                        <NotificationIcon type={n.type} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] leading-snug text-[#F0F0F4]">
                          <span className="font-semibold text-white">
                            {actor?.full_name || 'Someone'}
                          </span>{' '}
                          {n.message}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8E8E98]">
                          {formatTimeAgo(n.created_at)}
                        </p>
                      </div>
                      {!n.is_read && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FF7A1A]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteNotification(n.id)}
                      aria-label="Delete notification"
                      className="mt-0.5 shrink-0 rounded-lg p-1 text-[#767680] hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
