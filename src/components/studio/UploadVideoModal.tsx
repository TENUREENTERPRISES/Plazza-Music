import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Circle,
  Film,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Square,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { usePlazzaData } from '../../context/PlazzaDataContext';
import {
  detectMusicPlatform,
  getPlatformLabel,
  normalizeSongUrl,
  type SongLink,
} from '../../lib/songLinks';
import { MusicPlatformIcon } from '../ui/MusicPlatformIcon';

const SUGGESTED_TAGS = ['Live', 'Acoustic', 'Pop', 'Indie', 'R&B', 'Rap', 'Studio', 'New Release'];

export function UploadVideoModal() {
  const {
    uploadModalOpen,
    setUploadModalOpen,
    uploadModalMode,
    user,
    currentArtist,
    ensureArtistProfile,
    refreshCatalog,
  } = usePlazzaData();

  const [mode, setMode] = useState<'upload' | 'record'>('upload');
  const [step, setStep] = useState<'edit' | 'preview'>('edit');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [trackTitle, setTrackTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(['Music Video', 'Pop', 'New Release']);
  const [songLinkInput, setSongLinkInput] = useState('');
  const [songLinks, setSongLinks] = useState<SongLink[]>([]);
  const [status, setStatus] = useState<'published' | 'scheduled' | 'draft' | 'private'>('published');

  // Camera recording state
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownershipPopupOpen, setOwnershipPopupOpen] = useState(false);
  const [ownershipConfirmed, setOwnershipConfirmed] = useState(false);

  const stopCamera = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
    setRecording(false);
  };

  useEffect(() => {
    if (uploadModalOpen) {
      setMode(uploadModalMode);
      setError(null);
      setOwnershipPopupOpen(false);
      setOwnershipConfirmed(false);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [uploadModalOpen, uploadModalMode]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  if (!uploadModalOpen || !user) return null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true,
      });
      mediaStreamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
          void liveVideoRef.current.play();
        }
      }, 40);
    } catch {
      setError('Camera/microphone access denied. Allow permissions or upload a video file instead.');
    }
  };

  const startRecording = () => {
    const stream = mediaStreamRef.current;
    if (!stream) return;
    chunksRef.current = [];
    setRecordSeconds(0);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const recordedFile = new File([blob], `plazza-recording-${Date.now()}.webm`, {
        type: 'video/webm',
      });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setVideoFile(recordedFile);
      setPreviewUrl(URL.createObjectURL(blob));
      if (!title) setTitle('Live Recording');
      stopCamera();
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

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

  const addTag = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (!cleaned || tags.length >= 6 || tags.includes(cleaned)) return;
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const removeTag = (label: string) => {
    setTags((prev) => prev.filter((t) => t !== label));
  };

  const resetAndClose = () => {
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setVideoFile(null);
    setTitle('');
    setTrackTitle('');
    setCaption('');
    setTags(['Music Video', 'Pop', 'New Release']);
    setTagInput('');
    setSongLinks([]);
    setSongLinkInput('');
    setStatus('published');
    setRecordSeconds(0);
    setStep('edit');
    setError(null);
    setOwnershipPopupOpen(false);
    setOwnershipConfirmed(false);
    setUploadModalOpen(false);
  };

  const handleReviewPreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile || !previewUrl) {
      setError('Please upload or record a video first.');
      return;
    }
    setError(null);
    setStep('preview');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile) {
      setError('Please upload or record a video first.');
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
          contentType: videoFile.type || 'video/webm',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: pubData } = supabase.storage
        .from('plazza-videos')
        .getPublicUrl(path);

      const publicUrl = pubData.publicUrl;
      const postId = `post-${Date.now()}`;
      const structuredTags = tags.map((label, idx) => ({
        label,
        variant: idx === 0 ? 'music' : idx === tags.length - 1 ? 'featured' : 'dot',
      }));

      const { error: insertError } = await supabase.from('posts').insert({
        id: postId,
        artist_id: user.id,
        owner_user_id: user.id,
        feed_scope: 'for_you',
        title: title.trim() || 'Untitled Performance',
        subtitle: caption.trim() || `${title.trim()} — Live on PLAZZA Music`,
        caption_line_1: title.trim(),
        caption_line_2: caption.trim() || 'Out now on PLAZZA Music.',
        media_url: publicUrl,
        mobile_media_url: publicUrl,
        track_title: trackTitle.trim() || title.trim(),
        duration: recordSeconds > 0 ? formatTimer(recordSeconds) : '0:00',
        status,
        meta_text:
          status === 'published'
            ? 'Live on For You'
            : status === 'scheduled'
              ? 'Scheduled · Soon'
              : status === 'private'
                ? 'Private · Only you'
                : 'Draft · Saved',
        likes_label: '0',
        comments_label: '0',
        bookmarks_label: '0',
        shares_label: '0',
        views_label: '0',
        object_position: 'center',
        tags: structuredTags,
        song_links: songLinks,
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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="PLAZZA Creator Studio"
      onClick={resetAndClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto max-h-[calc(100dvh-24px)] w-full max-w-[560px] overflow-y-auto overscroll-contain rounded-[26px] border border-[#FF7A1A]/35 bg-[#111115] p-5 pb-12 shadow-[0_24px_80px_rgba(0,0,0,0.9),0_0_45px_rgba(255,107,26,0.14)] sm:max-h-[92dvh] sm:p-6"
      >
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="Close studio"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#A4A4AE] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-display text-[22px] font-bold text-white">
          {step === 'preview' ? 'Preview Before Posting' : 'Create Video Post'}
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#A4A4AE]">
          {step === 'preview' ? (
            'This is exactly how your video will appear on For You.'
          ) : (
            <>
              Published videos stay live on <span className="text-[#FF9B4A]">For You</span> for everyone until you delete them.
            </>
          )}
        </p>

        {step === 'preview' && previewUrl ? (
          <div className="mt-5 flex flex-col items-center space-y-5">
            {/* Exact For You Vertical Card Preview */}
            <div className="relative h-[min(420px,54dvh)] aspect-[9/16] overflow-hidden rounded-[22px] border border-white/[0.14] bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_35px_rgba(255,107,26,0.16)]">
              <video
                src={previewUrl}
                controls
                autoPlay
                loop
                playsInline
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.5) 45%, rgba(9,9,11,0.92) 100%)',
                }}
              />
              <div className="pointer-events-none absolute inset-x-3.5 bottom-12 space-y-1.5">
                <p className="font-display text-[15px] font-bold text-white drop-shadow">
                  {currentArtist?.full_name || user.email?.split('@')[0] || 'Artist'}
                </p>
                <p className="text-[12px] text-[#F0F0F4]/95">
                  {title.trim() || 'Untitled Performance'}
                </p>
                {caption.trim() && (
                  <p className="line-clamp-2 text-[11px] text-[#D4D4DC]">
                    {caption.trim()}
                  </p>
                )}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#FF7A1A]/75 bg-black/50 px-2 py-[2px] text-[10px] font-medium text-[#FFD2B0]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <p className="w-full rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {error}
              </p>
            )}

            <div className="flex w-full items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('edit')}
                className="flex-1 rounded-full border border-white/15 bg-[#1A1A20] py-2.5 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30"
              >
                Back to Edit
              </button>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setOwnershipConfirmed(false);
                  setOwnershipPopupOpen(true);
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] py-2.5 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.45)] transition-transform active:scale-95 disabled:opacity-60"
              >
                {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {uploading
                    ? 'Posting...'
                    : status === 'published'
                      ? 'Post to For You'
                      : status === 'scheduled'
                        ? 'Schedule Post'
                        : 'Save Draft'}
                </span>
              </button>
            </div>
          </div>
        ) : (
        <>
        {/* TikTok-style Upload / Record Now Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-white/[0.08] bg-[#16161B] p-1">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('upload');
            }}
            className={`flex items-center justify-center gap-2 rounded-full py-2 text-[13px] font-semibold transition-all ${
              mode === 'upload'
                ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                : 'text-[#A4A4AE] hover:text-white'
            }`}
          >
            <Upload className="h-4 w-4" />
            Upload Video
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('record');
              if (!previewUrl) void startCamera();
            }}
            className={`flex items-center justify-center gap-2 rounded-full py-2 text-[13px] font-semibold transition-all ${
              mode === 'record'
                ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.4)]'
                : 'text-[#A4A4AE] hover:text-white'
            }`}
          >
            <Camera className="h-4 w-4" />
            Record Now
          </button>
        </div>

        <form onSubmit={handleReviewPreview} className="mt-4 space-y-4">
          {/* Upload or Live Camera Area */}
          {mode === 'record' && !previewUrl ? (
            <div className="relative overflow-hidden rounded-2xl border border-[#FF7A1A]/45 bg-black">
              {cameraActive ? (
                <>
                  <video
                    ref={liveVideoRef}
                    muted
                    playsInline
                    className="h-[240px] w-full scale-x-[-1] object-cover"
                  />
                  {recording && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#E5252A] px-2.5 py-1 text-[11px] font-bold text-white">
                      <Circle className="h-2.5 w-2.5 animate-pulse fill-white" />
                      REC {formatTimer(recordSeconds)}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-3 flex justify-center">
                    {recording ? (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="flex items-center gap-2 rounded-full bg-[#E5252A] px-5 py-2 text-[13px] font-semibold text-white shadow-lg"
                      >
                        <Square className="h-3.5 w-3.5 fill-white" />
                        Stop Recording
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.5)]"
                      >
                        <Circle className="h-3.5 w-3.5 fill-white" />
                        Start Recording
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex h-[200px] flex-col items-center justify-center p-4 text-center">
                  <Camera className="mb-2 h-7 w-7 text-[#FF8A38]" />
                  <p className="text-[13.5px] font-medium text-white">
                    Camera ready to record
                  </p>
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="mt-3 rounded-full border border-[#FF7A1A]/75 bg-[#FF7A1A]/15 px-4 py-1.5 text-[12.5px] font-semibold text-[#FFB076]"
                  >
                    Enable Camera & Mic
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-dashed border-[#FF7A1A]/55 bg-[#161210] p-4 text-center">
              {previewUrl ? (
                <div className="space-y-2">
                  <video
                    src={previewUrl}
                    controls
                    className="max-h-[210px] w-full rounded-xl bg-black object-contain"
                  />
                  <div className="flex items-center justify-center gap-4 text-[12px]">
                    <span className="flex items-center gap-1 text-[#FFC091]">
                      <Film className="h-3.5 w-3.5" />
                      {videoFile?.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(null);
                        setVideoFile(null);
                        if (mode === 'record') void startCamera();
                      }}
                      className="flex items-center gap-1 text-[#A4A4AE] hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Replace
                    </button>
                  </div>
                </div>
              ) : (
                <label className="block cursor-pointer py-5">
                  <Upload className="mx-auto mb-2 h-7 w-7 text-[#FF8A38]" strokeWidth={1.8} />
                  <p className="text-[13.5px] font-semibold text-white">
                    Choose a video file
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#A4A4AE]">
                    MP4, WebM, or MOV · up to 50 MB
                  </p>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

          {/* Title & Track */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Video title"
              className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
            />
            <input
              type="text"
              value={trackTitle}
              onChange={(e) => setTrackTitle(e.target.value)}
              placeholder="Sound / track name"
              className="h-[42px] w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
            />
          </div>

          {/* Caption / Bio */}
          <textarea
            rows={2}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption, story, or bio note for this video..."
            className="w-full rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#7A7A86] outline-none focus:border-[#FF7A1A]/75"
          />

          {/* Song Streaming Links (Spotify, Apple Music, SoundCloud, YouTube) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-[38px] flex-1 items-center gap-2 rounded-xl border border-white/[0.12] bg-[#18181D] px-3 focus-within:border-[#FF7A1A]/75">
                <Link2 className="h-3.5 w-3.5 shrink-0 text-[#FF8A38]" />
                <input
                  type="url"
                  value={songLinkInput}
                  onChange={(e) => setSongLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const normalized = normalizeSongUrl(songLinkInput);
                      if (!normalized) {
                        setError('Enter a valid Spotify, Apple Music, or song URL.');
                        return;
                      }
                      const platform = detectMusicPlatform(normalized);
                      setSongLinks((prev) =>
                        prev.some((l) => l.url === normalized)
                          ? prev
                          : [...prev.slice(0, 3), { platform, url: normalized }],
                      );
                      setSongLinkInput('');
                      setError(null);
                    }
                  }}
                  placeholder="Add song link (Spotify, Apple Music, SoundCloud...)"
                  className="w-full bg-transparent text-[12.5px] text-white placeholder-[#7A7A86] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const normalized = normalizeSongUrl(songLinkInput);
                  if (!normalized) {
                    setError('Enter a valid Spotify, Apple Music, or song URL.');
                    return;
                  }
                  const platform = detectMusicPlatform(normalized);
                  setSongLinks((prev) =>
                    prev.some((l) => l.url === normalized)
                      ? prev
                      : [...prev.slice(0, 3), { platform, url: normalized }],
                  );
                  setSongLinkInput('');
                  setError(null);
                }}
                className="flex h-[38px] items-center gap-1 rounded-xl border border-[#FF7A1A]/60 bg-[#FF7A1A]/15 px-3 text-[12px] font-semibold text-[#FFB076]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
            {songLinks.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {songLinks.map((link) => (
                  <span
                    key={link.url}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1A1A20] px-2.5 py-1 text-[11.5px] font-medium text-white"
                  >
                    <MusicPlatformIcon platform={link.platform} className="h-3.5 w-3.5" />
                    <span>{getPlatformLabel(link.platform)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSongLinks((prev) => prev.filter((l) => l.url !== link.url))
                      }
                      aria-label={`Remove ${getPlatformLabel(link.platform)} link`}
                      className="text-[#A4A4AE] hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Tags Editor */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-[38px] flex-1 items-center gap-2 rounded-xl border border-white/[0.12] bg-[#18181D] px-3 focus-within:border-[#FF7A1A]/75">
                <Tag className="h-3.5 w-3.5 shrink-0 text-[#FF8A38]" />
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  placeholder="Add tag (press Enter)"
                  className="w-full bg-transparent text-[12.5px] text-white placeholder-[#7A7A86] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="flex h-[38px] items-center gap-1 rounded-xl border border-[#FF7A1A]/60 bg-[#FF7A1A]/15 px-3 text-[12px] font-semibold text-[#FFB076]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-full border border-[#FF7A1A]/65 bg-[#FF7A1A]/18 px-2.5 py-0.5 text-[11.5px] font-medium text-[#FFD2B0]"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() => removeTag(t)}
                    aria-label={`Remove ${t}`}
                    className="hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {SUGGESTED_TAGS.filter((s) => !tags.includes(s)).slice(0, 4).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addTag(s)}
                  className="rounded-full border border-white/10 bg-[#1A1A20] px-2.5 py-0.5 text-[11px] text-[#A4A4AE] hover:border-white/25 hover:text-white"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>

          {/* Publish Visibility */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-[#A4A4AE]">Post visibility</span>
            <select
              value={status}
              onChange={(e) =>
                setStatus(
                  e.target.value as 'published' | 'scheduled' | 'draft' | 'private',
                )
              }
              aria-label="Publish status"
              className="h-[38px] rounded-xl border border-white/[0.12] bg-[#18181D] px-3.5 text-[13px] text-white outline-none focus:border-[#FF7A1A]/75"
            >
              <option value="published" className="bg-[#18181D]">
                Publish to For You (Public)
              </option>
              <option value="private" className="bg-[#18181D]">
                Private (Only me)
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
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF822E] to-[#F25C05] px-6 py-2.5 text-[13px] font-semibold text-white shadow-[0_0_18px_rgba(255,107,26,0.45)] transition-transform active:scale-95"
            >
              <span>Preview Before Posting</span>
            </button>
          </div>
        </form>
        </>
        )}
      </div>

      {ownershipPopupOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-[420px] rounded-2xl border border-white/[0.14] bg-[#121216] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <h3 className="font-display text-[18px] font-bold text-white">
              Content ownership
            </h3>
            <p className="mt-1.5 text-[13px] text-[#B4B4BE]">
              Before publishing, please confirm:
            </p>

            <button
              type="button"
              role="checkbox"
              aria-checked={ownershipConfirmed}
              disabled={uploading}
              onClick={() => setOwnershipConfirmed((prev) => !prev)}
              className={`mt-4 flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                ownershipConfirmed
                  ? 'border-emerald-500/85 bg-emerald-500/15'
                  : 'border-white/[0.1] bg-[#18181E] hover:border-emerald-500/50'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  ownershipConfirmed
                    ? 'border-emerald-500 bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                    : 'border-white/30 bg-[#121216] text-transparent'
                }`}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <span className="text-[12.5px] leading-relaxed text-[#E5E5EA]">
                I confirm that I own or have obtained all necessary rights and permissions to upload and distribute this content, including any music, recordings, beats, samples and video material.
              </span>
            </button>

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {error}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  setOwnershipPopupOpen(false);
                  setOwnershipConfirmed(false);
                }}
                className="rounded-full border border-white/15 bg-[#1A1A20] px-4 py-2 text-[13px] font-medium text-[#E5E5EA] hover:border-white/30 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!ownershipConfirmed || uploading}
                onClick={(e) => {
                  void handleSubmit(e);
                }}
                className={`flex items-center gap-2 rounded-full px-5 py-2 text-[13px] font-semibold text-white transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                  ownershipConfirmed
                    ? 'bg-emerald-500 shadow-[0_0_18px_rgba(16,185,129,0.45)] hover:bg-emerald-400'
                    : 'bg-[#2A2A32]'
                }`}
              >
                {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{uploading ? 'Posting...' : 'Confirm'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
