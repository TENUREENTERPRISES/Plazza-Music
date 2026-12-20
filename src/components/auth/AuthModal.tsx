import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Music2,
  Radio,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { PlazzaLogo } from '../ui/PlazzaLogo';

type AuthMode = 'signin' | 'signup' | 'verify' | 'reset';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    user,
    signOut,
    ensureArtistProfile,
    refreshCatalog,
    openUploadVideo,
    connected,
  } = usePlazzaData();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const passwordScore = useMemo(() => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10 || (/[A-Z]/.test(password) && /[0-9]/.test(password))) {
      score += 1;
    }
    if (/[^a-zA-Z0-9]/.test(password) && password.length >= 8) score += 1;
    return score;
  }, [password]);

  if (!authModalOpen) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setMessage(null);
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      setOtpDigits((prev) => prev.map((d, i) => (i === index ? '' : d)));
      return;
    }
    // Handle paste of full 6-digit code
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      setOtpDigits((prev) => prev.map((_, i) => chars[i] ?? ''));
      const focusIdx = Math.min(chars.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    setOtpDigits((prev) => prev.map((d, i) => (i === index ? cleaned : d)));
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleResendCode = async () => {
    if (!email || resendCooldown > 0) return;
    setResending(true);
    setError(null);
    setMessage(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email,
      });
      if (resendError) throw resendError;
      setResendCooldown(30);
      setMessage('A new 6-digit verification code has been sent to your email.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'verify') {
        const token = otpDigits.join('');
        if (token.length !== 6) {
          throw new Error('Please enter the 6-digit code sent to your email.');
        }

        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          email,
          token,
          type: 'signup',
        });

        if (verifyError) {
          // Fallback for email OTP type
          const fallback = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'email',
          });
          if (fallback.error) throw fallback.error;
          if (fallback.data.user) {
            await ensureArtistProfile(fallback.data.user, displayName, handle);
            await refreshCatalog();
          }
          setAuthModalOpen(false);
          return;
        }

        if (data.user) {
          await ensureArtistProfile(data.user, displayName, handle);
          await refreshCatalog();
        }
        setAuthModalOpen(false);
      } else if (mode === 'reset') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          email,
          { redirectTo: window.location.origin },
        );
        if (resetError) throw resetError;
        setMessage('Password reset link sent. Check your inbox.');
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName.trim(),
              handle: handle.trim(),
            },
          },
        });
        if (signUpError) throw signUpError;

        if (data.session && data.user) {
          await ensureArtistProfile(data.user, displayName, handle);
          await refreshCatalog();
          setAuthModalOpen(false);
        } else {
          setOtpDigits(['', '', '', '', '', '']);
          setResendCooldown(30);
          setMode('verify');
          setMessage(`We sent a 6-digit verification code to ${email}.`);
          window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="PLAZZA Music Account"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid w-full max-w-[820px] grid-cols-1 overflow-hidden rounded-[28px] border border-white/[0.12] bg-[#0D0D11] shadow-[0_32px_100px_rgba(0,0,0,0.9),0_0_65px_rgba(255,107,26,0.16)] md:grid-cols-[1.02fr_1fr]"
      >
        {/* Ambient fiery top accent line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,107,26,0) 0%, rgba(255,130,46,0.95) 50%, rgba(255,107,26,0) 100%)',
          }}
        />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 z-30 flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-black/45 text-[#B4B4BE] backdrop-blur-sm transition-all hover:border-white/25 hover:text-white active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Editorial Stage Panel (Desktop) */}
        <div className="relative hidden min-h-[520px] flex-col justify-between overflow-hidden bg-[#09090B] p-8 md:flex">
          <img
            src="/images/kairo-desktop-live.jpg"
            alt="PLAZZA live concert stage"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(9,9,11,0.55) 0%, rgba(9,9,11,0.32) 38%, rgba(9,9,11,0.88) 78%, rgba(9,9,11,0.98) 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 30% 25%, rgba(255,107,26,0.22) 0%, rgba(9,9,11,0) 60%)',
            }}
          />

          {/* Top Brand Lockup */}
          <div className="relative z-10 flex items-center gap-3">
            <PlazzaLogo className="h-10 w-10" />
            <div className="flex flex-col border-l border-white/25 pl-3 leading-none">
              <span className="font-display text-[16px] font-bold tracking-[0.22em] text-white">
                PLAZZA
              </span>
              <span className="font-display mt-[4px] text-[10px] font-semibold tracking-[0.42em] text-[#FF8A38]">
                MUSIC
              </span>
            </div>
          </div>

          {/* Bottom Value Props */}
          <div className="relative z-10 space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF7A1A]/50 bg-[#FF7A1A]/15 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#FFC091] backdrop-blur-sm">
                <Sparkles className="h-3 w-3" />
                Live Creator Platform
              </span>
              <h2 className="font-display mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.025em] text-white">
                Where rising sound takes the stage.
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-[#D4D4DC]/90">
                Join artists and fans discovering new music, live sessions, and curated community playlists.
              </p>
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-4 text-[12.5px] text-[#F0F0F4]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FF7A1A]/35 bg-[#FF7A1A]/15 text-[#FF9B4A]">
                  <Upload className="h-3.5 w-3.5" />
                </span>
                <span>Upload HD videos, teasers & studio sessions</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FF7A1A]/35 bg-[#FF7A1A]/15 text-[#FF9B4A]">
                  <Music2 className="h-3.5 w-3.5" />
                </span>
                <span>Like, follow artists & save playlists to your library</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FF7A1A]/35 bg-[#FF7A1A]/15 text-[#FF9B4A]">
                  <Radio className="h-3.5 w-3.5" />
                </span>
                <span>Get instant reminders for upcoming live shows</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="relative flex flex-col justify-center p-6 sm:p-8">
          <div className="mb-4 flex flex-col items-center text-center md:hidden">
            <PlazzaLogo className="mb-2 h-12 w-12" />
          </div>

          {user ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FF7A1A]/80 bg-[#FF7A1A]/15 shadow-[0_0_24px_rgba(255,107,26,0.3)]">
                <User className="h-7 w-7 text-[#FF9B4A]" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  {connected ? 'Synced live with Supabase' : 'Signed in'}
                </span>
                <h2 className="font-display mt-3 text-[22px] font-bold text-white">
                  You&apos;re signed in
                </h2>
                <p className="mt-1 text-[13px] text-[#A4A4AE]">{user.email}</p>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalOpen(false);
                    openUploadVideo();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-3 text-[13.5px] font-semibold text-white shadow-[0_0_22px_rgba(255,107,26,0.45)] transition-transform active:scale-[0.98]"
                >
                  <Upload className="h-4 w-4" />
                  Upload a Video
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    setAuthModalOpen(false);
                  }}
                  className="w-full rounded-full border border-white/[0.12] bg-[#16161B] py-2.5 text-[13.5px] font-semibold text-[#E5E5EA] transition-colors hover:border-[#FF7A1A]/50 hover:text-white"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Heading */}
              <div className="pr-8">
                {mode === 'verify' && (
                  <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#FF7A1A]/45 bg-[#FF7A1A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFC091]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Email Verification
                  </span>
                )}
                <h2 className="font-display text-[24px] font-bold tracking-[-0.02em] text-white">
                  {mode === 'signin'
                    ? 'Welcome back'
                    : mode === 'signup'
                      ? 'Create your account'
                      : mode === 'verify'
                        ? 'Enter your code'
                        : 'Reset password'}
                </h2>
                <p className="mt-1 text-[13px] text-[#A4A4AE]">
                  {mode === 'signin'
                    ? 'Sign in to sync your likes, playlists and uploads.'
                    : mode === 'signup'
                      ? 'We will email you a 6-digit code to verify your account.'
                      : mode === 'verify'
                        ? `Enter the 6-digit code sent to ${email}`
                        : 'Enter your email and we will send you a reset link.'}
                </p>
              </div>

              {/* Segmented Sign In / Sign Up Switcher */}
              {(mode === 'signin' || mode === 'signup') && (
                <div className="grid grid-cols-2 gap-1 rounded-full border border-white/[0.08] bg-[#141419] p-1">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`rounded-full py-2 text-[13px] font-semibold transition-all ${
                      mode === 'signin'
                        ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                        : 'text-[#A4A4AE] hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`rounded-full py-2 text-[13px] font-semibold transition-all ${
                      mode === 'signup'
                        ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                        : 'text-[#A4A4AE] hover:text-white'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'verify' ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-6 gap-2">
                      {otpDigits.map((digit, i) => (
                        <input
                          key={i}
                          ref={(el) => {
                            otpRefs.current[i] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={digit}
                          onChange={(e) => handleOtpChange(i, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(i, e)}
                          aria-label={`Digit ${i + 1}`}
                          className="h-[52px] w-full rounded-xl border border-white/[0.14] bg-[#16161B] text-center font-display text-[20px] font-bold text-white outline-none transition-all focus:border-[#FF7A1A] focus:shadow-[0_0_0_3px_rgba(255,107,26,0.18)]"
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[12px]">
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={resendCooldown > 0 || resending}
                        className="font-medium text-[#FF9B4A] transition-colors hover:text-[#FFC091] disabled:cursor-not-allowed disabled:text-[#767680]"
                      >
                        {resending
                          ? 'Sending...'
                          : resendCooldown > 0
                            ? `Resend code in ${resendCooldown}s`
                            : 'Resend code'}
                      </button>
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="text-[#A4A4AE] hover:text-white"
                      >
                        Change email
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {mode === 'signup' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="group flex h-[44px] items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#16161B] px-3.5 transition-all focus-within:border-[#FF7A1A]/75 focus-within:shadow-[0_0_0_3px_rgba(255,107,26,0.14)]">
                          <User className="h-4 w-4 shrink-0 text-[#8E8E98] group-focus-within:text-[#FF9B4A]" />
                          <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Artist name"
                            className="w-full bg-transparent text-[13.5px] text-white placeholder-[#7A7A86] outline-none"
                          />
                        </label>
                        <label className="group flex h-[44px] items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#16161B] px-3.5 transition-all focus-within:border-[#FF7A1A]/75 focus-within:shadow-[0_0_0_3px_rgba(255,107,26,0.14)]">
                          <AtSign className="h-4 w-4 shrink-0 text-[#8E8E98] group-focus-within:text-[#FF9B4A]" />
                          <input
                            type="text"
                            required
                            value={handle}
                            onChange={(e) => setHandle(e.target.value)}
                            placeholder="handle"
                            className="w-full bg-transparent text-[13.5px] text-white placeholder-[#7A7A86] outline-none"
                          />
                        </label>
                      </div>
                    )}

                    <label className="group flex h-[44px] items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#16161B] px-3.5 transition-all focus-within:border-[#FF7A1A]/75 focus-within:shadow-[0_0_0_3px_rgba(255,107,26,0.14)]">
                      <Mail className="h-4 w-4 shrink-0 text-[#8E8E98] group-focus-within:text-[#FF9B4A]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email address"
                        autoComplete="email"
                        className="w-full bg-transparent text-[13.5px] text-white placeholder-[#7A7A86] outline-none"
                      />
                    </label>

                    {mode !== 'reset' && (
                      <div className="space-y-2">
                        <label className="group flex h-[44px] items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#16161B] px-3.5 transition-all focus-within:border-[#FF7A1A]/75 focus-within:shadow-[0_0_0_3px_rgba(255,107,26,0.14)]">
                          <Lock className="h-4 w-4 shrink-0 text-[#8E8E98] group-focus-within:text-[#FF9B4A]" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password (min. 6 characters)"
                            autoComplete={
                              mode === 'signin' ? 'current-password' : 'new-password'
                            }
                            className="w-full bg-transparent text-[13.5px] text-white placeholder-[#7A7A86] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="text-[#8E8E98] transition-colors hover:text-white"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </label>

                        {mode === 'signup' && password.length > 0 && (
                          <div className="flex items-center gap-1.5 px-1">
                            {[1, 2, 3].map((level) => (
                              <span
                                key={level}
                                className={`h-1 flex-1 rounded-full transition-colors ${
                                  passwordScore >= level
                                    ? passwordScore === 1
                                      ? 'bg-red-400'
                                      : passwordScore === 2
                                        ? 'bg-[#FF9B4A]'
                                        : 'bg-emerald-400'
                                    : 'bg-white/10'
                                }`}
                              />
                            ))}
                            <span className="ml-1 text-[10.5px] text-[#A4A4AE]">
                              {passwordScore <= 1
                                ? 'Weak'
                                : passwordScore === 2
                                  ? 'Good'
                                  : 'Strong'}
                            </span>
                          </div>
                        )}

                        {mode === 'signin' && (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => switchMode('reset')}
                              className="text-[11.5px] font-medium text-[#FF9B4A] transition-colors hover:text-[#FFC091]"
                            >
                              Forgot password?
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {error && (
                  <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-[12px] text-red-300">
                    {error}
                  </p>
                )}
                {message && (
                  <p className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-3.5 py-2.5 text-[12px] text-[#FFC091]">
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 flex h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-[14px] font-semibold text-white shadow-[0_0_24px_rgba(255,107,26,0.45)] transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {submitting
                      ? 'Please wait...'
                      : mode === 'signin'
                        ? 'Sign In'
                        : mode === 'signup'
                          ? 'Send Verification Code'
                          : mode === 'verify'
                            ? 'Verify & Continue'
                            : 'Send Reset Link'}
                  </span>
                </button>
              </form>

              {/* Footer Links */}
              <div className="flex flex-col items-center gap-2 pt-1 text-center">
                {mode === 'reset' && (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-[12.5px] font-medium text-[#FF9B4A] hover:text-[#FFC091]"
                  >
                    Back to Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="text-[12px] text-[#8E8E98] transition-colors hover:text-[#E5E5EA]"
                >
                  Continue browsing as guest
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
