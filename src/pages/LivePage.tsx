import { useState } from 'react';
import { Bell, Eye, Play, Radio, Trash2 } from 'lucide-react';
import type { LiveTabId } from '../types/plazza';
import { PageHeader } from '../components/layout/PageHeader';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { SectionHeader } from '../components/ui/SectionHeader';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { usePlazzaData } from '../context/PlazzaDataContext';

const LIVE_TABS = [
  { id: 'live-now' as const, label: 'Live Now' },
  { id: 'upcoming' as const, label: 'Upcoming' },
  { id: 'past' as const, label: 'Past' },
];

export function LivePage() {
  const {
    user,
    liveEvents: dbEvents,
    artists: dbArtists,
    hasInteraction,
    toggleInteraction,
    openNotifications,
    unreadNotificationsCount,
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
    }));

  const toggleReminder = (id: string) => {
    void toggleInteraction('live_event', id, 'reminder');
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#09090B]">
      <PageHeader
        title="Live"
        rightSlot={
          <button
            type="button"
            onClick={openNotifications}
            aria-label="Notifications"
            className="relative text-white/95 transition-opacity hover:opacity-80 active:scale-95"
          >
            <Bell className="h-[21px] w-[21px]" strokeWidth={1.8} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -right-[1px] -top-[1px] h-[7px] w-[7px] rounded-full bg-[#FF7A1A] shadow-[0_0_8px_rgba(255,122,26,0.9)]" />
            )}
          </button>
        }
      />

      <div className="px-4 pb-3.5">
        <SegmentedTabs
          options={LIVE_TABS}
          value={activeTab}
          onChange={setActiveTab}
        />
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-5">
        {activeTab === 'live-now' && (
          <div className="space-y-4">
            {heroEvent ? (
              <div className="relative h-[312px] w-full overflow-hidden rounded-2xl border border-[#FF7A1A]/25 bg-[#131317]">
                <img
                  src={heroEvent.thumbnail_url}
                  alt={`${heroEvent.title} - ${heroEvent.subtitle}`}
                  className="h-full w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(9,9,11,0.35) 0%, rgba(9,9,11,0.05) 38%, rgba(9,9,11,0.68) 78%, rgba(9,9,11,0.92) 100%)',
                  }}
                />

                <div className="absolute left-3 top-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5252A] px-2.5 py-[3px] text-[10.5px] font-bold uppercase tracking-wide text-white shadow-[0_2px_10px_rgba(229,37,42,0.5)]">
                    <span className="h-[5px] w-[5px] animate-pulse rounded-full bg-white" />
                    Live
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-[3px] text-[11px] font-medium text-white backdrop-blur-sm">
                    <Eye className="h-3 w-3" strokeWidth={2} />
                    {heroEvent.viewers_label}
                  </span>
                </div>

                <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display truncate text-[19px] font-bold leading-tight text-white">
                        {heroEvent.title}
                      </span>
                      {heroArtist?.verified && (
                        <VerifiedBadge className="h-[15px] w-[15px]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[13px] text-[#E5E5EA]/90">
                      {heroEvent.subtitle}
                    </p>
                  </div>

                  {isHeroOwner ? (
                    <button
                      type="button"
                      onClick={() => void endLiveEvent(heroEvent.id)}
                      className="shrink-0 rounded-full border border-red-400/60 bg-red-500/20 px-4 py-[7px] text-[12.5px] font-semibold text-red-200 backdrop-blur-sm transition-all active:scale-95"
                    >
                      End Live
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsWatchingHero((prev) => !prev)}
                      className={`shrink-0 rounded-full px-4 py-[7px] text-[12.5px] font-semibold transition-all active:scale-95 ${
                        isWatchingHero
                          ? 'bg-gradient-to-r from-[#FF822E] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.45)]'
                          : 'border border-[#FF7A1A]/85 bg-black/55 text-[#FFD2B0] backdrop-blur-sm hover:bg-[#FF7A1A]/20'
                      }`}
                    >
                      {isWatchingHero ? 'Watching' : 'Watch Live'}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-5 py-14 text-center">
                <Radio className="mb-2.5 h-6 w-6 text-[#FF7A1A]/80" strokeWidth={1.7} />
                <p className="font-display text-[17px] font-bold text-white">
                  No one is live right now
                </p>
                <p className="mt-1 text-[12.5px] text-[#A4A4AE]">
                  Live streams from artists will appear here.
                </p>
              </div>
            )}

            <section className="space-y-2.5">
              <SectionHeader
                title="Upcoming Live Events"
                actionLabel={upcomingEvents.length > 0 ? 'See All' : undefined}
                onAction={() => setActiveTab('upcoming')}
              />
              {upcomingEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-5 py-8 text-center text-[12.5px] text-[#A4A4AE]">
                  No upcoming live events scheduled yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {upcomingEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5 transition-colors hover:border-white/15"
                    >
                      <img
                        src={ev.thumbnailUrl}
                        alt={ev.title}
                        className="h-[52px] w-[52px] shrink-0 rounded-xl object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-semibold leading-snug text-[#F8F8FA]">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#A4A4AE]">
                          {ev.dateTime}
                        </p>
                      </div>
                        <button
                          type="button"
                          onClick={() => toggleReminder(ev.id)}
                          aria-label={
                            ev.reminderSet
                              ? `Remove reminder for ${ev.title}`
                              : `Set reminder for ${ev.title}`
                          }
                          className="shrink-0 p-2 transition-transform active:scale-90"
                        >
                          <Bell
                            strokeWidth={1.9}
                            className={`h-[19px] w-[19px] transition-colors ${
                              ev.reminderSet
                                ? 'text-[#FF7A1A] drop-shadow-[0_0_8px_rgba(255,122,26,0.55)]'
                                : 'text-[#E5E5EA]/90 hover:text-white'
                            }`}
                          />
                        </button>
                        {user && ev.artistId === user.id && (
                          <button
                            type="button"
                            onClick={() => void deleteLiveEvent(ev.id)}
                            aria-label={`Delete ${ev.title}`}
                            className="shrink-0 rounded-lg p-1.5 text-[#A4A4AE] hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeTab === 'upcoming' && (
          <div className="space-y-3">
            <SectionHeader title="All Scheduled Shows" />
            {upcomingEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-5 py-10 text-center text-[12.5px] text-[#A4A4AE]">
                No upcoming live shows scheduled yet.
              </div>
            ) : (
              upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-3"
                >
                  <img
                    src={ev.thumbnailUrl}
                    alt={ev.title}
                    className="h-[60px] w-[60px] shrink-0 rounded-xl object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-white">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#A4A4AE]">{ev.dateTime}</p>
                    <p className="mt-1 text-[11px] font-medium text-[#FF8A38]">
                      {ev.reminderSet ? 'Reminder on' : 'Tap bell to get notified'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleReminder(ev.id)}
                    aria-label="Toggle reminder"
                    className="p-2"
                  >
                    <Bell
                      strokeWidth={1.9}
                      className={`h-[20px] w-[20px] ${
                        ev.reminderSet ? 'text-[#FF7A1A]' : 'text-[#E5E5EA]'
                      }`}
                    />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'past' && (
          <div className="space-y-3">
            <SectionHeader title="Recent Replays" />
            {pastEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#131317]/75 px-5 py-10 text-center text-[12.5px] text-[#A4A4AE]">
                No past live replays yet.
              </div>
            ) : (
              pastEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-2.5"
                >
                  <div className="relative h-[62px] w-[88px] shrink-0 overflow-hidden rounded-xl">
                    <img
                      src={ev.thumbnailUrl}
                      alt={ev.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Play className="h-5 w-5 fill-white text-white" />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-white">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[#A4A4AE]">
                      {ev.dateTime}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
