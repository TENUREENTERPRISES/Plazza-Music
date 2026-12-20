import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { PlazzaLogo } from '../ui/PlazzaLogo';

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, user, signOut } = usePlazzaData();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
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
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) throw signUpError;
        setMessage('Account created! Check your email to confirm (or sign in now).');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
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
      <div className="relative w-full max-w-[390px] rounded-[24px] border border-white/[0.12] bg-[#111115] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(255,107,26,0.12)]">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A4A4AE] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex flex-col items-center text-center">
          <PlazzaLogo className="mb-3 h-12 w-12" />
          <h2 className="font-display text-[20px] font-bold text-white">
            {user
              ? 'Connected Account'
              : mode === 'signin'
                ? 'Sign in to PLAZZA Music'
                : 'Create your account'}
          </h2>
          <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
            {user
              ? `Synced live with Supabase as ${user.email}`
              : 'Save likes, follows, playlists and reminders to your account.'}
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
          <form onSubmit={handleSubmit} className="space-y-3.5">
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

            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                setError(null);
                setMessage(null);
              }}
              className="w-full pt-1 text-center text-[12.5px] text-[#A4A4AE] hover:text-white"
            >
              {mode === 'signin'
                ? "Don't have an account? Sign up"
                : 'Already have an account? Sign in'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
