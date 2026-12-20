import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { PlazzaLogo } from '../ui/PlazzaLogo';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    user,
    signOut,
    ensureArtistProfile,
    refreshCatalog,
  } = usePlazzaData();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) throw signUpError;

        if (data.session && data.user) {
          await ensureArtistProfile(data.user, displayName, handle);
          await refreshCatalog();
          setAuthModalOpen(false);
        } else {
          setMessage(
            'Account created! Check your email to confirm your account, then sign in.',
          );
        }
      } else {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });
        if (signInError) throw signInError;
        if (data.user) {
          await ensureArtistProfile(data.user);
          await refreshCatalog();
        }
        setAuthModalOpen(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="PLAZZA Music Account"
    >
      <div className="relative w-full max-w-[400px] rounded-[26px] border border-white/[0.12] bg-[#111115] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_45px_rgba(255,107,26,0.14)]">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A4A4AE] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex flex-col items-center text-center">
          <PlazzaLogo className="mb-3 h-14 w-14" />
          <h2 className="font-display text-[21px] font-bold text-white">
            {user
              ? 'Your PLAZZA Account'
              : mode === 'signin'
                ? 'Welcome back'
                : 'Join PLAZZA Music'}
          </h2>
          <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
            {user
              ? `Signed in as ${user.email}`
              : 'Sign in or create an account to upload videos, like, follow artists and save playlists.'}
          </p>
        </div>

        {user ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                setAuthModalOpen(false);
              }}
              className="w-full rounded-full border border-white/15 bg-[#1A1A20] py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:border-[#FF7A1A]/60"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Artist name"
                  className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
                />
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@handle"
                  className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
                />
              </div>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min. 6 characters)"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
            />

            {error && (
              <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-3 py-2 text-[12px] text-[#FFC091]">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-2.5 text-[13.5px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.4)] transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>

            <div className="flex flex-col items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                  setError(null);
                  setMessage(null);
                }}
                className="text-[12.5px] text-[#FF9B4A] hover:text-[#FFB076]"
              >
                {mode === 'signin'
                  ? "Don't have an account? Sign up"
                  : 'Already have an account? Sign in'}
              </button>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-[11.5px] text-[#8E8E98] hover:text-[#D4D4DC]"
              >
                Continue browsing as guest
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
