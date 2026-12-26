import { useEffect, useRef, useState } from 'react';

interface MobileStartupSplashProps {
  onComplete: () => void;
}

type Pt = readonly [number, number];

const SAMPLE_COUNT = 96;
const VIEW_W = 393;
const VIEW_H = 260;
const MID_Y = VIEW_H / 2; // 130
const ICON_X = 138.5;
const ICON_Y = 72;
const ICON_SIZE = 116;

// Exact contour control points traced from /images/plazza-icon.png (512×512)
const PRIMARY_CONTROL_PTS: readonly Pt[] = [
  [0.08, 0.71],
  [0.14, 0.79],
  [0.25, 0.8],
  [0.35, 0.72],
  [0.375, 0.56],
  [0.39, 0.34],
  [0.405, 0.12],
  [0.56, 0.115],
  [0.75, 0.135],
  [0.885, 0.215],
  [0.915, 0.33],
  [0.86, 0.445],
  [0.72, 0.525],
  [0.54, 0.545],
  [0.42, 0.54],
];

const SECONDARY_CONTROL_PTS: readonly Pt[] = [
  [0.085, 0.7],
  [0.13, 0.6],
  [0.25, 0.57],
  [0.355, 0.62],
  [0.385, 0.36],
  [0.415, 0.135],
  [0.58, 0.22],
  [0.78, 0.3],
  [0.895, 0.375],
];

function catmullRomSample(pts: readonly Pt[], samplesPerSeg = 14): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s += 1) {
      const t = s / samplesPerSeg;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

function buildTargetPath(controlPts: readonly Pt[], count: number): Pt[] {
  const dense = catmullRomSample(controlPts, 16);
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 1; i < dense.length; i += 1) {
    const dx = dense[i][0] - dense[i - 1][0];
    const dy = dense[i][1] - dense[i - 1][1];
    total += Math.hypot(dx, dy);
    cumLen.push(total);
  }

  const resampled: Pt[] = [];
  let cursor = 0;
  for (let i = 0; i < count; i += 1) {
    const target = (i / (count - 1)) * total;
    while (cursor < cumLen.length - 2 && cumLen[cursor + 1] < target) {
      cursor += 1;
    }
    const segStart = cumLen[cursor];
    const segEnd = cumLen[cursor + 1];
    const frac = segEnd > segStart ? (target - segStart) / (segEnd - segStart) : 0;
    const nx = dense[cursor][0] + (dense[cursor + 1][0] - dense[cursor][0]) * frac;
    const ny = dense[cursor][1] + (dense[cursor + 1][1] - dense[cursor][1]) * frac;
    resampled.push([ICON_X + nx * ICON_SIZE, ICON_Y + ny * ICON_SIZE]);
  }
  return resampled;
}

const TARGET_PRIMARY = buildTargetPath(PRIMARY_CONTROL_PTS, SAMPLE_COUNT);
const TARGET_SECONDARY = buildTargetPath(SECONDARY_CONTROL_PTS, SAMPLE_COUNT);

