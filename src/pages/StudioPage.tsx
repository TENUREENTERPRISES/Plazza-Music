import { useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  FileText,
  MoreHorizontal,
  Music,
  Radio,
  Trash2,
  Upload,
} from 'lucide-react';
import { STUDIO_CONTENT_ITEMS, STUDIO_DRAFTS } from '../data/mockData';
import type { StudioTabId, TabId } from '../types/plazza';
import { PageHeader } from '../components/layout/PageHeader';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { SectionHeader } from '../components/ui/SectionHeader';
import { MediaThumb } from '../components/ui/MediaThumb';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface StudioPageProps {
  onNavigate: (tab: TabId) => void;
}

const STUDIO_TABS = [
  { id: 'create' as const, label: 'Create' },
  { id: 'content' as const, label: 'Content' },
  { id: 'analytics' as const, label: 'Analytics' },
];

export function StudioPage({ onNavigate }: StudioPageProps) {
  const {
    user,
    posts: dbPosts,
    openUploadVideo,
    deletePost,
    updatePostStatus,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<StudioTabId>('create');
  const [showDraftsNotice, setShowDraftsNotice] = useState<string | null>(null);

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

  const handleQuickAction = (label: string) => {
    setShowDraftsNotice(label);
    window.setTimeout(() => setShowDraftsNotice(null), 2000);
  };

  const handleDelete = async (id: string, mediaUrl: string) => {
    if (!window.confirm('Delete this video? This cannot be undone.')) return;
    try {
      await deletePost(id, mediaUrl);
      handleQuickAction('Video deleted.');
    } catch {
      handleQuickAction('Could not delete video.');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await updatePostStatus(id, 'published');
      handleQuickAction('Published live to Discover!');
    } catch {
      handleQuickAction('Could not publish draft.');
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#09090B]">
      <PageHeader
        title="Studio"
        rightSlot={
          <button
            type="button"
            aria-label="Notifications"
            className="text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={1.8} />
          </button>
        }
      />

      <div className="px-4 pb-3.5">
        <SegmentedTabs
          options={STUDIO_TABS}
          value={activeTab}
          onChange={setActiveTab}
        />
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-5">
        {activeTab === 'create' && (
          <div className="space-y-4">
            {/* Warm Orange-Bordered Upload Video Hero Card */}
            <button
              type="button"
              onClick={() => openUploadVideo('upload')}
              className="flex w-full flex-col items-center justify-center rounded-2xl border border-[#FF7A1A]/45 px-5 py-6 text-center transition-all hover:border-[#FF7A1A]/75 active:scale-[0.99]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255, 115, 29, 0.14) 0%, rgba(20, 20, 24, 0.96) 100%)',
                boxShadow: 'inset 0 1px 0 rgba(255, 160, 100, 0.14)',
              }}
            >
              <Upload
                className="mb-2.5 h-[26px] w-[26px] text-[#F8F8FA]"
                strokeWidth={1.7}
              />
              <span className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#F8F8FA]">
                Upload Video
              </span>
              <span className="mt-1 max-w-[230px] text-[12px] leading-[1.35] text-[#B4B4BE]">
                Share your music, performance or behind the scenes.
              </span>
            </button>

            {/* 2×2 Action Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickAction('New Release composer opened')}
                className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#141418] transition-colors hover:border-white/20 active:scale-[0.98]"
              >
                <Music className="h-[22px] w-[22px] text-[#F4F4F6]" strokeWidth={1.7} />
                <span className="text-[13px] font-medium text-[#F4F4F6]">
                  New Release
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickAction('Anticipated drops manager')}
                className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#141418] transition-colors hover:border-white/20 active:scale-[0.98]"
              >
                <Calendar className="h-[22px] w-[22px] text-[#F4F4F6]" strokeWidth={1.7} />
                <span className="text-[13px] font-medium text-[#F4F4F6]">
                  Anticipated
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#141418] transition-colors hover:border-[#FF7A1A]/45 active:scale-[0.98]"
              >
                <Radio className="h-[22px] w-[22px] text-[#F4F4F6]" strokeWidth={1.7} />
                <span className="text-[13px] font-medium text-[#F4F4F6]">Go Live</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('content')}
                className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.1] bg-[#141418] transition-colors hover:border-white/20 active:scale-[0.98]"
              >
                <FileText className="h-[22px] w-[22px] text-[#F4F4F6]" strokeWidth={1.7} />
                <span className="text-[13px] font-medium text-[#F4F4F6]">
                  Drafts ({draftItems.length})
                </span>
              </button>
            </div>

            {showDraftsNotice && (
              <div className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-3 py-2 text-center text-[12px] font-medium text-[#FFC091]">
                {showDraftsNotice}
              </div>
            )}

            {/* Your Content List */}
            <section className="space-y-3 pt-1">
              <SectionHeader
                title="Your Content"
                actionLabel="See All"
                onAction={() => setActiveTab('content')}
              />

              <div className="space-y-3">
                {studioItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3"
                  >
                    <div className="relative h-[54px] w-[86px] shrink-0 overflow-hidden rounded-lg border border-white/[0.08] bg-[#131317]">
                      <MediaThumb
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-[1px] text-[10px] font-medium leading-tight text-white">
                        {item.duration}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold leading-snug text-[#F8F8FA]">
                        {item.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[#A4A4AE]">
                        {item.status === 'scheduled' && (
                          <span className="h-[6px] w-[6px] shrink-0 rounded-full bg-[#FF7A1A] shadow-[0_0_6px_rgba(255,122,26,0.75)]" />
                        )}
                        <span className="truncate">{item.metaText}</span>
                      </div>
                    </div>

                    {item.canDelete ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id, item.thumbnailUrl)}
                        aria-label={`Delete ${item.title}`}
                        className="shrink-0 rounded-lg p-1.5 text-[#A4A4AE] transition-colors hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-[17px] w-[17px]" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Options for ${item.title}`}
                        className="shrink-0 p-1 text-[#C8C8D0] transition-colors hover:text-white"
                      >
                        <MoreHorizontal className="h-[18px] w-[18px]" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'content' && (
          <div className="space-y-4">
            {showDraftsNotice && (
              <div className="rounded-xl border border-[#FF7A1A]/40 bg-[#FF7A1A]/12 px-3 py-2 text-center text-[12px] font-medium text-[#FFC091]">
                {showDraftsNotice}
              </div>
            )}
            <SectionHeader title="Published & Scheduled" />
            <div className="space-y-3">
              {studioItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5"
                >
                  <div className="relative h-[54px] w-[84px] shrink-0 overflow-hidden rounded-lg bg-black">
                    <MediaThumb
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-[1px] text-[10px] font-medium text-white">
                      {item.duration}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#A4A4AE]">
                      {item.metaText}
                    </p>
                  </div>
                  {item.canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id, item.thumbnailUrl)}
                      aria-label={`Delete ${item.title}`}
                      className="shrink-0 rounded-lg p-1.5 text-[#A4A4AE] transition-colors hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <SectionHeader title={`Drafts (${draftItems.length})`} />
            <div className="space-y-3">
              {draftItems.map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5"
                >
                  <div className="relative h-[54px] w-[84px] shrink-0 overflow-hidden rounded-lg bg-black">
                    <MediaThumb
                      src={draft.thumbnailUrl}
                      alt={draft.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-[1px] text-[10px] font-medium text-white">
                      {draft.duration}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-white">
                      {draft.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#FF9B4A]">
                      {draft.metaText}
                    </p>
                  </div>
                  {draft.canDelete && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handlePublish(draft.id)}
                        className="rounded-full bg-[#FF7A1A]/20 px-2.5 py-1 text-[11px] font-semibold text-[#FFB076]"
                      >
                        Post
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(draft.id, draft.thumbnailUrl)}
                        aria-label={`Delete ${draft.title}`}
                        className="rounded-lg p-1.5 text-[#A4A4AE] hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Monthly Views', value: '4.2M', delta: '+18%' },
                { label: 'New Followers', value: '38.4K', delta: '+12%' },
                { label: 'Stream Plays', value: '1.9M', delta: '+24%' },
                { label: 'Live Peak', value: '12.4K', delta: '+9%' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#141418] p-3.5"
                >
                  <p className="text-[11.5px] text-[#A4A4AE]">{stat.label}</p>
                  <p className="font-display mt-1 text-[22px] font-bold text-white">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[11.5px] font-medium text-[#FF7A1A]">
                    {stat.delta} vs last month
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#FF7A1A]/35 bg-[#141418] p-4">
              <div className="mb-3 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#FF7A1A]" />
                <span className="text-[13.5px] font-semibold text-white">
                  Weekly Reach
                </span>
              </div>
              <div className="flex h-[110px] items-end justify-between gap-2 pt-2">
                {[38, 52, 46, 74, 66, 92, 81].map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      className="w-full rounded-t-md"
                      style={{
                        height: `${h}%`,
                        background:
                          i === 5
                            ? 'linear-gradient(180deg, #FF9B4A 0%, #E55208 100%)'
                            : 'rgba(255, 122, 26, 0.35)',
                      }}
                    />
                    <span className="text-[10px] text-[#8E8E98]">
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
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
