import { useCallback, useEffect, useState } from 'react';
import { Loader2, Send, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import { VerifiedBadge } from '../ui/VerifiedBadge';

interface CommentRow {
  id: string;
  post_id: string;
  user_id: string;
  artist_id: string;
  body: string;
  created_at: string;
}

interface CommentsModalProps {
  onOpenArtistProfile: (artistId: string) => void;
}

function formatRelativeTime(iso: string) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  return `${Math.floor(diffSec / 86400)}d`;
}

export function CommentsModal({ onOpenArtistProfile }: CommentsModalProps) {
  const {
    commentsPostId,
    closeComments,
    user,
    artists,
    posts,
    setAuthModalOpen,
    ensureArtistProfile,
    refreshCatalog,
  } = usePlazzaData();

  const [comments, setComments] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const artistMap = new Map(artists.map((a) => [a.id, a]));
  const activePost = commentsPostId ? posts.find((p) => p.id === commentsPostId) : null;

  const loadComments = useCallback(async (postId: string) => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('comments')
      .select('id, post_id, user_id, artist_id, body, created_at')
      .eq('post_id', postId)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError('Could not load comments.');
    } else {
      setComments((data as CommentRow[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!commentsPostId) return;
    setDraft('');
    void loadComments(commentsPostId);
  }, [commentsPostId, loadComments]);

  if (!commentsPostId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const clean = draft.trim();
    if (!clean) return;

    setPosting(true);
    setError(null);

    try {
      await ensureArtistProfile(user);
      const { error: insertError } = await supabase.from('comments').insert({
        post_id: commentsPostId,
        user_id: user.id,
        artist_id: user.id,
        body: clean,
      });
      if (insertError) throw insertError;
      setDraft('');
      await Promise.all([loadComments(commentsPostId), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post comment.');
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!user) return;
    const { error: delError } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);
    if (!delError) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      await refreshCatalog();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Comments"
      onClick={closeComments}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[72dvh] w-full flex-col rounded-t-[26px] border-t border-white/[0.12] bg-[#0F0F13] shadow-[0_-16px_60px_rgba(0,0,0,0.85)] md:h-full md:w-[400px] md:rounded-none md:border-l md:border-t-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-bold text-white">
              Comments ({comments.length})
            </h2>
            {activePost && (
              <p className="truncate text-[12px] text-[#A4A4AE]">
                {activePost.title}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeComments}
            aria-label="Close comments"
            className="rounded-full p-1.5 text-[#A4A4AE] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Comments List */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="flex h-32 items-center justify-center text-[#A4A4AE]">
              <Loader2 className="h-5 w-5 animate-spin text-[#FF7A1A]" />
            </div>
          ) : comments.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-[14px] font-semibold text-white">
                No comments yet
              </p>
              <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
                Start the conversation on this track.
              </p>
            </div>
          ) : (
            comments.map((comment) => {
              const author = artistMap.get(comment.artist_id);
              const isMine = Boolean(user && user.id === comment.user_id);
              return (
                <div key={comment.id} className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      closeComments();
                      onOpenArtistProfile(comment.artist_id);
                    }}
                    className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/15"
                  >
                    <img
                      src={author?.avatar_url || '/images/kairo-discover.jpg'}
                      alt={author?.full_name || 'User'}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          closeComments();
                          onOpenArtistProfile(comment.artist_id);
                        }}
                        className="truncate text-[13px] font-semibold text-white hover:text-[#FF9B4A]"
                      >
                        {author?.full_name || 'PLAZZA Member'}
                      </button>
                      {author?.verified && <VerifiedBadge className="h-3.5 w-3.5" />}
                      <span className="text-[11px] text-[#7A7A86]">
                        {formatRelativeTime(comment.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-[13px] leading-snug text-[#E5E5EA]">
                      {comment.body}
                    </p>
                  </div>
                  {isMine && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(comment.id)}
                      aria-label="Delete comment"
                      className="rounded-lg p-1 text-[#7A7A86] hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {error && (
          <p className="mx-5 mb-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
            {error}
          </p>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="safe-pb flex items-center gap-2 border-t border-white/[0.08] bg-[#0B0B0E] px-4 py-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={500}
            placeholder={user ? 'Add a comment...' : 'Sign in to comment...'}
            className="h-[42px] flex-1 rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
          />
          <button
            type="submit"
            disabled={posting}
            aria-label="Post comment"
            className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)] transition-transform active:scale-95 disabled:opacity-50"
          >
            {posting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
