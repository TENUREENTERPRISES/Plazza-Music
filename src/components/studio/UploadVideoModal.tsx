import { useState } from 'react';
import { Film, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';

const GENRE_OPTIONS = ['Pop', 'Indie', 'R&B', 'Rap', 'Rock', 'Acoustic', 'Electronic'];

export function UploadVideoModal() {
  const {
    uploadModalOpen,
    setUploadModalOpen,
    user,
    ensureArtistProfile,
    refreshCatalog,
  } = usePlazzaData();

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [genre, setGenre] = useState('Pop');
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState<'published' | 'scheduled' | 'draft'>('published');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!uploadModalOpen || !user) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setError('Video must be under 50 MB.');
      return;
    }
    setError(null);
    setVideoFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
  };

  const resetAndClose = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setVideoFile(null);
    setTitle('');
    setTrackTitle('');
    setCaption('');
    setStatus('published');
    setError(null);
    setUploadModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setError('Please choose a video file (MP4, WebM, or MOV).');
      return;
    }
    setUploading(true);
    setError(null);

    try {
      await ensureArtistProfile(user);

      const safeName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${user.id}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('plazza-videos')
        .upload(path, videoFile, {
          contentType: videoFile.type || 'video/mp4',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: pubData } = supabase.storage
        .from('plazza-videos')
        .getPublicUrl(path);

      const publicUrl = pubData.publicUrl;
      const postId = `post-${Date.now()}`;

      const { error: insertError } = await supabase.from('posts').insert({
        id: postId,
        artist_id: user.id,
        owner_user_id: user.id,
        feed_scope: 'for_you',
        title: title.trim() || 'Untitled Performance',
        subtitle: caption.trim() || `${title.trim()} — Uploaded on PLAZZA Music`,
        caption_line_1: title.trim(),
        caption_line_2: caption.trim() || 'Out now on PLAZZA Music.',
        media_url: publicUrl,
        mobile_media_url: publicUrl,
        track_title: trackTitle.trim() || title.trim(),
        duration: '0:00',
        status,
        meta_text:
          status === 'published'
            ? 'Just now · New upload'
            : status === 'scheduled'
              ? 'Scheduled · Soon'
              : 'Draft · Saved',
        likes_label: '0',
        comments_label: '0',
        bookmarks_label: '0',
        shares_label: '0',
        views_label: '0',
        object_position: 'center',
        tags: [
          { label: 'Music Video', variant: 'music' },
          { label: genre, variant: 'dot' },
          { label: 'New Upload', variant: 'featured' },
        ],
        show_in_studio: true,
        show_in_profile_grid: true,
        sort_order: 0,
      });

      if (insertError) throw insertError;

      await refreshCatalog();
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Upload Video"
    >
      <div className="relative max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-[26px] border border-[#FF7A1A]/35 bg-[#111115] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_45px_rgba(255,107,26,0.14)]">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close uploader"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A4A4AE] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-[21px] font-bold text-white">
          Upload Video
        </h2>
        <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
          Uploads directly to Supabase Storage and publishes to your PLAZZA Music feed.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* File Dropzone / Preview */}
          <label className="flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#FF7A1A]/55 bg-[#161210] p-4 text-center transition-colors hover:border-[#FF7A1A]">
            {previewUrl ? (
              <div className="w-full space-y-2">
                <video
                  src={previewUrl}
                  controls
                  muted
                  className="max-h-[200px] w-full rounded-xl bg-black object-contain"
                />
                <p className="flex items-center justify-center gap-1.5 text-[12px] text-[#FFC091]">
                  <Film className="h-3.5 w-3.5" />
                  {videoFile?.name} (click to replace)
                </p>
              </div>
            ) : (
              <div className="py-5">
                <Upload className="mx-auto mb-2 h-7 w-7 text-[#FF8A38]" strokeWidth={1.8} />
                <p className="text-[13.5px] font-semibold text-white">
                  Choose a video file
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#A4A4AE]">
                  MP4, WebM, or MOV · up to 50 MB
                </p>
              </div>
            )}
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Video title"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
            />
            <input
              type="text"
              value={trackTitle}
              onChange={(e) => setTrackTitle(e.target.value)}
              placeholder="Track name (optional)"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
            />
          </div>

          <textarea
            rows={2}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Caption or performance details..."
            className="w-full rounded-2xl border border-white/[0.12] bg-[#18181D] px-4 py-2.5 text-[13.5px] text-white placeholder-[#8E8E98] outline-none focus:border-[#FF7A1A]/70"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Genre"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white outline-none focus:border-[#FF7A1A]/70"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g} className="bg-[#18181D]">
                  {g}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'published' | 'scheduled' | 'draft')
              }
              aria-label="Publish status"
              className="h-[42px] w-full rounded-full border border-white/[0.12] bg-[#18181D] px-4 text-[13.5px] text-white outline-none focus:border-[#FF7A1A]/70"
            >
              <option value="published" className="bg-[#18181D]">
                Publish Now
              </option>
              <option value="scheduled" className="bg-[#18181D]">
                Schedule
              </option>
              <option value="draft" className="bg-[#18181D]">
                Save as Draft
              </option>
            </select>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-full border border-white/15 bg-[#1A1A20] px-5 py-2.5 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-6 py-2.5 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.45)] transition-transform active:scale-95 disabled:opacity-60"
            >
              {uploading ? 'Uploading...' : 'Upload & Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
