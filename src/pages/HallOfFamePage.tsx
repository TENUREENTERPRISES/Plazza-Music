import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Eye,
  Heart,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import type { TabId } from '../types/plazza';
import { VerifiedBadge } from '../components/ui/VerifiedBadge';
import { usePlazzaData } from '../context/PlazzaDataContext';

interface HallOfFamePageProps {
  onNavigate: (tab: TabId) => void;
  onOpenArtist?: (artistId: string) => void;
}

type LeaderboardMetric = 'followers' | 'likes' | 'views';

interface RankedCreator {
  id: string;
  displayName: string;
  fullName: string;
  handle: string;
  genre: string;
  verified: boolean;
  avatarUrl: string;
  followersNum: number;
  totalLikes: number;
  totalViews: number;
  postCount: number;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export function HallOfFamePage({
  onNavigate,
  onOpenArtist,
}: HallOfFamePageProps) {
  const {
    user,
    artists: dbArtists,
    posts: dbPosts,
    setViewingArtistId,
    hasInteraction,
    toggleInteraction,
  } = usePlazzaData();

  const [metric, setMetric] = useState<LeaderboardMetric>('followers');

  const publishedPosts = useMemo(
    () => dbPosts.filter((p) => p.status === 'published'),
    [dbPosts],
  );

  const top100 = useMemo<RankedCreator[]>(() => {
    const likesByArtist = new Map<string, number>();
    const viewsByArtist = new Map<string, number>();
    const postsByArtist = new Map<string, number>();

    for (const p of publishedPosts) {
      const aid = p.artist_id;
      likesByArtist.set(
        aid,
        (likesByArtist.get(aid) ?? 0) + (p.likes_count ?? 0),
      );
      viewsByArtist.set(
        aid,
        (viewsByArtist.get(aid) ?? 0) + (p.views_count ?? 0),
      );
      postsByArtist.set(aid, (postsByArtist.get(aid) ?? 0) + 1);
    }

    const enriched: RankedCreator[] = dbArtists.map((a) => {
      const followersNum =
        typeof a.followers_count === 'number' && a.followers_count >= 0
          ? a.followers_count
          : parseInt((a.followers_label || '0').replace(/[^0-9]/g, ''), 10) ||
            0;
      return {
        id: a.id,
        displayName: a.display_name || a.full_name,
        fullName: a.full_name,
        handle: a.handle,
        genre: a.genre,
        verified: a.verified,
        avatarUrl: a.avatar_url,
        followersNum,
        totalLikes: likesByArtist.get(a.id) ?? 0,
        totalViews: viewsByArtist.get(a.id) ?? 0,
        postCount: postsByArtist.get(a.id) ?? 0,
      };
    });

    enriched.sort((a, b) => {
      if (metric === 'likes') {
        return b.totalLikes - a.totalLikes || b.followersNum - a.followersNum;
      }
      if (metric === 'views') {
        return b.totalViews - a.totalViews || b.totalLikes - a.totalLikes;
      }
      return b.followersNum - a.followersNum || b.totalLikes - a.totalLikes;
    });

    return enriched.slice(0, 100);
  }, [dbArtists, publishedPosts, metric]);

  const first = top100[0] ?? null;
  const second = top100[1] ?? null;
  const third = top100[2] ?? null;
  const restOfTop100 = top100.slice(3, 100);

  const getMetricValue = (c: RankedCreator) => {
    if (metric === 'likes') return c.totalLikes;
    if (metric === 'views') return c.totalViews;
    return c.followersNum;
  };

  const getMetricLabel = () => {
    if (metric === 'likes') return 'likes';
    if (metric === 'views') return 'views';
    return 'followers';
  };

  const handleOpenCreator = (id: string) => {
    if (onOpenArtist) {
      onOpenArtist(id);
    } else {
      setViewingArtistId(id);
      onNavigate('profile');
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#050507]">
      {/* Dramatic Stadium Hall of Fame Spotlight Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src="/images/live-concert.jpg"
          alt=""
          className="absolute inset-0 h-[480px] w-full scale-110 object-cover object-top opacity-[0.26] blur-[28px]"
        />
        {/* Central Golden Overhead Spotlight Cone for #1 Pedestal */}
        <div
          className="absolute left-1/2 top-[-40px] h-[440px] w-[320px] -translate-x-1/2 opacity-85 blur-[42px]"
          style={{
            background:
              'radial-gradient(ellipse 52% 68% at 50% 18%, rgba(255, 200, 92, 0.55) 0%, rgba(255, 122, 26, 0.28) 45%, rgba(5, 5, 7, 0) 80%)',
          }}
        />
        {/* Left Warm Bronze Stage Beam */}
        <div
          className="absolute -left-16 top-[90px] h-[300px] w-[240px] rotate-[-18deg] opacity-45 blur-[52px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(234, 138, 72, 0.45) 0%, rgba(5, 5, 7, 0) 100%)',
          }}
        />
        {/* Right Cool Silver Stage Beam */}
        <div
          className="absolute -right-16 top-[70px] h-[320px] w-[240px] rotate-[18deg] opacity-45 blur-[52px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(210, 224, 248, 0.42) 0%, rgba(5, 5, 7, 0) 100%)',
          }}
        />
        {/* Smooth dark fade into lower list */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,7,0.25) 0%, rgba(5,5,7,0.68) 44%, rgba(5,5,7,0.96) 70%, #050507 100%)',
          }}
        />
      </div>

      {/* Scrollable Page Content */}
      <div className="no-scrollbar relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[680px] px-4 pb-14">
          {/* Top Navigation Bar */}
          <header className="safe-pt flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              aria-label="Back to Explore"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white backdrop-blur-md transition-transform hover:bg-white/10 active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.1} />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
              <Sparkles className="h-3 w-3" />
              <span>Top 100</span>
            </span>

            <div className="w-10" />
          </header>

          {/* Hero Title */}
          <div className="mt-4 text-center">
            <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/40 bg-gradient-to-br from-amber-300/25 via-[#FF7A1A]/30 to-[#F25C05]/20 shadow-[0_0_28px_rgba(255,153,36,0.4)]">
              <Trophy className="h-5 w-5 text-amber-300" strokeWidth={2} />
            </div>
            <h1 className="font-display bg-gradient-to-b from-white via-[#FFF5E4] to-[#FFAE6B] bg-clip-text text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-transparent sm:text-[34px]">
              PLAZZA Hall of Fame
            </h1>
            <p className="mt-1 text-[12.5px] text-[#B8B8C4]">
              The top 100 most iconic creators on PLAZZA Music
            </p>
          </div>

          {/* Metric Switcher Pill */}
          <div className="mx-auto mt-5 grid max-w-[340px] grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#121216]/85 p-1 backdrop-blur-xl">
            {(
              [
                { id: 'followers', label: 'Followers', icon: User },
                { id: 'likes', label: 'Likes', icon: Heart },
                { id: 'views', label: 'Views', icon: Eye },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = metric === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMetric(id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] font-semibold transition-all active:scale-95 ${
                    active
                      ? 'bg-gradient-to-r from-[#FF8A2B] to-[#F25C05] text-white shadow-[0_0_16px_rgba(255,107,26,0.45)]'
                      : 'text-[#A8A8B4] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* TOP 3 PEDESTAL STAGE: 3rd on LEFT, 1st in CENTER (top), 2nd on RIGHT */}
          <section
            aria-label="Top 3 Hall of Fame Pedestals"
            className="relative mt-7 px-1 pb-2 pt-3"
          >
            {/* Stage floor reflection */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-0 h-6 rounded-full opacity-55 blur-xl"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255,168,54,0.5) 0%, rgba(255,122,26,0.16) 50%, transparent 80%)',
              }}
            />

            <div className="grid grid-cols-3 items-end gap-2.5 sm:gap-4">
              {/* LEFT PEDESTAL: 3RD PLACE */}
              <div className="flex flex-col items-center">
                {third ? (
                  <button
                    type="button"
                    onClick={() => handleOpenCreator(third.id)}
                    className="group mb-2.5 flex w-full flex-col items-center text-center transition-transform active:scale-95"
                  >
                    <div className="relative">
                      <div className="h-[64px] w-[64px] overflow-hidden rounded-full border-2 border-[#E08B52] bg-[#161312] p-[2px] shadow-[0_0_22px_rgba(224,139,82,0.38)] transition-transform group-hover:scale-105 sm:h-[74px] sm:w-[74px]">
                        <img
                          src={third.avatarUrl}
                          alt={third.fullName}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                      </div>
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border border-[#F3B07E]/70 bg-gradient-to-b from-[#CD7F4A] to-[#8C4D23] px-2 py-[1px] text-[10px] font-extrabold text-white shadow-md">
                        #3
                      </span>
                    </div>
                    <div className="mt-3 flex max-w-full items-center justify-center gap-1 px-0.5">
                      <p className="truncate text-[12.5px] font-bold text-white sm:text-[13.5px]">
                        {third.displayName}
                      </p>
                      {third.verified && (
                        <VerifiedBadge
                          variant="orange"
                          className="h-3.5 w-3.5 shrink-0"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-[#F0AE7E]">
                      {formatCompact(getMetricValue(third))} {getMetricLabel()}
                    </p>
                  </button>
                ) : (
                  <div className="mb-3 flex flex-col items-center opacity-45">
                    <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-dashed border-[#CD7F4A]/50 bg-white/[0.03]">
                      <User className="h-5 w-5 text-[#CD7F4A]" />
                    </div>
                    <p className="mt-2 text-[11px] text-[#9A9AA4]">Open #3</p>
                  </div>
                )}

                {/* 3rd Place Bronze Pedestal */}
                <div
                  className="relative flex h-[92px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[18px] border border-b-0 border-[#E59B65]/40 px-2 pb-3 pt-2.5 shadow-[0_-8px_28px_rgba(205,127,74,0.18)] sm:h-[104px]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(214,132,74,0.34) 0%, rgba(124,66,30,0.22) 45%, rgba(18,14,12,0.92) 100%)',
                  }}
                >
                  {/* Top glossy rim */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#F6BA89]/80 to-transparent" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2B382]/90">
                    3rd
                  </span>
                  <span className="font-display select-none text-[36px] font-black leading-none text-[#E59B65]/35 sm:text-[42px]">
                    3
                  </span>
                </div>
              </div>

              {/* CENTER PEDESTAL: 1ST PLACE (AT THE TOP) */}
              <div className="flex flex-col items-center">
                {first ? (
                  <button
                    type="button"
                    onClick={() => handleOpenCreator(first.id)}
                    className="group mb-2.5 flex w-full flex-col items-center text-center transition-transform active:scale-95"
                  >
                    <div className="relative">
                      {/* Radiant Golden Aura */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3 rounded-full opacity-75 blur-xl"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(255,204,77,0.65) 0%, rgba(255,122,26,0.28) 55%, transparent 80%)',
                        }}
                      />
                      {/* Floating Crown */}
                      <div className="relative z-10 mb-1 flex justify-center">
                        <Crown
                          className="h-6 w-6 fill-amber-300 text-amber-200 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]"
                          strokeWidth={1.8}
                        />
                      </div>
                      <div className="relative z-10 h-[82px] w-[82px] overflow-hidden rounded-full border-[2.5px] border-amber-300 bg-[#1B140A] p-[2.5px] shadow-[0_0_32px_rgba(251,191,36,0.55)] transition-transform group-hover:scale-105 sm:h-[94px] sm:w-[94px]">
                        <img
                          src={first.avatarUrl}
                          alt={first.fullName}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                      </div>
                      <span className="absolute -bottom-2 left-1/2 z-20 -translate-x-1/2 rounded-full border border-amber-200/80 bg-gradient-to-b from-amber-300 via-amber-400 to-[#E57C04] px-2.5 py-[1.5px] text-[10.5px] font-black text-[#1A0D02] shadow-[0_4px_14px_rgba(251,191,36,0.55)]">
                        #1
                      </span>
                    </div>
                    <div className="mt-3.5 flex max-w-full items-center justify-center gap-1 px-0.5">
                      <p className="truncate text-[13.5px] font-extrabold text-white sm:text-[15px]">
                        {first.displayName}
                      </p>
                      {first.verified && (
                        <VerifiedBadge
                          variant="orange"
                          className="h-3.5 w-3.5 shrink-0"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] font-bold tabular-nums text-amber-300">
                      {formatCompact(getMetricValue(first))} {getMetricLabel()}
                    </p>
                  </button>
                ) : (
                  <div className="mb-3 flex flex-col items-center opacity-50">
                    <div className="flex h-[78px] w-[78px] items-center justify-center rounded-full border border-dashed border-amber-300/60 bg-white/[0.03]">
                      <Crown className="h-6 w-6 text-amber-300" />
                    </div>
                    <p className="mt-2 text-[11px] text-[#9A9AA4]">Open #1</p>
                  </div>
                )}

                {/* 1st Place Tallest Gold Pedestal */}
                <div
                  className="relative flex h-[138px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[20px] border border-b-0 border-amber-300/55 px-2 pb-3.5 pt-3 shadow-[0_-14px_42px_rgba(255,180,45,0.28)] sm:h-[154px]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,200,72,0.42) 0%, rgba(255,122,26,0.28) 42%, rgba(20,14,9,0.95) 100%)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-transparent via-amber-200 to-transparent" />
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-amber-200">
                    1st
                  </span>
                  <span className="font-display select-none text-[52px] font-black leading-none text-amber-200/35 sm:text-[60px]">
                    1
                  </span>
                </div>
              </div>

              {/* RIGHT PEDESTAL: 2ND PLACE */}
              <div className="flex flex-col items-center">
                {second ? (
                  <button
                    type="button"
                    onClick={() => handleOpenCreator(second.id)}
                    className="group mb-2.5 flex w-full flex-col items-center text-center transition-transform active:scale-95"
                  >
                    <div className="relative">
                      <div className="h-[68px] w-[68px] overflow-hidden rounded-full border-2 border-slate-200/90 bg-[#14161B] p-[2px] shadow-[0_0_24px_rgba(203,213,225,0.36)] transition-transform group-hover:scale-105 sm:h-[78px] sm:w-[78px]">
                        <img
                          src={second.avatarUrl}
                          alt={second.fullName}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                      </div>
                      <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border border-white/75 bg-gradient-to-b from-slate-200 to-slate-500 px-2 py-[1px] text-[10px] font-extrabold text-[#111318] shadow-md">
                        #2
                      </span>
                    </div>
                    <div className="mt-3 flex max-w-full items-center justify-center gap-1 px-0.5">
                      <p className="truncate text-[12.5px] font-bold text-white sm:text-[13.5px]">
                        {second.displayName}
                      </p>
                      {second.verified && (
                        <VerifiedBadge
                          variant="orange"
                          className="h-3.5 w-3.5 shrink-0"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-slate-200">
                      {formatCompact(getMetricValue(second))} {getMetricLabel()}
                    </p>
                  </button>
                ) : (
                  <div className="mb-3 flex flex-col items-center opacity-45">
                    <div className="flex h-[64px] w-[64px] items-center justify-center rounded-full border border-dashed border-slate-300/50 bg-white/[0.03]">
                      <User className="h-5 w-5 text-slate-300" />
                    </div>
                    <p className="mt-2 text-[11px] text-[#9A9AA4]">Open #2</p>
                  </div>
                )}

                {/* 2nd Place Silver Pedestal */}
                <div
                  className="relative flex h-[112px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[18px] border border-b-0 border-slate-200/40 px-2 pb-3 pt-2.5 shadow-[0_-10px_30px_rgba(203,213,225,0.18)] sm:h-[126px]"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(226,232,240,0.3) 0%, rgba(148,163,184,0.18) 45%, rgba(15,17,22,0.94) 100%)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/85 to-transparent" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-200/90">
                    2nd
                  </span>
                  <span className="font-display select-none text-[42px] font-black leading-none text-slate-200/30 sm:text-[48px]">
                    2
                  </span>
                </div>
              </div>
            </div>

            {/* Pedestal Stage Base Divider */}
            <div className="h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </section>

          {/* RANKS #4 – #100 LIST */}
          <section className="mt-5">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <h2 className="font-display text-[15px] font-bold text-white">
                Top 100 Standings
              </h2>
              <span className="text-[11.5px] font-medium text-[#9A9AA4]">
                {top100.length} {top100.length === 1 ? 'account' : 'accounts'}{' '}
                ranked
              </span>
            </div>

            {restOfTop100.length === 0 ? (
              <div className="rounded-[20px] border border-white/[0.08] bg-[#111115]/90 px-5 py-8 text-center">
                <p className="text-[13.5px] font-semibold text-white">
                  Ranks #4 – #100 are ready for rising creators
                </p>
                <p className="mt-1 text-[12px] text-[#9A9AA4]">
                  As more artists join PLAZZA Music, the next 97 spots in the
                  Top 100 will appear right here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#101014]/90 backdrop-blur-md">
                {restOfTop100.map((account, idx) => {
                  const rank = idx + 4;
                  const isOwn = Boolean(user && account.id === user.id);
                  const isFollowed = hasInteraction(
                    'artist',
                    account.id,
                    'follow',
                  );

                  return (
                    <div
                      key={account.id}
                      onClick={() => handleOpenCreator(account.id)}
                      className="flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
                    >
                      <span className="w-8 shrink-0 text-center text-[13px] font-bold tabular-nums text-[#9A9AA4]">
                        #{rank}
                      </span>

                      <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#FF7A1A]/60 bg-[#18181D] p-[1.5px]">
                        <img
                          src={account.avatarUrl}
                          alt={account.fullName}
                          className="h-full w-full rounded-full object-cover object-top"
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <p className="truncate text-[13.5px] font-semibold text-white">
                            {account.fullName}
                          </p>
                          {account.verified && (
                            <VerifiedBadge
                              variant="orange"
                              className="h-3.5 w-3.5 shrink-0"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#9A9AA4]">
                          <span className="font-semibold text-[#E5E5EA]">
                            {formatCompact(getMetricValue(account))}{' '}
                            {getMetricLabel()}
                          </span>
                          {' · '}
                          {account.postCount}{' '}
                          {account.postCount === 1 ? 'video' : 'videos'}
                        </p>
                      </div>

                      {!isOwn && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void toggleInteraction(
                              'artist',
                              account.id,
                              'follow',
                            );
                          }}
                          className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-all active:scale-95 ${
                            isFollowed
                              ? 'border border-white/20 bg-white/10 text-white'
                              : 'border border-[#FF7A1A]/85 bg-[#FF7A1A]/20 text-[#FFB076] hover:bg-[#FF7A1A]/30'
                          }`}
                        >
                          {isFollowed ? 'Following' : 'Follow'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
