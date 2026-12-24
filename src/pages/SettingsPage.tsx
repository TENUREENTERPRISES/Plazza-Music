import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Film,
  LogIn,
  LogOut,
  Music,
  Shield,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import type { TabId } from '../types/plazza';
import { supabase } from '../lib/supabase';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface SettingsPageProps {
  onNavigate: (tab: TabId) => void;
  variant?: 'mobile' | 'desktop';
}

interface LocalPrefs {
  autoplayVideos: boolean;
  loopVideos: boolean;
  backgroundAudio: boolean;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollows: boolean;
}

const STORAGE_KEY = 'plazza_user_settings_v1';

const DEFAULT_PREFS: LocalPrefs = {
  autoplayVideos: true,
  loopVideos: true,
  backgroundAudio: true,
  notifyLikes: true,
  notifyComments: true,
  notifyFollows: true,
};

function loadPrefs(): LocalPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<LocalPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
    >
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-[#F5F5F7]">{label}</p>
        <p className="mt-0.5 text-[12px] text-[#9A9AA4]">{description}</p>
      </div>
      <span
        className={`relative h-[24px] w-[42px] shrink-0 rounded-full border transition-colors ${
          checked
            ? 'border-[#FF7A1A]/80 bg-[#FF7A1A]'
            : 'border-white/[0.14] bg-[#232329]'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[20px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsPage({
  onNavigate,
  variant = 'mobile',
}: SettingsPageProps) {
  const {
    user,
    currentArtist,
    connected,
    unreadNotificationsCount,
    openNotifications,
    setAuthModalOpen,
    setEditProfileModalOpen,
    signOut,
  } = usePlazzaData();

  const [prefs, setPrefs] = useState<LocalPrefs>(() =>
    typeof window !== 'undefined' ? loadPrefs() : DEFAULT_PREFS,
  );
  const [signingOut, setSigningOut] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  const updatePref = (key: keyof LocalPrefs, value: boolean) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const { error: rpcError } = await supabase.rpc('delete_my_account');
      if (rpcError) throw rpcError;
      setDeleteConfirmOpen(false);
      await signOut();
      onNavigate('discover');
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Could not delete account. Please try again.',
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const isDesktop = variant === 'desktop';

  return (
    <div
      className={`relative flex h-full w-full flex-col ${
        isDesktop ? 'px-8 pb-10 pt-20' : 'bg-[#09090B] pt-[16dvh]'
      }`}
    >
      {!isDesktop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[24dvh]"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(255, 118, 26, 0.16) 0%, rgba(9, 9, 11, 0) 80%)',
          }}
        />
      )}
      {/* Header */}
      {isDesktop ? (
        <div className="mx-auto mb-6 w-full max-w-[760px]">
          <h1 className="font-display text-[32px] font-bold tracking-[-0.02em] text-white">
            Settings
          </h1>
          <p className="mt-1 text-[14px] text-[#9A9AA4]">
            Manage your PLAZZA MUSIC account, playback, and notification preferences.
          </p>
        </div>
      ) : (
        <header className="relative z-10 flex shrink-0 items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Back to Profile"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.1] bg-[#141418] text-white transition-colors hover:border-[#FF7A1A]/50 active:scale-95"
          >
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
          <h1 className="font-display text-[20px] font-bold text-[#F8F8FA]">
            Settings
          </h1>
        </header>
      )}

      {/* Scrollable Body */}
      <div
        className={`no-scrollbar flex-1 overflow-y-auto ${
          isDesktop ? 'mx-auto w-full max-w-[760px]' : 'px-4 pb-6 pt-4'
        }`}
      >
        <div className="space-y-5">
          {/* Account Section */}
          <section>
            <h2 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E98]">
              <User className="h-3.5 w-3.5" />
              Account
            </h2>
            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121216]/95">
              {user ? (
                <>
                  <div className="flex items-center gap-3.5 px-4 py-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FF7A1A]/65 bg-[#1B1B22]">
                      {currentArtist?.avatar_url ? (
                        <img
                          src={currentArtist.avatar_url}
                          alt={currentArtist.full_name}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <User className="h-5 w-5 text-[#A4A4AE]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-white">
                        {currentArtist?.display_name ||
                          currentArtist?.full_name ||
                          user.email?.split('@')[0]}
                      </p>
                      <p className="truncate text-[12.5px] text-[#9A9AA4]">
                        {currentArtist?.handle || user.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditProfileModalOpen(true)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[#F5F5F7]">
                        Edit Profile
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#9A9AA4]">
                        Update display name, handle, bio, genre, and photo
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#7D7D87]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signingOut}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[#FF6B6B] transition-colors hover:bg-white/[0.03] disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2.5 text-[14px] font-medium">
                      <LogOut className="h-4 w-4" />
                      {signingOut ? 'Signing out...' : 'Sign Out'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setDeleteConfirmOpen(true);
                    }}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <span className="flex items-center gap-2.5 text-[14px] font-medium">
                      <Trash2 className="h-4 w-4" />
                      Delete Account
                    </span>
                    <ChevronRight className="h-4 w-4 text-red-400/70" />
                  </button>
                </>
              ) : (
                <div className="flex items-center justify-between gap-4 px-4 py-4">
                  <div>
                    <p className="text-[14px] font-semibold text-white">
                      Not signed in
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#9A9AA4]">
                      Sign in to upload videos, create playlists, and sync your profile.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF7A1A] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_0_16px_rgba(255,122,26,0.35)] transition-opacity hover:opacity-95 active:scale-95"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Playback Section */}
          <section>
            <h2 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E98]">
              <Volume2 className="h-3.5 w-3.5" />
              Playback
            </h2>
            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121216]/95">
              <ToggleRow
                label="Autoplay feed videos"
                description="Start videos automatically as you scroll Discover."
                checked={prefs.autoplayVideos}
                onChange={(v) => updatePref('autoplayVideos', v)}
              />
              <ToggleRow
                label="Loop videos"
                description="Replay videos continuously when they finish."
                checked={prefs.loopVideos}
                onChange={(v) => updatePref('loopVideos', v)}
              />
              <ToggleRow
                label="Background playlist audio"
                description="Keep playlists playing when your screen is locked."
                checked={prefs.backgroundAudio}
                onChange={(v) => updatePref('backgroundAudio', v)}
              />
            </div>
          </section>

          {/* Notifications Section */}
          <section>
            <h2 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E98]">
              <Bell className="h-3.5 w-3.5" />
              Notifications
            </h2>
            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121216]/95">
              <button
                type="button"
                onClick={openNotifications}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
              >
                <div>
                  <p className="text-[14px] font-medium text-[#F5F5F7]">
                    View Notifications
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#9A9AA4]">
                    {unreadNotificationsCount > 0
                      ? `${unreadNotificationsCount} unread notification${unreadNotificationsCount === 1 ? '' : 's'}`
                      : 'All caught up'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-[#7D7D87]" />
              </button>
              <ToggleRow
                label="Likes"
                description="Notify when someone likes your video."
                checked={prefs.notifyLikes}
                onChange={(v) => updatePref('notifyLikes', v)}
              />
              <ToggleRow
                label="Comments"
                description="Notify when someone comments on your post."
                checked={prefs.notifyComments}
                onChange={(v) => updatePref('notifyComments', v)}
              />
              <ToggleRow
                label="New followers"
                description="Notify when an account follows you."
                checked={prefs.notifyFollows}
                onChange={(v) => updatePref('notifyFollows', v)}
              />
            </div>
          </section>

          {/* Content & Privacy Section */}
          <section>
            <h2 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E98]">
              <Shield className="h-3.5 w-3.5" />
              Content &amp; Privacy
            </h2>
            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121216]/95">
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
              >
                <span className="flex items-center gap-3">
                  <Film className="h-[18px] w-[18px] text-[#FF8A38]" />
                  <span>
                    <span className="block text-[14px] font-medium text-[#F5F5F7]">
                      Manage Uploads &amp; Drafts
                    </span>
                    <span className="mt-0.5 block text-[12px] text-[#9A9AA4]">
                      Open Studio to publish, edit, or delete your videos
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#7D7D87]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
              >
                <span className="flex items-center gap-3">
                  <Music className="h-[18px] w-[18px] text-[#FF8A38]" />
                  <span>
                    <span className="block text-[14px] font-medium text-[#F5F5F7]">
                      Your Profile &amp; Playlists
                    </span>
                    <span className="mt-0.5 block text-[12px] text-[#9A9AA4]">
                      View your published videos, likes, and playlists
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#7D7D87]" />
              </button>
            </div>
          </section>

          {/* About Section */}
          <section>
            <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E98]">
              About
            </h2>
            <div className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121216]/95 text-[13.5px]">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#9A9AA4]">App</span>
                <span className="font-medium text-white">PLAZZA MUSIC</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#9A9AA4]">Version</span>
                <span className="font-medium text-white">1.0</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#9A9AA4]">Bundle ID</span>
                <span className="font-mono text-[12.5px] text-[#D4D4DC]">
                  com.plazzamusic.app
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[#9A9AA4]">Backend Status</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      connected ? 'bg-[#34D399]' : 'bg-[#FF7A1A]'
                    }`}
                  />
                  {connected ? 'Connected' : 'Connecting...'}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-[390px] rounded-2xl border border-white/[0.14] bg-[#121216] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <h3 className="font-display text-[18px] font-bold text-white">
              Delete Account
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#B4B4BE]">
              Are you sure you want to permanently delete your PLAZZA MUSIC account? Your profile, uploaded videos, comments, and playlists will be removed and cannot be recovered.
            </p>

            {deleteError && (
              <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteConfirmOpen(false)}
                className="rounded-full border border-white/15 bg-[#1A1A20] px-4 py-2 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => void handleDeleteAccount()}
                className="rounded-full bg-red-600 px-5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-60"
              >
                {deletingAccount ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
