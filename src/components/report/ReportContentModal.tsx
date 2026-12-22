import { useEffect, useState } from 'react';
import { CheckCircle2, Flag, Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';

const REPORT_REASONS = [
  'Copyright infringement',
  'Impersonation',
  'Harassment',
  'Inappropriate content',
  'Spam',
  'Other',
] as const;

const OPEN_EVENT = 'plazza:open-report-modal';

export function openReportContentModal(postId: string) {
  window.dispatchEvent(
    new CustomEvent<{ postId: string }>(OPEN_EVENT, { detail: { postId } }),
  );
}

export function ReportContentModal() {
  const { user } = usePlazzaData();
  const [postId, setPostId] = useState<string | null>(null);
  const [step, setStep] = useState<'options' | 'report' | 'done'>('options');
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<{ postId?: string }>;
      if (!custom.detail?.postId) return;
      setPostId(custom.detail.postId);
      setStep('options');
      setSelectedReason('');
      setError(null);
    };
    window.addEventListener(OPEN_EVENT, handler);
    return () => window.removeEventListener(OPEN_EVENT, handler);
  }, []);

  if (!postId) return null;

  const close = () => {
    setPostId(null);
    setSelectedReason('');
    setError(null);
    setStep('options');
  };

  const handleSubmit = async () => {
    if (!selectedReason || !postId) return;
    setSubmitting(true);
    setError(null);
    try {
      const { error: insertError } = await supabase
        .from('content_reports')
        .insert({
          post_id: postId,
          reporter_user_id: user?.id ?? null,
          reason: selectedReason,
        });
      if (insertError) throw insertError;
      setStep('done');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not submit report. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        className="w-full max-w-[390px] rounded-2xl border border-white/[0.14] bg-[#121216] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {step === 'options' && (
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-bold text-white">
                Options
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label="Close options"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#1A1A20] text-[#B4B4BE] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setStep('report')}
                className="flex w-full items-center gap-3 rounded-xl border border-white/[0.1] bg-[#18181E] px-4 py-3 text-left text-[14px] font-medium text-[#FF6B6B] transition-colors hover:border-red-400/40 hover:bg-red-500/10"
              >
                <Flag className="h-4 w-4 shrink-0" />
                <span>Report content</span>
              </button>
            </div>
          </div>
        )}

        {step === 'report' && (
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[18px] font-bold text-white">
                Content reporting
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label="Close report dialog"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#1A1A20] text-[#B4B4BE] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-[13px] text-[#B4B4BE]">
              Select a reason:
            </p>

            <div className="mt-3.5 space-y-2">
              {REPORT_REASONS.map((reason) => {
                const active = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReason(reason)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                      active
                        ? 'border-[#FF7A1A] bg-[#FF7A1A]/15 font-medium text-white'
                        : 'border-white/[0.1] bg-[#18181E] text-[#E5E5EA] hover:border-white/25'
                    }`}
                  >
                    <span>{reason}</span>
                    <span
                      className={`h-4 w-4 rounded-full border ${
                        active
                          ? 'border-[#FF7A1A] bg-[#FF7A1A]'
                          : 'border-white/30 bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {error}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={close}
                className="rounded-full border border-white/15 bg-[#1A1A20] px-4 py-2 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedReason || submitting}
                onClick={() => void handleSubmit()}
                className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.45)] transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Submit report</span>
              </button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="py-2 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#34D399]" />
            <h3 className="font-display mt-3 text-[18px] font-bold text-white">
              Report submitted
            </h3>
            <p className="mt-1.5 text-[13px] text-[#B4B4BE]">
              Thank you for helping keep PLAZZA MUSIC safe. Our team will review this content.
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-5 rounded-full bg-[#FF7A1A] px-6 py-2 text-[13px] font-semibold text-white"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
