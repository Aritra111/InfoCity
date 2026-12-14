'use client';

import React, { useEffect, useRef } from 'react';

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface Props {
  showCab?: boolean;
  backgroundUrl?: string;
}

export const ViceCabBackdrop: React.FC<Props> = ({
  showCab = true,
  backgroundUrl = '/images/environments/city_hero.jpg',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rx = (e.clientX / window.innerWidth - 0.5) * -14;
      const ry = (e.clientY / window.innerHeight - 0.5) * -10;
      el.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(1.06)`;
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const dropCount = Math.min(110, Math.max(48, Math.floor(width / 14)));
    const drops: Drop[] = Array.from({ length: dropCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 16 + Math.random() * 24,
      speed: 460 + Math.random() * 320,
      alpha: 0.08 + Math.random() * 0.18,
    }));

    const bokehDots = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.28 + Math.random() * 0.55),
      r: 2 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 10,
      vy: -4 - Math.random() * 10,
      color: i % 3 === 0 ? '#FF4D8D' : i % 3 === 1 ? '#00E5FF' : '#FACC15',
      alpha: 0.14 + Math.random() * 0.25,
    }));

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, width, height);

      // Ambient drifting neon embers
      for (const b of bokehDots) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < height * 0.15) b.y = height * 0.88;
        if (b.x < 0) b.x = width;
        if (b.x > width) b.x = 0;
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Diagonal rain streaks
      ctx.save();
      ctx.lineCap = 'round';
      for (const d of drops) {
        d.x -= 85 * dt;
        d.y += d.speed * dt;
        if (d.y > height + 30) {
          d.y = -30;
          d.x = Math.random() * (width + 120);
        }
        ctx.strokeStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + d.len);
        ctx.stroke();
      }
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#070913]" aria-hidden="true">
      {/* Parallax City Photo */}
      <div
        ref={layerRef}
        className="absolute -inset-6 bg-cover bg-center opacity-40 transition-[background-image] duration-700"
        style={{
          backgroundImage: `url(${backgroundUrl})`,
          filter: 'saturate(1.28) contrast(1.08)',
          transform: 'scale(1.06)',
        }}
      />

      {/* Vice Sunset-to-Midnight Gradient Overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16, 10, 34, 0.72) 0%, rgba(28, 12, 46, 0.52) 42%, rgba(7, 9, 19, 0.92) 86%, rgba(5, 7, 15, 0.98) 100%)',
        }}
      />

      {/* Neon Ambient Glows (Sunset Pink, Electric Cyan, Warm Gold) */}
      <div className="absolute -top-32 left-[-8%] w-[520px] h-[520px] rounded-full bg-[#FF4D8D]/20 blur-[130px]" />
      <div className="absolute -top-20 right-[-6%] w-[480px] h-[480px] rounded-full bg-[#00E5FF]/18 blur-[130px]" />
      <div className="absolute bottom-[-120px] left-[28%] w-[560px] h-[340px] rounded-full bg-[#A855F7]/20 blur-[130px]" />

      {/* Art Deco Skyline & Palm Tree Silhouettes */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-[28vh] sm:h-[46vh] opacity-40 sm:opacity-55"
      >
        <defs>
          <linearGradient id="neonStripePink" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FF4D8D" stopOpacity="0" />
            <stop offset="50%" stopColor="#FF4D8D" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#00E5FF" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="wetRoad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a0e1f" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#050711" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Distant Art Deco Towers with neon trim */}
        <rect x="1110" y="95" width="76" height="235" fill="#090c1a" />
        <line x1="1110" y1="115" x2="1186" y2="115" stroke="#00E5FF" strokeWidth="2.5" opacity="0.7" />
        <line x1="1110" y1="126" x2="1186" y2="126" stroke="#FF4D8D" strokeWidth="2" opacity="0.65" />
        <rect x="1205" y="135" width="95" height="195" fill="#070a16" />
        <line x1="1205" y1="150" x2="1300" y2="150" stroke="#A855F7" strokeWidth="2.5" opacity="0.7" />
        <rect x="115" y="120" width="84" height="210" fill="#080b18" />
        <line x1="115" y1="138" x2="199" y2="138" stroke="#FACC15" strokeWidth="2" opacity="0.55" />

        {/* Wet Boulevard Horizon */}
        <rect x="0" y="325" width="1440" height="95" fill="url(#wetRoad)" />
        <line x1="0" y1="326" x2="1440" y2="326" stroke="url(#neonStripePink)" strokeWidth="2" opacity="0.6" />
        {/* Dashed road markings */}
        <line
          x1="0"
          y1="376"
          x2="1440"
          y2="376"
          stroke="#FACC15"
          strokeWidth="2"
          strokeDasharray="34 28"
          opacity="0.28"
        />
      </svg>

      {/* Left Palm Silhouette */}
      <svg
        viewBox="0 0 260 400"
        className="palm-sway-left absolute bottom-[72px] sm:bottom-[85px] -left-6 sm:-left-8 w-[112px] sm:w-[270px] opacity-35 sm:opacity-70"
      >
        <path d="M40 400 Q62 240 108 110" stroke="#050711" strokeWidth="13" fill="none" strokeLinecap="round" />
        <g fill="#050711">
          <path d="M108 110 Q42 75 8 118 Q54 102 108 110 Z" />
          <path d="M108 110 Q60 42 22 52 Q68 72 108 110 Z" />
          <path d="M108 110 Q122 36 168 38 Q134 68 108 110 Z" />
          <path d="M108 110 Q176 62 228 96 Q172 88 108 110 Z" />
          <path d="M108 110 Q168 112 204 156 Q152 130 108 110 Z" />
          <path d="M108 110 Q74 132 48 180 Q82 146 108 110 Z" />
        </g>
      </svg>

      {/* Right Palm Silhouette */}
      <svg
        viewBox="0 0 260 400"
        className="palm-sway-right absolute bottom-[72px] sm:bottom-[85px] -right-6 sm:-right-8 w-[108px] sm:w-[260px] opacity-35 sm:opacity-70"
      >
        <path d="M220 400 Q196 245 148 118" stroke="#050711" strokeWidth="12" fill="none" strokeLinecap="round" />
        <g fill="#050711">
          <path d="M148 118 Q210 82 250 124 Q202 106 148 118 Z" />
          <path d="M148 118 Q195 46 238 56 Q190 78 148 118 Z" />
          <path d="M148 118 Q132 40 86 44 Q122 74 148 118 Z" />
          <path d="M148 118 Q80 72 30 104 Q88 94 148 118 Z" />
          <path d="M148 118 Q88 122 54 166 Q104 136 148 118 Z" />
        </g>
      </svg>

      {/* Animated Moving Cab #729 & Oncoming Traffic */}
      {showCab && (
        <div className="absolute bottom-0 left-0 right-0 h-[145px] overflow-hidden">
          {/* Far lane oncoming silhouette car */}
          <div className="oncoming-car-track absolute bottom-[62px] left-0 opacity-60">
            <svg width="160" height="54" viewBox="0 0 160 54">
              <defs>
                <linearGradient id="oncomingBeam" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#00E5FF" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon points="18,34 -95,18 -95,50 18,42" fill="url(#oncomingBeam)" />
              <path d="M22 36 L34 20 L86 18 L112 28 L138 30 L142 42 L18 42 Z" fill="#090e1f" stroke="#1e293b" strokeWidth="1" />
              <circle cx="42" cy="42" r="7" fill="#020617" stroke="#334155" strokeWidth="2" />
              <circle cx="114" cy="42" r="7" fill="#020617" stroke="#334155" strokeWidth="2" />
              <circle cx="20" cy="36" r="2.5" fill="#67e8f9" />
              <rect x="137" y="33" width="4" height="5" rx="1" fill="#FF3B5C" />
            </svg>
          </div>

          {/* Main Yellow-and-Black Cab #729 cruising left-to-right */}
          <div className="moving-cab-track absolute bottom-[12px] sm:bottom-[18px] left-0">
            <div className="moving-cab-body relative scale-[0.65] sm:scale-100 origin-bottom-left">
              {/* Wet Asphalt Reflection under Cab */}
              <div
                className="absolute -bottom-3 left-10 w-[235px] h-4 rounded-full blur-md opacity-60"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(255,59,92,0.55), rgba(250,204,21,0.55), rgba(250,204,21,0.2))',
                }}
              />
              <svg width="430" height="104" viewBox="0 0 430 104" className="overflow-visible">
                <defs>
                  <linearGradient id="cabHeadlight" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.62" />
                    <stop offset="45%" stopColor="#FACC15" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cabTaillight" x1="1" y1="0" x2="0" y2="0">
                    <stop offset="0%" stopColor="#FF3B5C" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#FF3B5C" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cabBodyYellow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FDE047" />
                    <stop offset="55%" stopColor="#FACC15" />
                    <stop offset="100%" stopColor="#CA8A04" />
                  </linearGradient>
                </defs>

                {/* Headlight cone */}
                <polygon points="274,60 440,36 440,94 274,73" fill="url(#cabHeadlight)" />
                {/* Tail light trail */}
                <polygon points="24,62 -65,55 -65,78 24,72" fill="url(#cabTaillight)" />

                {/* Taxi Roof Sign */}
                <rect x="116" y="21" width="44" height="13" rx="3" fill="#FEF08A" stroke="#0f172a" strokeWidth="1.5" />
                <text x="138" y="30.5" textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="900" fontFamily="monospace">
                  729
                </text>

                {/* Main Sedan Silhouette */}
                <path
                  d="M24 72 L24 54 L54 50 L86 32 L176 32 L218 50 L268 54 Q278 56 278 65 L276 76 L24 76 Z"
                  fill="url(#cabBodyYellow)"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                />

                {/* Black Noir Stripe & Checker Accent */}
                <rect x="30" y="61" width="242" height="7" fill="#0f172a" />
                <rect x="122" y="62" width="6" height="5" fill="#FACC15" />
                <rect x="134" y="62" width="6" height="5" fill="#FACC15" />
                <rect x="146" y="62" width="6" height="5" fill="#FACC15" />
                <rect x="158" y="62" width="6" height="5" fill="#FACC15" />

                {/* Windows */}
                <path d="M90 36 L128 36 L128 50 L66 50 Z" fill="#0f172a" opacity="0.92" />
                <path d="M134 36 L172 36 L206 50 L134 50 Z" fill="#0f172a" opacity="0.92" />

                {/* Headlight & Taillight Glow Bulbs */}
                <ellipse cx="274" cy="63" rx="4" ry="4.5" fill="#FEF9C3" />
                <rect x="22" y="57" width="6" height="9" rx="1.5" fill="#FF3B5C" />

                {/* Wheels */}
                <g className="cab-wheel-spin">
                  <circle cx="76" cy="77" r="14.5" fill="#090d16" stroke="#334155" strokeWidth="2.5" />
                  <circle cx="76" cy="77" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                  <line x1="76" y1="70" x2="76" y2="84" stroke="#64748b" strokeWidth="1.5" />
                  <line x1="69" y1="77" x2="83" y2="77" stroke="#64748b" strokeWidth="1.5" />
                </g>
                <g className="cab-wheel-spin">
                  <circle cx="226" cy="77" r="14.5" fill="#090d16" stroke="#334155" strokeWidth="2.5" />
                  <circle cx="226" cy="77" r="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                  <line x1="226" y1="70" x2="226" y2="84" stroke="#64748b" strokeWidth="1.5" />
                  <line x1="219" y1="77" x2="233" y2="77" stroke="#64748b" strokeWidth="1.5" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Rain & Bokeh Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 48%, rgba(4, 6, 13, 0.86) 100%)',
        }}
      />
    </div>
  );
};

