import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';

const GENRE_OPTIONS = ['Pop', 'Indie', 'R&B', 'Rap', 'Rock', 'Acoustic', 'Electronic'];

const BANNER_PRESETS = [
  { label: 'Concert', url: '/images/live-concert.jpg' },
  { label: 'Stage', url: '/images/kairo-desktop-live.jpg' },
  { label: 'Skyline', url: '/images/skyline-silhouette.jpg' },
  { label: 'Studio', url: '/images/studio-mic.jpg' },
];

export function EditProfileModal() {
  const {
    editProfileModalOpen,
    setEditProfileModalOpen,
    user,
    currentArtist,
    updateArtistProfile,
  } = usePlazzaData();

  const [fullName, setFullName] = useState('');
  const [handle, setHandle] = useState('');
  const [genre, setGenre] = useState('Pop');
  const [bioLine1, setBioLine1] = useState('');
  const [bioLine2, setBioLine2] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerUrl, setBannerUrl] = useState('');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!editProfileModalOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;
    setFullName(currentArtist?.full_name || user?.email?.split('@')[0] || '');
    setHandle(currentArtist?.handle || '');
    setGenre(currentArtist?.genre || 'Pop');
    setBioLine1(currentArtist?.bio_line_1 || 'Creator on PLAZZA Music.');
    setBioLine2(currentArtist?.bio_line_2 || '');
    setLinkLabel(currentArtist?.link_label || '');
    setAvatarUrl(currentArtist?.avatar_url || '/images/kairo-discover.jpg');
    setAvatarFile(null);
    setBannerUrl(currentArtist?.banner_url || '/images/live-concert.jpg');
    setBannerFile(null);
    setError(null);
  }, [editProfileModalOpen, currentArtist, user]);

  if (!editProfileModalOpen || !user) return null;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile picture must be under 5 MB.');
      return;
    }
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setError('Banner image must be under 15 MB.');
      return;
    }
    if (bannerUrl.startsWith('blob:')) {
      URL.revokeObjectURL(bannerUrl);
    }
    setBannerFile(file);
    setBannerUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      let finalAvatarUrl = currentArtist?.avatar_url || '/images/kairo-discover.jpg';
      if (avatarFile) {
        const ext = avatarFile.name.split('.').pop() || 'jpg';
        const path = `${user.id}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('plazza-videos')
          .upload(path, avatarFile, {
            contentType: avatarFile.type || 'image/jpeg',
            upsert: true,
          });
        if (uploadError) throw uploadError;
        const { data: pubData } = supabase.storage
          .from('plazza-videos')
          .getPublicUrl(path);
        finalAvatarUrl = pubData.publicUrl;
      }

      let finalBannerUrl = bannerUrl || '/images/live-concert.jpg';
      if (bannerFile) {
        const rawExt = bannerFile.name.split('.').pop()?.toLowerCase() || 'jpg';
        const safeExt = /^[a-z0-9]+$/.test(rawExt) ? rawExt : 'jpg';
        const path = `${user.id}/banner-${Date.now()}.${safeExt}`;
        const mime =
          bannerFile.type && bannerFile.type.startsWith('image/')
            ? bannerFile.type
            : 'image/jpeg';
        const { error: uploadError } = await supabase.storage
          .from('plazza-videos')
          .upload(path, bannerFile, {
            contentType: mime,
            upsert: true,
          });
        if (uploadError) throw uploadError;
        const { data: pubData } = supabase.storage
          .from('plazza-videos')
          .getPublicUrl(path);
        finalBannerUrl = `${pubData.publicUrl}?v=${Date.now()}`;
      }

      const formattedHandle = handle.trim().startsWith('@')
        ? handle.trim().toLowerCase()
        : `@${handle.trim().toLowerCase()}`;

      await updateArtistProfile({
        full_name: fullName.trim() || 'Artist',
        display_name: (fullName.trim() || 'Artist').slice(0, 24),
        handle: formattedHandle,
        genre,
        bio_line_1: bioLine1.trim(),
        bio_line_2: bioLine2.trim(),
        link_label: linkLabel.trim(),
        avatar_url: finalAvatarUrl,
        banner_url: finalBannerUrl,
      });

      setEditProfileModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Profile"
      onClick={() => setEditProfileModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ WebkitOverflowScrolling: 'touch' }}
        className="relative my-auto max-h-[calc(100dvh-24px)] w-full max-w-[460px] overflow-y-auto overscroll-contain touch-pan-y rounded-[26px] border border-white/[0.12] bg-[#111115] p-5 pb-10 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_45px_rgba(255,107,26,0.14)] sm:max-h-[92dvh] sm:p-6"
      >
        <button
          type="button"
          onClick={() => setEditProfileModalOpen(false)}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A4A4AE] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-[21px] font-bold text-white">
          Edit Profile
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#A4A4AE]">
          Updates your live creator profile in Supabase.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {/* Profile Banner Picker & Upload */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-white">Profile Banner</p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.14] bg-[#18181D] px-3 py-1 text-[11.5px] font-medium text-[#E5E5EA] hover:border-[#FF7A1A]/60 hover:text-white">
                <ImagePlus className="h-3.5 w-3.5 text-[#FF8A38]" />
                <span>{bannerFile || (bannerUrl && !bannerUrl.startsWith('/images/')) ? 'Change Photo' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerChange}
                  className="hidden"
                />
              </label>
            </div>
            <label className="group relative block h-[84px] w-full cursor-pointer overflow-hidden rounded-xl border border-white/[0.12] bg-[#18181D]">
              <img
                src={bannerUrl || '/images/live-concert.jpg'}
                alt="Profile banner preview"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
              />
              <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/65 px-2.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
                <Camera className="h-3 w-3 text-[#FF8A38]" />
                Tap to change
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleBannerChange}
                className="hidden"
              />
            </label>
            <div className="grid grid-cols-4 gap-2">
              {BANNER_PRESETS.map((preset) => {
                const selected = !bannerFile && bannerUrl === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setBannerFile(null);
                      setBannerUrl(preset.url);
                    }}
                    className={`relative h-[42px] overflow-hidden rounded-lg border transition-all ${
                      selected
                        ? 'border-[#FF7A1A] ring-1 ring-[#FF7A1A]'
                        : 'border-white/[0.12] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-[9.5px] font-medium text-white">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Avatar Upload */}
          <div className="flex items-center gap-4">
            <label className="group relative h-[74px] w-[74px] shrink-0 cursor-pointer overflow-hidden rounded-full border-2 border-[#FF7A1A]/80 shadow-[0_0_18px_rgba(255,107,26,0.3)]">
              <img
                src={avatarUrl || '/images/kairo-discover.jpg'}
                alt="Profile avatar"
                className="h-full w-full object-cover object-top"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="h-5 w-5 text-white" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>
            <div className="text-[12px] text-[#A4A4AE]">
              <p className="font-medium text-white">Profile Photo</p>
              <p>Click avatar to upload JPG, PNG, or WebP (max 5 MB).</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Display name"
              className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
            />
            <input
              type="text"
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@handle"
              className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
            />
          </div>

          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            aria-label="Primary genre"
            className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white outline-none focus:border-[#FF7A1A]/75"
          >
            {GENRE_OPTIONS.map((g) => (
              <option key={g} value={g} className="bg-[#18181D]">
                {g}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={bioLine1}
            onChange={(e) => setBioLine1(e.target.value)}
            placeholder="Bio line 1 (e.g. Singer, songwriter & producer.)"
            className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
          />

          <input
            type="text"
            value={bioLine2}
            onChange={(e) => setBioLine2(e.target.value)}
            placeholder="Bio line 2 (optional)"
            className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
          />

          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Link (e.g. plazza.music/you)"
            className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
          />

          {error && (
            <p className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setEditProfileModalOpen(false)}
              className="rounded-full border border-white/15 bg-[#1A1A20] px-5 py-2 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-6 py-2 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.45)] transition-transform active:scale-95 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
