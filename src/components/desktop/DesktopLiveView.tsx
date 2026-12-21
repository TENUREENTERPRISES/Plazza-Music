import { useState } from 'react';
import { Bell, Eye, Play, Radio, Trash2 } from 'lucide-react';
import type { LiveTabId } from '../../types/plazza';
import { SegmentedTabs } from '../ui/SegmentedTabs';
import { SectionHeader } from '../ui/SectionHeader';
import { VerifiedBadge } from '../ui/VerifiedBadge';
import { usePlazzaData } from '../../context/PlazzaDataContext';

const LIVE_TABS = [
  { id: 'live-now' as const, label: 'Live Now' },
  { id: 'upcoming' as const, label: 'Upcoming' },
  { id: 'past' as const, label: 'Past' },
];

export function DesktopLiveView() {
  const {
    user,
    liveEvents: dbEvents,
    artists: dbArtists,
    hasInteraction,
    toggleInteraction,
    endLiveEvent,
    deleteLiveEvent,
  } = usePlazzaData();
  const [activeTab, setActiveTab] = useState<LiveTabId>('live-now');
  const [isWatchingHero, setIsWatchingHero] = useState(false);

  const artistMap = new Map(dbArtists.map((a) => [a.id, a]));
  const heroEvent = dbEvents.find((ev) => ev.status === 'live_now') ?? null;
  const heroArtist = heroEvent ? artistMap.get(heroEvent.artist_id) : null;
  const isHeroOwner = Boolean(user && heroEvent && heroEvent.artist_id === user.id);

  const upcomingEvents = dbEvents
    .filter((ev) => ev.status === 'upcoming')
    .map((ev) => ({
      id: ev.id,
      artistId: ev.artist_id,
      title: ev.title,
      dateTime: ev.date_time_label,
      thumbnailUrl: ev.thumbnail_url,
      reminderSet: ev.default_reminder || hasInteraction('live_event', ev.id, 'reminder'),
    }));

  const pastEvents = dbEvents
    .filter((ev) => ev.status === 'past')
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      dateTime: ev.date_time_label,
      thumbnailUrl: ev.thumbnail_url,
      viewers: ev.viewers_label,
    }));

  const toggleReminder = (id: string) => {
    void toggleInteraction('live_event', id, 'reminder');
  };

  return (
    <div className="no-scrollbar h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-7 px-8 pb-12 pt-6">
        <header className="flex flex-wrap items-end justify-between gap-4 pr-56">
          <div>
            <h1 className="font-display text-[30px] font-bold leading-none tracking-[-0.025em] text-white">
              Live
            </h1>
            <p className="mt-1.5 text-[13.5px] text-[#A4A4AE]">
              Watch live performances, concerts and upcoming studio sessions.
            </p>
          </div>
          <div className="w-full max-w-[340px]">
            <SegmentedTabs
              options={LIVE_TABS}
              value={activeTab}
              onChange={setActiveTab}
            />
          </div>
        </header>

        {activeTab === 'live-now' && (
          <>
            {heroEvent ? (
              <div className="relative h-[340px] w-full overflow-hidden rounded-[22px] border border-[#FF7A1A]/30 bg-[#131317] shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
                <img
                  src={heroEvent.thumbnail_url}
                  alt={`${heroEvent.title} — ${heroEvent.subtitle}`}
                  className="h-full w-full object-cover object-[50%_20%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0.3) 0%, rgba(9,9,11,0.12) 45%, rgba(9,9,11,0.92) 100%)',
                  }}
                />

                <div className="absolute left-5 top-5 flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5252A] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-[0_2px_12px_rgba(229,37,42,0.55)]">
                    <span className="h-[6px] w-[6px] animate-pulse rounded-full bg-white" />
                    Live
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[12px] font-medium text-white backdrop-blur-sm">
                    <Eye className="h-3.5 w-3.5" strokeWidth={2} />
                    {heroEvent.viewers_label} watching
                  </span>
                </div>

                <div className="absolute inset-x-6 bottom-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-[30px] font-bold leading-tight text-white">
                        {heroEvent.title}
                      </h2>
                      {heroArtist?.verified && (
                        <VerifiedBadge className="h-[19px] w-[19px]" />
                      )}
                    </div>
                    <p className="mt-1 text-[15px] text-[#E5E5EA]/90">
                      {heroEvent.subtitle}
                    </p>
                  </div>

                  {isHeroOwner ? (
                    <button
                      type="button"
                      onClick={() => void endLiveEvent(heroEvent.id)}
                      className="rounded-full border border-red-400/60 bg-red-500/20 px-6 py-2.5 text-[14px] font-semibold text-red-200 backdrop-blur-sm transition-all hover:bg-red-500/30 active:scale-95"
                    >
                      End Live Stream
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsWatchingHero((p) => !p)}
                      className={`rounded-full px-6 py-2.5 text-[14px] font-semibold transition-all active:scale-95 ${
                        isWatchingHero
                          ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_20px_rgba(255,107,26,0.5)]'
                          : 'border border-[#FF7A1A]/85 bg-black/55 text-[#FFD2B0] backdrop-blur-sm hover:bg-[#FF7A1A]/20'
                      }`}
                    >
                      {isWatchingHero ? 'Watching Live' : 'Watch Live'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-white/15 bg-[#131317]/75 px-6 py-16 text-center">
                <Radio className="mb-3 h-7 w-7 text-[#FF7A1A]/80" strokeWidth={1.7} />
                <p className="font-display text-[19px] font-bold text-white">
                  No one is live right now
                </p>
                <p className="mt-1.5 max-w-[360px] text-[13px] text-[#A4A4AE]">
                  When artists go live on PLAZZA Music, their stream will appear here.
                </p>
              </div>
            )}

            <section className="space-y-3">
              <SectionHeader
                title="Upcoming Live Events"
                actionLabel={upcomingEvents.length > 0 ? 'See All' : undefined}
                onAction={() => setActiveTab('upcoming')}
              />
              {upcomingEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-6 py-10 text-center text-[13px] text-[#A4A4AE]">
                  No upcoming live events scheduled yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95 transition-colors hover:border-[#FF7A1A]/40"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden">
                        <img
                          src={ev.thumbnailUrl}
                          alt={ev.title}
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[10.5px] font-medium text-[#F4F4F6] backdrop-blur-sm">
                          Scheduled
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-[14.5px] font-semibold text-white">
                            {ev.title}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                            {ev.dateTime}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleReminder(ev.id)}
                            aria-label={
                              ev.reminderSet
                                ? `Remove reminder for ${ev.title}`
                                : `Set reminder for ${ev.title}`
                            }
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 ${
                              ev.reminderSet
                                ? 'border-[#FF7A1A]/65 bg-[#FF7A1A]/15 text-[#FF7A1A] shadow-[0_0_12px_rgba(255,122,26,0.35)]'
                                : 'border-white/10 bg-[#1B1B20] text-[#E5E5EA] hover:border-white/25'
                            }`}
                          >
                            <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} />
                          </button>
                          {user && ev.artistId === user.id && (
                            <button
                              type="button"
                              onClick={() => void deleteLiveEvent(ev.id)}
                              aria-label={`Delete ${ev.title}`}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1B1B20] text-[#A4A4AE] hover:border-red-500/40 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'upcoming' && (
          <section className="space-y-3">
            <SectionHeader title="All Scheduled Live Shows" />
            {upcomingEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-6 py-14 text-center text-[13px] text-[#A4A4AE]">
                No upcoming live shows scheduled yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={ev.thumbnailUrl}
                        alt={ev.title}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-white">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                          {ev.dateTime}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#FF8A38]">
                          {ev.reminderSet ? 'Reminder on' : 'Tap bell for alert'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleReminder(ev.id)}
                        aria-label="Toggle reminder"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                          ev.reminderSet
                            ? 'border-[#FF7A1A]/65 bg-[#FF7A1A]/15 text-[#FF7A1A]'
                            : 'border-white/10 bg-[#1B1B20] text-[#E5E5EA]'
                        }`}
                      >
                        <Bell className="h-[17px] w-[17px]" strokeWidth={1.9} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'past' && (
          <section className="space-y-3">
            <SectionHeader title="Recent Replays" />
            {pastEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-6 py-14 text-center text-[13px] text-[#A4A4AE]">
                No past live replays yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pastEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131317]/95"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={ev.thumbnailUrl}
                        alt={ev.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors group-hover:bg-[#FF7A1A]">
                          <Play className="h-5 w-5 translate-x-[1px] fill-current" />
                        </span>
                      </span>
                    </div>
                    <div className="p-4">
                      <p className="truncate text-[14.5px] font-semibold text-white">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#A4A4AE]">
                        {ev.dateTime}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
