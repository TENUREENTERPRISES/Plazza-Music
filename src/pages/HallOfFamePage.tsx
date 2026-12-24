import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Eye,
  Heart,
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
  const topScore = Math.max(1, first ? (metric === 'likes' ? first.totalLikes : metric === 'views' ? first.totalViews : first.followersNum) : 1);
  const myRankIndex = user ? top100.findIndex((c) => c.id === user.id) : -1;
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;
  const myEntry = myRankIndex >= 0 ? top100[myRankIndex] : null;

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
          {/* Top Navigation Bar + Compact Hero Title */}
          <header className="safe-pt pt-1">
            <div className="relative flex items-start justify-center">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                aria-label="Back to Explore"
                className="absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.14] bg-black/55 text-white backdrop-blur-md transition-transform hover:bg-white/10 active:scale-95"
              >
                <ArrowLeft className="h-4.5 w-4.5" strokeWidth={2.1} />
              </button>

              <div className="flex flex-col items-center text-center">
                <div className="relative mb-0.5 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[118px] w-[118px] rounded-full opacity-60 blur-2xl"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,196,68,0.65) 0%, rgba(255,122,26,0.22) 55%, transparent 78%)',
                    }}
                  />
                  <img
                    src="/images/plazza-hall-of-fame-emblem.png"
                    alt="PLAZZA Hall of Fame 100 Emblem"
                    className="relative z-10 h-[120px] w-[120px] object-contain drop-shadow-[0_6px_24px_rgba(255,180,45,0.55)] sm:h-[140px] sm:w-[140px]"
                  />
                </div>
                <h1 className="font-display bg-gradient-to-b from-white via-[#FFF4DF] to-[#FF9F50] bg-clip-text text-[27px] font-extrabold leading-tight tracking-[-0.025em] text-transparent sm:text-[34px]">
                  PLAZZA Hall of Fame
                </h1>
                <p className="mt-0.5 text-[12px] text-[#B8B8C4]">
                  The top 100 most iconic creators on PLAZZA Music
                </p>
              </div>
            </div>
          </header>

          {/* Metric Switcher Pill */}
          <div className="mx-auto mt-3.5 grid max-w-[340px] grid-cols-3 gap-1 rounded-full border border-white/[0.12] bg-[#121216]/85 p-1 backdrop-blur-xl">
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
            className="relative mt-4 px-1 pb-2 pt-2"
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

                {/* 3rd Place Bronze 3D Pedestal */}
                <div className="w-full">
                  {/* Angled 3D top cap */}
                  <div
                    className="mx-[3px] h-[10px] rounded-t-[10px] border-x border-t border-[#F4B684]/55"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(246,184,132,0.5) 0%, rgba(190,108,52,0.28) 100%)',
                    }}
                  />
                  <div
                    className="relative flex h-[92px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[6px] border border-b-0 border-[#E59B65]/45 px-2 pb-3 pt-2.5 shadow-[0_-10px_30px_rgba(205,127,74,0.22),inset_0_1px_0_rgba(255,214,178,0.4)] sm:h-[106px]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(214,132,74,0.38) 0%, rgba(124,66,30,0.24) 48%, rgba(15,11,9,0.96) 100%)',
                    }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-1/4 w-[24%] bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F5BD8F]">
                      3rd
                    </span>
                    <span className="font-display select-none text-[38px] font-black leading-none text-[#F2B382]/35 drop-shadow-[0_2px_10px_rgba(205,127,74,0.35)] sm:text-[44px]">
                      3
                    </span>
                  </div>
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

                {/* 1st Place Tallest Gold 3D Pedestal */}
                <div className="w-full">
                  {/* Angled 3D top cap */}
                  <div
                    className="mx-[3px] h-[12px] rounded-t-[12px] border-x border-t border-amber-200/75"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,226,130,0.68) 0%, rgba(255,154,42,0.36) 100%)',
                    }}
                  />
                  <div
                    className="relative flex h-[142px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[6px] border border-b-0 border-amber-300/65 px-2 pb-3.5 pt-3 shadow-[0_-16px_48px_rgba(255,180,45,0.34),inset_0_1px_0_rgba(255,244,200,0.55)] sm:h-[158px]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,204,76,0.46) 0%, rgba(255,122,26,0.3) 44%, rgba(18,12,7,0.97) 100%)',
                    }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-1/4 w-[26%] bg-gradient-to-r from-transparent via-amber-100/[0.13] to-transparent" />
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-black uppercase tracking-[0.2em] text-amber-100">
                      1st
                    </span>
                    <span className="font-display select-none text-[56px] font-black leading-none text-amber-200/40 drop-shadow-[0_4px_16px_rgba(255,184,48,0.45)] sm:text-[64px]">
                      1
                    </span>
                  </div>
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

                {/* 2nd Place Silver 3D Pedestal */}
                <div className="w-full">
                  {/* Angled 3D top cap */}
                  <div
                    className="mx-[3px] h-[11px] rounded-t-[11px] border-x border-t border-white/60"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(241,245,249,0.52) 0%, rgba(148,163,184,0.26) 100%)',
                    }}
                  />
                  <div
                    className="relative flex h-[114px] w-full flex-col items-center justify-between overflow-hidden rounded-t-[6px] border border-b-0 border-slate-200/45 px-2 pb-3 pt-2.5 shadow-[0_-12px_34px_rgba(203,213,225,0.22),inset_0_1px_0_rgba(255,255,255,0.45)] sm:h-[128px]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(226,232,240,0.34) 0%, rgba(148,163,184,0.2) 46%, rgba(13,15,20,0.96) 100%)',
                    }}
                  >
                    <div className="pointer-events-none absolute inset-y-0 left-1/4 w-[24%] bg-gradient-to-r from-transparent via-white/[0.1] to-transparent" />
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-100">
                      2nd
                    </span>
                    <span className="font-display select-none text-[44px] font-black leading-none text-slate-100/35 drop-shadow-[0_2px_10px_rgba(203,213,225,0.3)] sm:text-[50px]">
                      2
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Pedestal Stage Plinth Base */}
            <div className="relative h-2.5 w-full overflow-hidden rounded-b-xl border-x border-b border-white/[0.1] bg-gradient-to-b from-[#1A1714] to-[#0A0A0D]">
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
            </div>
          </section>

          {/* Signed-in Creator's Live Rank Banner */}
          {myRank !== null && myEntry && (
            <button
              type="button"
              onClick={() => handleOpenCreator(myEntry.id)}
              className="mt-4 flex w-full items-center justify-between rounded-[16px] border border-[#FF7A1A]/35 bg-gradient-to-r from-[#2A1407]/90 via-[#19110D]/90 to-[#121216]/90 px-3.5 py-2.5 text-left shadow-[0_8px_24px_rgba(255,107,26,0.14)] transition-transform active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 min-w-[34px] items-center justify-center rounded-full bg-gradient-to-r from-[#FF8A2B] to-[#F25C05] px-2 text-[11.5px] font-extrabold tabular-nums text-white shadow-[0_0_12px_rgba(255,107,26,0.45)]">
                  #{myRank}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-bold text-white">
                    Your Hall of Fame Rank
                  </p>
                  <p className="truncate text-[11px] text-[#C8C8D2]">
                    {formatCompact(getMetricValue(myEntry))} {getMetricLabel()}{' '}
                    · {myEntry.postCount}{' '}
                    {myEntry.postCount === 1 ? 'video' : 'videos'}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11.5px] font-semibold text-[#FF9947]">
                View →
              </span>
            </button>
          )}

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
                  const isTop10 = rank <= 10;
                  const score = getMetricValue(account);
                  const pct = Math.max(4, Math.min(100, Math.round((score / topScore) * 100)));
                  const isFollowed = hasInteraction(
                    'artist',
                    account.id,
                    'follow',
                  );

                  return (
                    <div
                      key={account.id}
                      onClick={() => handleOpenCreator(account.id)}
                      className={`flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors hover:bg-white/[0.03] active:bg-white/[0.05] ${
                        isOwn ? 'bg-[#FF7A1A]/[0.06]' : ''
                      }`}
                    >
                      <span
                        className={`flex h-7 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${
                          isTop10
                            ? 'border border-[#FF7A1A]/35 bg-[#FF7A1A]/12 text-[#FFA45C]'
                            : 'text-[#9A9AA4]'
                        }`}
                      >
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
                            {formatCompact(score)} {getMetricLabel()}
                          </span>
                          {' · '}
                          {account.postCount}{' '}
                          {account.postCount === 1 ? 'video' : 'videos'}
                        </p>
                        <div className="mt-1.5 h-[3px] w-full max-w-[140px] overflow-hidden rounded-full bg-white/[0.07]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#FF7A1A] to-amber-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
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