// Precompute subtle soft peak energy rays for peak pulse beat (0.55s–0.85s)
const PEAK_RAY_X = [142, 162, 179, 196.5, 214, 232, 251] as const;
const PEAK_RAY_SCALE = [0.46, 0.72, 0.88, 1, 0.84, 0.68, 0.44] as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const u = 1 - t;
  return 1 - u * u * u;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function buildSvgPath(xs: Float32Array, ys: Float32Array): string {
  const n = xs.length;
  let d = `M${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 1; i < n - 1; i += 1) {
    const mx = ((xs[i] + xs[i + 1]) * 0.5).toFixed(2);
    const my = ((ys[i] + ys[i + 1]) * 0.5).toFixed(2);
    d += ` Q${xs[i].toFixed(2)} ${ys[i].toFixed(2)} ${mx} ${my}`;
  }
  d += ` L${xs[n - 1].toFixed(2)} ${ys[n - 1].toFixed(2)}`;
  return d;
}

function buildStaticPath(pts: readonly Pt[]): string {
  const xs = new Float32Array(pts.length);
  const ys = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i += 1) {
    xs[i] = pts[i][0];
    ys[i] = pts[i][1];
  }
  return buildSvgPath(xs, ys);
}

const STATIC_PRIMARY_D = buildStaticPath(TARGET_PRIMARY);
const STATIC_SECONDARY_D = buildStaticPath(TARGET_SECONDARY);

export function MobileStartupSplash({ onComplete }: MobileStartupSplashProps) {
  const [isExiting, setIsExiting] = useState(false);

  const primaryGlowRef = useRef<SVGPathElement | null>(null);
  const primaryCoreRef = useRef<SVGPathElement | null>(null);
  const secondaryGlowRef = useRef<SVGPathElement | null>(null);
  const secondaryCoreRef = useRef<SVGPathElement | null>(null);
  const peakRaysRef = useRef<SVGGElement | null>(null);
  const centerSparkRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitTimer = window.setTimeout(
      () => setIsExiting(true),
      reducedMotion ? 600 : 2240,
    );
    const doneTimer = window.setTimeout(
      onComplete,
      reducedMotion ? 900 : 2500,
    );

    if (reducedMotion) {
      return () => {
        window.clearTimeout(exitTimer);
        window.clearTimeout(doneTimer);
      };
    }

    const pXs = new Float32Array(SAMPLE_COUNT);
    const pYs = new Float32Array(SAMPLE_COUNT);
    const sXs = new Float32Array(SAMPLE_COUNT);
    const sYs = new Float32Array(SAMPLE_COUNT);

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const elapsed = now - start;
      const sec = elapsed / 1000;

      if (elapsed >= 1560) {
        if (primaryGlowRef.current) primaryGlowRef.current.setAttribute('opacity', '0');
        if (primaryCoreRef.current) primaryCoreRef.current.setAttribute('opacity', '0');
        if (secondaryGlowRef.current) secondaryGlowRef.current.setAttribute('opacity', '0');
        if (secondaryCoreRef.current) secondaryCoreRef.current.setAttribute('opacity', '0');
        if (peakRaysRef.current) peakRaysRef.current.setAttribute('opacity', '0');
        if (centerSparkRef.current) centerSparkRef.current.setAttribute('opacity', '0');
        return;
      }

      // 1. Line expansion (0.30s – 0.48s) after pure black opening (0.0s – 0.30s)
      const appearT = clamp01((sec - 0.3) / 0.18);
      const halfSpan = easeOutCubic(appearT) * (VIEW_W * 0.5);
      const lineOpacity = clamp01((sec - 0.3) / 0.08);

      // 2. Waveform build & pulsing (0.44s – 0.88s)
      const buildT = easeOutCubic(clamp01((sec - 0.44) / 0.32));
      const peakRise = Math.sin(clamp01((sec - 0.56) / 0.34) * Math.PI);
      const baseAmp =
        appearT * 2.5 + buildT * 33.5 + peakRise * peakRise * 32;

      // 3. Morph smoothly into exact logo contour (0.80s – 1.44s)
      const morphRaw = clamp01((sec - 0.8) / 0.64);
      const morph = easeInOutCubic(morphRaw);

      // 4. Dissolve SVG wireframe strokes cleanly into exact transparent icon (1.28s – 1.54s)
      const strokeFadeOut = 1 - easeInOutCubic(clamp01((sec - 1.28) / 0.26));
      const primaryOp = lineOpacity * strokeFadeOut;

      const secondaryIn = easeOutCubic(clamp01((sec - 0.46) / 0.22));
      const secondaryPeak = 0.28 + secondaryIn * 0.42 + peakRise * 0.26;
      const secondaryOp = secondaryPeak * strokeFadeOut;

      const phase = sec * 13.5;

      for (let i = 0; i < SAMPLE_COUNT; i += 1) {
        const u = i / (SAMPLE_COUNT - 1);
        const wx = VIEW_W * 0.5 + (u - 0.5) * 2 * halfSpan;
        const dist = (u - 0.5) / 0.22;
        const env = Math.exp(-dist * dist);

        // Fluid multi-harmonic organic wave (never rigid equaliser bars)
        const wave1 =
          Math.sin(u * Math.PI * 10.5 - phase) * 0.72 +
          Math.sin(u * Math.PI * 17.0 - phase * 1.28 + 0.9) * 0.28 +
          Math.cos(u * Math.PI * 5.0 + phase * 0.55) * 0.16;
        const wy1 = MID_Y + wave1 * baseAmp * env;

        const wave2 =
          Math.sin(u * Math.PI * 13.5 - phase * 1.15 + 1.4) * 0.68 +
          Math.sin(u * Math.PI * 7.5 + phase * 0.72) * 0.32;
        const wy2 = MID_Y + wave2 * baseAmp * 0.74 * env;

        // Slight inward wave lead so outer tails trail gracefully into the note
        const edgeWeight = Math.abs(u - 0.5) * 2;
        const localMorph = easeInOutCubic(
          clamp01((morphRaw - edgeWeight * 0.07) / 0.93),
        );
        const tailRipple =
          Math.sin(u * Math.PI * 12 - phase * 1.1) *
          (1 - morph) *
          morph *
          5.5 *
          edgeWeight;

        const [tx1, ty1] = TARGET_PRIMARY[i];
        pXs[i] = wx + (tx1 - wx) * localMorph;
        pYs[i] = wy1 + (ty1 - wy1) * localMorph + tailRipple;

        const [tx2, ty2] = TARGET_SECONDARY[i];
        sXs[i] = wx + (tx2 - wx) * localMorph;
        sYs[i] = wy2 + (ty2 - wy2) * localMorph - tailRipple * 0.6;
      }

      const dPrimary = buildSvgPath(pXs, pYs);
      const dSecondary = buildSvgPath(sXs, sYs);

      if (primaryGlowRef.current) {
        primaryGlowRef.current.setAttribute('d', dPrimary);
        primaryGlowRef.current.setAttribute('opacity', (primaryOp * 0.68).toFixed(3));
      }
      if (primaryCoreRef.current) {
        primaryCoreRef.current.setAttribute('d', dPrimary);
        primaryCoreRef.current.setAttribute('opacity', primaryOp.toFixed(3));
      }
      if (secondaryGlowRef.current) {
        secondaryGlowRef.current.setAttribute('d', dSecondary);
        secondaryGlowRef.current.setAttribute(
          'opacity',
          (secondaryOp * 0.45).toFixed(3),
        );
      }
      if (secondaryCoreRef.current) {
        secondaryCoreRef.current.setAttribute('d', dSecondary);
        secondaryCoreRef.current.setAttribute(
          'opacity',
          (secondaryOp * 0.72).toFixed(3),
        );
      }

      // Luminous center spark during initial horizontal line expansion (0.30s – 0.52s)
      if (centerSparkRef.current) {
        const sparkIn = clamp01((sec - 0.3) / 0.08);
        const sparkOut = 1 - clamp01((sec - 0.42) / 0.14);
        const sparkOp = sparkIn * sparkOut;
        centerSparkRef.current.setAttribute('opacity', sparkOp.toFixed(3));
        centerSparkRef.current.setAttribute('r', (3 + sparkIn * 4.5).toFixed(2));
      }

      // Subtle vertical energy glow lines during peak pulse (0.58s – 0.88s)
      if (peakRaysRef.current) {
        const rayEnv = Math.sin(clamp01((sec - 0.58) / 0.3) * Math.PI);
        peakRaysRef.current.setAttribute(
          'opacity',
          (rayEnv * rayEnv * 0.42).toFixed(3),
        );
        peakRaysRef.current.setAttribute(
          'transform',
          `translate(0 ${MID_Y}) scale(1 ${(0.55 + rayEnv * 0.65).toFixed(3)}) translate(0 ${-MID_Y})`,
        );
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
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
      {/* Bottom curved waveform horizon arc for seamless home transition (1.58s–2.08s) */}
      <div
        className="plazza-splash-horizon pointer-events-none absolute -bottom-[162px] left-1/2 z-10 h-[280px] w-[148vw] max-w-[680px] rounded-[50%]"
        style={{
          background:
            'radial-gradient(ellipse 68% 55% at 50% 0%, rgba(255, 130, 46, 0.34) 0%, rgba(229, 82, 8, 0.16) 42%, rgba(0, 0, 0, 0.96) 76%)',
          boxShadow:
            '0 -1px 0 rgba(255, 168, 92, 0.68), 0 -10px 40px rgba(255, 107, 26, 0.44), 0 -34px 86px rgba(229, 82, 8, 0.2)',
        }}
      />

      {/* Centered soundwave-to-logo stage */}
      <div className="plazza-splash-stage relative -mt-3 flex w-full flex-col items-center justify-center">
        {/* Shared responsive stage: SVG waveform and exact icon share 393×260 coordinate space */}
        <div className="relative aspect-[393/260] w-full max-w-[393px]">
          {/* Soft atmospheric orange glow behind waveform & note */}
          <div
            className="plazza-splash-aura pointer-events-none absolute left-1/2 top-1/2 z-0 h-[250px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 118, 32, 0.32) 0%, rgba(229, 82, 8, 0.13) 40%, rgba(0, 0, 0, 0) 74%)',
            }}
          />

          {/* Subtle warm metallic floor reflection below note head */}
          <div
            className="plazza-splash-logo-reveal pointer-events-none absolute bottom-[52px] left-1/2 z-0 h-[24px] w-[112px] -translate-x-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 122, 26, 0.34) 0%, rgba(255, 107, 26, 0.08) 55%, rgba(0, 0, 0, 0) 80%)',
            }}
          />

          {/* Exact PLAZZA music-note icon floating directly on pure black (zero container box) */}
          <div className="plazza-splash-logo-reveal absolute left-[35.24%] top-[27.69%] z-20 h-[44.62%] w-[29.52%] bg-transparent">
            <img
              src="/images/plazza-icon.png"
              alt=""
              draggable={false}
              className="h-full w-full object-contain [filter:drop-shadow(0_0_22px_rgba(255,107,26,0.52))]"
            />

            {/* Alpha-locked metallic orange specular pulse (zero rectangular mask container) */}
            <img
              src="/images/plazza-icon.png"
              alt=""
              draggable={false}
              className="plazza-splash-metallic-pulse pointer-events-none absolute inset-0 h-full w-full object-contain mix-blend-screen [filter:brightness(1.45)_saturate(1.2)]"
            />
          </div>

          {/* Fluid audio-reactive SVG waveform that morphs into the exact icon silhouette */}
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="plazza-splash-wave-svg pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient
                id="plazzaWaveCoreGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0.15" />
                <stop offset="28%" stopColor="#FF822E" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#FFE9CC" stopOpacity="1" />
                <stop offset="72%" stopColor="#FF822E" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0.15" />
              </linearGradient>
              <linearGradient
                id="plazzaWaveGlowGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#E55208" stopOpacity="0" />
                <stop offset="24%" stopColor="#FF6B1A" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#FF9B4A" stopOpacity="1" />
                <stop offset="76%" stopColor="#FF6B1A" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#E55208" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id="plazzaPeakRayGrad"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0" />
                <stop offset="50%" stopColor="#FF9A4D" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="plazzaSparkGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF6E8" stopOpacity="1" />
                <stop offset="40%" stopColor="#FF9E4F" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0" />
              </radialGradient>
              <linearGradient
                id="plazzaMetallicStreakGrad"
                x1="0%"
                y1="100%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#FFA95C" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFF6E8" stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Subtle vertical energy rays at peak pulse */}
            <g ref={peakRaysRef} opacity="0">
              {PEAK_RAY_X.map((x, idx) => {
                const h = 64 * PEAK_RAY_SCALE[idx];
                return (
                  <line
                    key={x}
                    x1={x}
                    y1={MID_Y - h}
                    x2={x}
                    y2={MID_Y + h}
                    stroke="url(#plazzaPeakRayGrad)"
                    strokeWidth={idx === 3 ? '2.2' : '1.4'}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Secondary harmonic filament */}
            <path
              ref={secondaryGlowRef}
              stroke="#FF6B1A"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />
            <path
              ref={secondaryCoreRef}
              stroke="#FF9A4D"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />

            {/* Primary glowing orange waveform -> exact logo contour */}
            <path
              ref={primaryGlowRef}
              stroke="url(#plazzaWaveGlowGrad)"
              strokeWidth="6.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />
            <path
              ref={primaryCoreRef}
              stroke="url(#plazzaWaveCoreGrad)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            />

            {/* Initial hot luminous center point as waveform emerges */}
            <circle
              ref={centerSparkRef}
              cx={VIEW_W * 0.5}
              cy={MID_Y}
              r="3"
              fill="url(#plazzaSparkGrad)"
              opacity="0"
            />

            {/* Contour-locked metallic reflection ribbons traveling across the note (1.5s – 1.9s) */}
            <path
              d={STATIC_PRIMARY_D}
              pathLength={100}
              stroke="#FF6B1A"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-splash-metallic-streak-soft mix-blend-screen"
            />
            <path
              d={STATIC_PRIMARY_D}
              pathLength={100}
              stroke="url(#plazzaMetallicStreakGrad)"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-splash-metallic-streak mix-blend-screen"
            />
            <path
              d={STATIC_SECONDARY_D}
              pathLength={100}
              stroke="url(#plazzaMetallicStreakGrad)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="plazza-splash-metallic-streak-soft mix-blend-screen"
            />
          </svg>
        </div>

        {/* Exact PLAZZA / MUSIC stacked wordmark reveal */}
        <div className="relative z-20 -mt-[62px] aspect-[810/230] w-[186px] mix-blend-screen">
          {/* Subtle warm red-orange underglow behind MUSIC row */}
          <div
            className="plazza-splash-music pointer-events-none absolute inset-x-3 bottom-[10%] h-[34%] rounded-full"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255, 88, 26, 0.24) 0%, rgba(255, 88, 26, 0) 75%)',
            }}
          />

          {/* Top row: exact PLAZZA wordmark */}
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-splash-plazza absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(0%_0%_42%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.15)]"
          />

          {/* Bottom row: exact spaced MUSIC lettering */}
          <img
            src="/images/plazza-text.jpg"
            alt=""
            draggable={false}
            className="plazza-splash-music absolute inset-0 h-full w-full object-contain mix-blend-screen [clip-path:inset(58%_0%_11%_0%)] [filter:brightness(0.88)_contrast(2.15)_saturate(1.15)]"
          />
        </div>
      </div>
    </div>
  );
}
