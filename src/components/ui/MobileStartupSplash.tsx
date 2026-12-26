import { useEffect, useState } from 'react';

interface MobileStartupSplashProps {
  onComplete: () => void;
}

export function MobileStartupSplash({ onComplete }: MobileStartupSplashProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitTimer = window.setTimeout(
      () => setIsExiting(true),
      reducedMotion ? 600 : 1800,
    );
    const doneTimer = window.setTimeout(
      onComplete,
      reducedMotion ? 900 : 2180,
    );

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      aria-hidden="true"
      className={`plazza-splash-overlay fixed inset-0 z-[120] flex select-none flex-col items-center justify-center overflow-hidden bg-[#000000] ${
        isExiting ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      {/* Bottom curved horizon transition arc (appears around 1.66s) */}
      <div
        className="plazza-splash-horizon pointer-events-none absolute -bottom-[155px] left-1/2 z-10 h-[280px] w-[145vw] max-w-[680px] rounded-[50%]"
        style={{
          background:
            'radial-gradient(ellipse 68% 55% at 50% 0%, rgba(255, 130, 46, 0.34) 0%, rgba(229, 82, 8, 0.16) 40%, rgba(0, 0, 0, 0.96) 76%)',
          boxShadow:
            '0 -1px 0 rgba(255, 152, 74, 0.62), 0 -10px 42px rgba(255, 107, 26, 0.42), 0 -36px 90px rgba(229, 82, 8, 0.2)',
        }}
      />

      {/* Centered logo stage */}
      <div className="plazza-splash-stage relative flex flex-col items-center justify-center -mt-4">
        {/* Icon + 3D tilted orbital light trail stack */}
        <div className="relative flex h-[220px] w-[310px] items-center justify-center">
          {/* Ambient radial orange aura behind icon */}
          <div
            className="plazza-splash-aura pointer-events-none absolute z-0 h-[250px] w-[250px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 118, 32, 0.32) 0%, rgba(229, 82, 8, 0.14) 38%, rgba(0, 0, 0, 0) 72%)',
            }}
          />

          {/* Subtle warm floor reflection directly beneath note head */}
          <div
            className="plazza-splash-aura pointer-events-none absolute bottom-[44px] left-1/2 z-0 h-[26px] w-[112px] -translate-x-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 122, 26, 0.36) 0%, rgba(255, 107, 26, 0.08) 55%, rgba(0, 0, 0, 0) 80%)',
            }}
          />

          {/* Back half of tilted orbital ellipse (behind icon) */}
          <svg
            viewBox="0 0 310 220"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient
                id="plazzaOrbitBackGrad"
                x1="0%"
                y1="50%"
                x2="100%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0" />
                <stop offset="35%" stopColor="#FF822E" stopOpacity="0.65" />
                <stop offset="70%" stopColor="#FFD2A3" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0" />
              </linearGradient>
              <clipPath id="plazzaOrbitBackClip">
                <rect x="0" y="0" width="310" height="110" />
              </clipPath>
            </defs>
            <g transform="rotate(-22 155 110)" clipPath="url(#plazzaOrbitBackClip)">
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="#FF822E"
                strokeWidth="0.9"
                className="plazza-splash-orbit-track"
              />
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="#FF6B1A"
                strokeWidth="5"
                strokeLinecap="round"
                className="plazza-splash-orbit-glow"
              />
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="url(#plazzaOrbitBackGrad)"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="plazza-splash-orbit-draw"
              />
            </g>
          </svg>

          {/* Exact PLAZZA music-note icon */}
          <div className="plazza-splash-icon relative z-20 flex items-center justify-center">
            <img
              src="/images/plazza-icon.png"
              alt=""
              draggable={false}
              className="h-[112px] w-[112px] object-contain [filter:drop-shadow(0_0_22px_rgba(255,107,26,0.52))]"
            />
          </div>

          {/* Front half of tilted orbital ellipse (sweeps in front of icon) */}
          <svg
            viewBox="0 0 310 220"
            className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient
                id="plazzaOrbitFrontGrad"
                x1="0%"
                y1="50%"
                x2="100%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0" />
                <stop offset="30%" stopColor="#FF822E" stopOpacity="0.82" />
                <stop offset="68%" stopColor="#FFE1BF" stopOpacity="1" />
                <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0" />
              </linearGradient>
              <clipPath id="plazzaOrbitFrontClip">
                <rect x="0" y="110" width="310" height="110" />
              </clipPath>
            </defs>
            <g transform="rotate(-22 155 110)" clipPath="url(#plazzaOrbitFrontClip)">
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="#FF822E"
                strokeWidth="0.9"
                className="plazza-splash-orbit-track"
              />
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="#FF6B1A"
                strokeWidth="6.5"
                strokeLinecap="round"
                className="plazza-splash-orbit-glow"
              />
              <ellipse
                cx="155"
                cy="110"
                rx="132"
                ry="48"
                stroke="url(#plazzaOrbitFrontGrad)"
                strokeWidth="2.1"
                strokeLinecap="round"
                className="plazza-splash-orbit-draw"
              />
            </g>
          </svg>
        </div>

        {/* Exact PLAZZA / MUSIC stacked wordmark reveal */}
        <div className="relative z-20 -mt-5 aspect-[810/230] w-[186px]">
          {/* Subtle orange glow behind MUSIC row */}
          <div
            className="plazza-splash-music pointer-events-none absolute inset-x-3 bottom-[10%] h-[34%] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 107, 26, 0.24) 0%, rgba(255, 107, 26, 0) 75%)',
            }}
          />

          {/* Top row: exact PLAZZA wordmark */}
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-splash-plazza absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(0%_0%_42%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.25)]"
          />

          {/* Bottom row: exact spaced orange MUSIC lettering */}
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-splash-music absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(58%_0%_11%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.25)]"
          />
        </div>
      </div>
    </div>
  );
}
