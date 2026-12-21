import { useState } from 'react';
import { Check, ListMusic, Plus, X } from 'lucide-react';
import { usePlazzaData } from '../../context/PlazzaDataContext';

export function AddToPlaylistModal() {
  const {
    user,
    playlistModalPostId,
    closeAddToPlaylist,
    playlists,
    playlistItems,
    posts,
    createPlaylist,
    addPostToPlaylist,
    removePostFromPlaylist,
  } = usePlazzaData();

  const [newTitle, setNewTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!playlistModalPostId) return null;

  const targetPost = posts.find((p) => p.id === playlistModalPostId);
  const myPlaylists = user
    ? playlists.filter((p) => p.owner_user_id === user.id)
    : [];

  const isPostInPlaylist = (playlistId: string) =>
    playlistItems.some(
      (pi) => pi.playlist_id === playlistId && pi.post_id === playlistModalPostId,
    );

  const handleToggle = async (playlistId: string) => {
    setError(null);
    try {
      if (isPostInPlaylist(playlistId)) {
        await removePostFromPlaylist(playlistId, playlistModalPostId);
      } else {
        await addPostToPlaylist(playlistId, playlistModalPostId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update playlist.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    setCreating(true);
    setError(null);
    try {
      const created = await createPlaylist(
        clean,
        '',
        targetPost?.media_url && /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(targetPost.media_url)
          ? targetPost.media_url
          : undefined,
      );
      await addPostToPlaylist(created.id, playlistModalPostId);
      setNewTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create playlist.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      onClick={closeAddToPlaylist}
    >
      <div
        className="relative w-full max-w-[400px] rounded-[24px] border border-white/[0.12] bg-[#111115] p-5 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAddToPlaylist}
          aria-label="Close playlist picker"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1A1A20] text-[#D4D4DC] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-[19px] font-bold text-white">
          Add to Playlist
        </h2>
        <p className="mt-0.5 truncate pr-8 text-[12.5px] text-[#A4A4AE]">
          {targetPost?.title || 'Save this video for background autoplay'}
        </p>

        <div className="no-scrollbar mt-4 max-h-[240px] space-y-2 overflow-y-auto">
          {myPlaylists.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/12 py-6 text-center text-[12.5px] text-[#A4A4AE]">
              No playlists yet. Create one below.
            </div>
          ) : (
            myPlaylists.map((pl) => {
              const added = isPostInPlaylist(pl.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => void handleToggle(pl.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    added
                      ? 'border-[#FF7A1A]/60 bg-[#FF7A1A]/12'
                      : 'border-white/[0.08] bg-[#18181D] hover:border-white/20'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#222229] text-[#FF9B4A]">
                      <ListMusic className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-white">
                        {pl.title}
                      </p>
                      <p className="text-[11.5px] text-[#A4A4AE]">
                        {pl.track_count} tracks
                      </p>
                    </div>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      added
                        ? 'border-[#FF7A1A] bg-[#FF7A1A] text-white'
                        : 'border-white/20 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                  </span>
                </button>
              );
            })
          )}
        </div>

        <form onSubmit={(e) => void handleCreate(e)} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New playlist name..."
            maxLength={50}
            className="min-w-0 flex-1 rounded-xl border border-white/[0.12] bg-[#18181D] px-3 py-2 text-[13px] text-white placeholder-[#767680] outline-none focus:border-[#FF7A1A]/75"
          />
          <button
            type="submit"
            disabled={creating || !newTitle.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-3.5 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Create
          </button>
        </form>

        {error && (
          <p className="mt-2 text-[12px] text-red-400">{error}</p>
        )}
      </div>
    </div>
  );
}
