import { useState } from 'react';
import {
  BarChart3,
  Camera,
  FileText,
  Radio,
  Trash2,
  Upload,
  UserCog,
} from 'lucide-react';
import { STUDIO_CONTENT_ITEMS, STUDIO_DRAFTS } from '../../data/mockData';
import type { StudioTabId, TabId } from '../../types/plazza';
import { SegmentedTabs } from '../ui/SegmentedTabs';
import { SectionHeader } from '../ui/SectionHeader';
import { MediaThumb } from '../ui/MediaThumb';
import { usePlazzaData } from '../../context/PlazzaDataContext';

interface DesktopStudioViewProps {
  onNavigate: (tab: TabId) => void;
}

const STUDIO_TABS = [
  { id: 'create' as const, label: 'Create' },
  { id: 'content' as const, label: 'Content' },
  { id: 'analytics' as const, label: 'Analytics' },
];

export function DesktopStudioView({ onNavigate }: DesktopStudioViewProps) {
  const {
    user,
    openUploadVideo,
    openEditProfile,
    deletePost,
    updatePostStatus,
    posts: dbPosts,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<StudioTabId>('create');
  const [notice, setNotice] = useState<string | null>(null);

  const liveStudioItems = dbPosts
    .filter((p) => p.show_in_studio && p.status !== 'draft')
    .map((p) => ({
      id: p.id,
      title: p.title,
      duration: p.duration,
      thumbnailUrl: p.media_url,
      metaText: p.meta_text,
      status: p.status,
      canDelete: Boolean(user && (p.owner_user_id === user.id || p.artist_id === user.id)),
    }));

  const liveDrafts = dbPosts
    .filter((p) => p.status === 'draft' || p.status === 'private')
    .map((p) => ({
      id: p.id,
      title: p.title,
      duration: p.duration,
      thumbnailUrl: p.media_url,
      metaText: p.meta_text,
      status: p.status,
      canDelete: Boolean(user && (p.owner_user_id === user.id || p.artist_id === user.id)),
    }));

  const studioItems =
    liveStudioItems.length > 0
      ? liveStudioItems
      : STUDIO_CONTENT_ITEMS.map((i) => ({ ...i, canDelete: false }));
  const draftItems =
    liveDrafts.length > 0
      ? liveDrafts
      : STUDIO_DRAFTS.map((i) => ({ ...i, canDelete: false }));

  const handleAction = (label: string) => {
    setNotice(label);
    window.setTimeout(() => setNotice(null), 2200);
  };

  const handleDelete = async (id: string, mediaUrl: string) => {
    if (!window.confirm('Delete this video? This cannot be undone.')) return;
    try {
      await deletePost(id, mediaUrl);
      handleAction('Video deleted from For You and Studio.');
    } catch {
      handleAction('Could not delete video.');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await updatePostStatus(id, 'published');
      handleAction('Published live to For You for everyone!');
    } catch {
      handleAction('Could not publish draft.');
    }
  };

  return (
    <div className="no-scrollbar h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-7 px-8 pb-12 pt-6">
        <header className="flex flex-wrap items-end justify-between gap-4 pr-56">
          <div>
            <h1 className="font-display text-[30px] font-bold leading-none tracking-[-0.025em] text-white">
              Studio
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#A4A4AE]">
              Create, upload, schedule releases and track performance.
            </p>
          </div>
          <div className="w-full max-w-[340px]">
            <SegmentedTabs
              options={STUDIO_TABS}
              value={activeTab}
              onChange={setActiveTab}
            />
          </div>
        </header>

        {activeTab === 'create' && (
          <>
            {/* Top 2-Column Hero: Upload Dropzone + 2×2 Action Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <button
                type="button"
                onClick={() => openUploadVideo('upload')}
                className="flex min-h-[210px] flex-col items-center justify-center rounded-[22px] border border-[#FF7A1A]/45 p-8 text-center transition-all hover:border-[#FF7A1A]/80 active:scale-[0.99] lg:col-span-7"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255, 115, 29, 0.14) 0%, rgba(19, 19, 23, 0.96) 100%)',
                  boxShadow: 'inset 0 1px 0 rgba(255, 160, 100, 0.14)',
                }}
              >
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#FF7A1A]/40 bg-[#FF7A1A]/15 text-[#FF9B4A]">
                  <Upload className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <span className="font-display text-[20px] font-semibold text-white">
                  Upload Video
                </span>
                <span className="mt-1.5 max-w-[320px] text-[13px] text-[#B4B4BE]">
                  Post permanently to For You for everyone with custom tags, caption and sound.
                </span>
              </button>

              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                <button
                  type="button"
                  onClick={() => openUploadVideo('record')}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#FF7A1A]/45 bg-[#191310] p-5 transition-colors hover:border-[#FF7A1A] active:scale-[0.98]"
                >
                  <Camera className="h-6 w-6 text-[#FF9B4A]" strokeWidth={1.8} />
                  <span className="text-[13.5px] font-semibold text-white">Record Now</span>
                </button>
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#131317]/95 p-5 transition-colors hover:border-white/25 active:scale-[0.98]"
                >
                  <UserCog className="h-6 w-6 text-white" strokeWidth={1.7} />
                  <span className="text-[13.5px] font-medium text-white">Edit Bio</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('live')}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#131317]/95 p-5 transition-colors hover:border-[#FF7A1A]/50 active:scale-[0.98]"
                >
                  <Radio className="h-6 w-6 text-white" strokeWidth={1.7} />
                  <span className="text-[13.5px] font-medium text-white">Go Live</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('content')}
                  className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#131317]/95 p-5 transition-colors hover:border-white/25 active:scale-[0.98]"
                >
                  <FileText className="h-6 w-6 text-white" strokeWidth={1.7} />
                  <span className="text-[13.5px] font-medium text-white">
                    Drafts ({draftItems.length})
                  </span>
                </button>
              </div>
            </div>

            {notice && (
              <div className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-4 py-2.5 text-center text-[13px] font-medium text-[#FFC091]">
                {notice}
              </div>
            )}

            {/* Your Content — 3-Column Desktop Grid */}
            <section className="space-y-3">
              <SectionHeader
                title="Your Content"
                actionLabel="See All"
                onAction={() => setActiveTab('content')}
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {studioItems.map((item) => (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95 transition-colors hover:border-white/20"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                      <MediaThumb
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white">
                        {item.duration}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#A4A4AE]">
                          {item.status === 'scheduled' && (
                            <span className="h-[6px] w-[6px] rounded-full bg-[#FF7A1A] shadow-[0_0_6px_rgba(255,122,26,0.75)]" />
                          )}
                          <span className="truncate">{item.metaText}</span>
                        </p>
                      </div>
                      {item.canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id, item.thumbnailUrl)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-1.5 text-[#A4A4AE] transition-colors hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'content' && (
          <div className="space-y-6">
            {notice && (
              <div className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-4 py-2.5 text-center text-[13px] font-medium text-[#FFC091]">
                {notice}
              </div>
            )}
            <section className="space-y-3">
              <SectionHeader title="Published & Scheduled" />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {studioItems.map((item) => (
                  <div
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                      <MediaThumb
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white">
                        {item.duration}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#A4A4AE]">{item.metaText}</p>
                      </div>
                      {item.canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id, item.thumbnailUrl)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg p-1.5 text-[#A4A4AE] transition-colors hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeader title={`Drafts (${draftItems.length})`} />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {draftItems.map((draft) => (
                  <div
                    key={draft.id}
                    className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                      <MediaThumb
                        src={draft.thumbnailUrl}
                        alt={draft.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-2.5 right-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-white">
                        {draft.duration}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-white">
                          {draft.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#FF9B4A]">{draft.metaText}</p>
                      </div>
                      {draft.canDelete && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handlePublish(draft.id)}
                            className="rounded-full bg-[#FF7A1A]/20 px-2.5 py-1 text-[11px] font-semibold text-[#FFB076] hover:bg-[#FF7A1A]/30"
                          >
                            Post
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(draft.id, draft.thumbnailUrl)}
                            aria-label={`Delete ${draft.title}`}
                            className="rounded-lg p-1 text-[#A4A4AE] hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Monthly Views', value: '4.2M', delta: '+18%' },
                { label: 'New Followers', value: '38.4K', delta: '+12%' },
                { label: 'Stream Plays', value: '1.9M', delta: '+24%' },
                { label: 'Live Peak', value: '12.4K', delta: '+9%' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#131317]/95 p-5"
                >
                  <p className="text-[12.5px] text-[#A4A4AE]">{stat.label}</p>
                  <p className="font-display mt-1.5 text-[28px] font-bold text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-[#FF7A1A]">
                    {stat.delta} vs last month
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-[22px] border border-[#FF7A1A]/35 bg-[#131317]/95 p-6">
              <div className="mb-4 flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-[#FF7A1A]" />
                <span className="text-[15px] font-semibold text-white">
                  Weekly Reach
                </span>
              </div>
              <div className="flex h-[200px] items-end justify-between gap-4 pt-2">
                {[38, 52, 46, 74, 66, 92, 81].map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-2">
                    <div
                      className="w-full max-w-[68px] rounded-t-lg"
                      style={{
                        height: `${h}%`,
                        background:
                          i === 5
                            ? 'linear-gradient(180deg, #FF9B4A 0%, #E55208 100%)'
                            : 'rgba(255, 122, 26, 0.35)',
                      }}
                    />
                    <span className="text-[12px] text-[#A4A4AE]">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
