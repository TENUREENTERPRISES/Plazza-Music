import { useEffect, useState } from 'react';

interface MobileStartupSplashProps {
  onComplete: () => void;
}

type Pt = readonly [number, number];

// Normalized 0..100 contour points traced from /images/plazza-icon.png (512×512)
const PRIMARY_NOTE_PATH: readonly Pt[] = [
  [8, 71],
  [14, 79],
  [25, 80],
  [35, 72],
  [37.5, 56],
  [39, 34],
  [40.5, 12],
  [56, 11.5],
  [75, 13.5],
  [88.5, 21.5],
  [91.5, 33],
  [86, 44.5],
  [72, 52.5],
  [54, 54.5],
  [42, 54],
];

const SECONDARY_NOTE_PATH: readonly Pt[] = [
  [8.5, 70],
  [13, 60],
  [25, 57],
  [35.5, 62],
  [38.5, 36],
  [41.5, 13.5],
  [58, 22],
  [78, 30],
  [89.5, 37.5],
];

function smoothPath(pts: readonly Pt[]): string {
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = ((pts[i][0] + pts[i + 1][0]) * 0.5).toFixed(2);
    const my = ((pts[i][1] + pts[i + 1][1]) * 0.5).toFixed(2);
    d += ` Q${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
  return d;
}

const NOTE_PRIMARY_D = smoothPath(PRIMARY_NOTE_PATH);
const NOTE_SECONDARY_D = smoothPath(SECONDARY_NOTE_PATH);

export function MobileStartupSplash({ onComplete }: MobileStartupSplashProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitTimer = window.setTimeout(
      () => setIsExiting(true),
      reducedMotion ? 650 : 3200,
    );
    const doneTimer = window.setTimeout(
      onComplete,
      reducedMotion ? 900 : 3500,
    );

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className={`plazza-launch-overlay fixed inset-0 z-[120] flex select-none flex-col items-center justify-center overflow-hidden bg-[#000000] ${
        isExiting ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Layer 2: Centered Horizontal Brand Lockup (P | PLAZZA MUSIC) */}
      <div className="plazza-launch-stage relative z-20 flex w-[288px] items-center justify-center gap-4">
        {/* Layer 1: Subtle central ambient orange glow inside shared stacking context for seamless blend */}
        <div
          className="plazza-launch-ambient pointer-events-none absolute left-1/2 top-1/2 z-0 h-[340px] w-[340px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 112, 26, 0.24) 0%, rgba(229, 82, 8, 0.09) 42%, rgba(0, 0, 0, 0) 74%)',
          }}
        />

        {/* Left Slot: Metallic orange music-note P (starts hero-centered, glides left at 1.3s) */}
        <div className="plazza-launch-icon-track relative z-10 h-[72px] w-[72px] shrink-0 bg-transparent">
          {/* Soft circular orange halo directly behind the note */}
          <div
            className="plazza-launch-halo pointer-events-none absolute left-1/2 top-1/2 z-0 h-[132px] w-[132px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 116, 28, 0.42) 0%, rgba(229, 82, 8, 0.16) 40%, rgba(0, 0, 0, 0) 74%)',
            }}
          />

          {/* Exact transparent PLAZZA music-note P floating directly on pure black */}
          <img
            src="/images/plazza-icon.png"
            alt=""
            draggable={false}
            className="relative z-10 h-full w-full bg-transparent object-contain [filter:drop-shadow(0_0_20px_rgba(255,107,26,0.56))]"
          />

          {/* Alpha-locked metallic reflection pulse (zero square container/mask) */}
          <img
            src="/images/plazza-icon.png"
            alt=""
            draggable={false}
            className="plazza-launch-reflect-pulse pointer-events-none absolute inset-0 z-20 h-full w-full object-contain mix-blend-screen [filter:brightness(1.42)_saturate(1.18)]"
          />

          {/* Contour-locked reflective highlight ribbons traveling across the note (0.72s–1.28s) */}
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient
                id="plazzaLaunchReflectGrad"
                x1="0%"
                y1="100%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0.18" />
                <stop offset="52%" stopColor="#FFB06A" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFF6E8" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path
              d={NOTE_PRIMARY_D}
              pathLength={100}
              stroke="#FF6B1A"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-launch-reflect-streak-soft mix-blend-screen"
            />
            <path
              d={NOTE_PRIMARY_D}
              pathLength={100}
              stroke="url(#plazzaLaunchReflectGrad)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-launch-reflect-streak mix-blend-screen"
            />
            <path
              d={NOTE_SECONDARY_D}
              pathLength={100}
              stroke="url(#plazzaLaunchReflectGrad)"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-launch-reflect-streak-soft mix-blend-screen"
            />
          </svg>
        </div>

        {/* Middle Slot: Thin vertical hairline divider */}
        <div
          aria-hidden="true"
          className="plazza-launch-divider relative z-10 h-[46px] w-[1px] shrink-0 bg-gradient-to-b from-white/10 via-white/45 to-white/10"
        />

        {/* Right Slot: Exact PLAZZA / MUSIC stacked wordmark (mix-blend-screen shares stacking context with ambient glow) */}
        <div className="relative z-10 aspect-[810/230] w-[182px] shrink-0 mix-blend-screen">
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-launch-plazza absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(0%_0%_42%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.15)]"
          />
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-launch-music absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(58%_0%_11%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.15)]"
          />
        </div>
      </div>

      {/* Layer 3: Signature diagonal orange light sweep across lower screen (2.00s–2.80s) */}
      <div className="pointer-events-none absolute inset-x-0 top-[54%] z-10 h-[210px]">
        {/* Atmospheric warm reflection bloom near the lower-right rim */}
        <div
          className="plazza-launch-sweep-bloom pointer-events-none absolute -right-12 top-[28px] h-[150px] w-[260px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 118, 28, 0.34) 0%, rgba(229, 82, 8, 0.14) 44%, rgba(0, 0, 0, 0) 76%)',
          }}
        />
        <svg
          viewBox="0 0 393 210"
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient
              id="plazzaLaunchSweepCoreGrad"
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0" />
              <stop offset="28%" stopColor="#FF6B1A" stopOpacity="0.65" />
              <stop offset="72%" stopColor="#FFA252" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#FFF0DC" stopOpacity="1" />
            </linearGradient>
            <linearGradient
              id="plazzaLaunchSweepGlowGrad"
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#E55208" stopOpacity="0" />
              <stop offset="32%" stopColor="#FF6B1A" stopOpacity="0.34" />
              <stop offset="82%" stopColor="#FF8833" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#FFB06A" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient
              id="plazzaLaunchSweepWashGrad"
              x1="0%"
              y1="100%"
              x2="100%"
              y2="0%"
            >
              <stop offset="0%" stopColor="#E55208" stopOpacity="0" />
              <stop offset="45%" stopColor="#FF6B1A" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          <path
            d="M -12 162 Q 218 128 408 58"
            pathLength={100}
            stroke="url(#plazzaLaunchSweepWashGrad)"
            strokeWidth="26"
            strokeLinecap="round"
            className="plazza-launch-sweep-glow"
          />
          <path
            d="M -12 162 Q 218 128 408 58"
            pathLength={100}
            stroke="url(#plazzaLaunchSweepGlowGrad)"
            strokeWidth="7"
            strokeLinecap="round"
            className="plazza-launch-sweep-glow mix-blend-screen"
          />
          <path
            d="M -12 162 Q 218 128 408 58"
            pathLength={100}
            stroke="url(#plazzaLaunchSweepCoreGrad)"
            strokeWidth="1.7"
            strokeLinecap="round"
            className="plazza-launch-sweep-line mix-blend-screen"
          />
        </svg>
      </div>
    </div>
  );
}
