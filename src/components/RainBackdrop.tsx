'use client';

import React, { useEffect, useRef } from 'react';

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface TrafficLight {
  x: number;
  y: number;
  speed: number;
  color: string;
  width: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

interface Props {
  backgroundUrl?: string;
  intensity?: 'calm' | 'storm' | 'hero';
}

export const RainBackdrop: React.FC<Props> = ({
  backgroundUrl = '/images/environments/city_hero.jpg',
  intensity = 'hero',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);

  // Subtle mouse parallax on desktop without causing re-renders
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

    const dropCount =
      intensity === 'storm'
        ? Math.min(140, Math.max(65, Math.floor(width / 10)))
        : Math.min(95, Math.max(45, Math.floor(width / 16)));

    const drops: Drop[] = Array.from({ length: dropCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 16 + Math.random() * 24,
      speed: 440 + Math.random() * 300,
      alpha: 0.09 + Math.random() * 0.2,
    }));

    const traffic: TrafficLight[] = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * width,
      y: height * (0.62 + (i % 4) * 0.055),
      speed: (i % 2 === 0 ? 1 : -1) * (45 + Math.random() * 85),
      color: i % 3 === 0 ? '#00E5FF' : i % 3 === 1 ? '#FF3B5C' : '#FACC15',
      width: 14 + Math.random() * 26,
    }));

    const particles: Particle[] = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      size: 1 + Math.random() * 2,
      alpha: 0.15 + Math.random() * 0.35,
      color: i % 2 === 0 ? '#00E5FF' : '#9D4EDD',
    }));

    let rafId = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, width, height);

      // Distant moving traffic light streaks
      if (intensity === 'hero') {
        for (const car of traffic) {
          car.x += car.speed * dt;
          if (car.speed > 0 && car.x > width + 60) car.x = -60;
          if (car.speed < 0 && car.x < -60) car.x = width + 60;

          ctx.save();
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = car.color;
          ctx.shadowColor = car.color;
          ctx.shadowBlur = 12;
          ctx.fillRect(car.x, car.y, car.width, 2.2);
          ctx.restore();
        }
      }

      // Floating neon mist particles
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Crisp angled rain streaks
      ctx.lineWidth = 1;
      for (const d of drops) {
        d.y += d.speed * dt;
        d.x -= d.speed * 0.14 * dt;
        if (d.y > height + 30) {
          d.y = -30;
          d.x = Math.random() * (width + 140);
        }
        ctx.strokeStyle = `rgba(0, 229, 255, ${d.alpha})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + d.len);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafId);
    };
  }, [intensity]);

  return (
    <div className="noir-backdrop" aria-hidden="true">
      <div
        ref={layerRef}
        className="backdrop-photo-layer"
        style={{ backgroundImage: `url(${backgroundUrl})` }}
      />
      <div className="backdrop-tint" />
      <div className="fog-band fog-band-a" />
      <div className="fog-band fog-band-b" />
      <div className="city-glow glow-cyan" />
      <div className="city-glow glow-purple" />
      <div className="city-glow glow-crimson" />
      <canvas ref={canvasRef} className="rain-canvas" />
      <div className="vignette-overlay" />
    </div>
  );
};
