'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  onComplete: (metrics: MiniGameMetrics) => void;
}

type RouteId = 'highway' | 'market' | 'old_quarter' | 'flyover';

interface Obstacle {
  lane: number;
  targetLane?: number;
  shifted?: boolean;
  y: number;
  kind: 'car' | 'cone' | 'slick' | 'boost';
}

export const DrivingGame: React.FC<Props> = ({ mode, skillLevel, onComplete }) => {
  const isMission = mode === 'mission';
  const [route, setRoute] = useState<RouteId>(
    isMission ? (skillLevel >= 2 ? 'flyover' : 'highway') : 'highway'
  );
  const [started, setStarted] = useState(false);

  // Both D2 Training (28s) and M2 Pursuit (24s) use the 4-lane city layout
  const laneCount = 4;
  const totalTime = isMission ? 24 : 28;

  const [hud, setHud] = useState({
    progress: 0,
    hits: 0,
    boosts: 0,
    timeLeft: totalTime,
    phaseLabel: isMission ? '4-Lane Pursuit' : 'Lap 1 · Downtown Traffic',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const laneRef = useRef(1);
  const finishedRef = useRef(false);
  const pointerGestureRef = useRef<{ active: boolean; startX: number; moved: boolean }>({
    active: false,
    startX: 0,
    moved: false,
  });
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const moveLane = useCallback(
    (delta: number) => {
      if (!started || finishedRef.current) return;
      const next = Math.max(0, Math.min(laneCount - 1, laneRef.current + delta));
      if (next !== laneRef.current) {
        laneRef.current = next;
        soundEngine.playClick();
      }
    },
    [laneCount, started]
  );

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, moveLane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Render initial static road & player taxi preview before starting
    if (!started) {
      const w = canvas.width;
      const h = canvas.height;
      const roadMargin = 24;
      const roadW = w - roadMargin * 2;
      const laneW = roadW / laneCount;
      const playerX = roadMargin + 1 * laneW + laneW / 2;
      const playerY = h - 54;

      ctx.fillStyle = '#080B12';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = isMission ? '#151026' : '#101B2D';
      ctx.fillRect(0, 0, roadMargin, h);
      ctx.fillRect(w - roadMargin, 0, roadMargin, h);
      ctx.fillStyle = isMission ? '#FF3B5C' : '#00E5FF';
      ctx.fillRect(roadMargin - 3, 0, 3, h);
      ctx.fillRect(w - roadMargin, 0, 3, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(roadMargin, 0, roadW, h);

      ctx.strokeStyle = isMission ? 'rgba(250, 204, 21, 0.55)' : 'rgba(0, 229, 255, 0.38)';
      ctx.lineWidth = 2;
      ctx.setLineDash([22, 22]);
      for (let l = 1; l < laneCount; l++) {
        const lx = roadMargin + l * laneW;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.fillStyle = '#eab308';
      ctx.fillRect(playerX - 16, playerY - 24, 32, 48);
      ctx.fillStyle = '#080B12';
      ctx.fillRect(playerX - 12, playerY - 10, 24, 14);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(playerX - 13, playerY - 25, 7, 4);
      ctx.fillRect(playerX + 6, playerY - 25, 7, 4);
      return;
    }

    finishedRef.current = false;
    laneRef.current = 1;

    const routeConfig = {
      highway: { speed: isMission ? 290 : 275, spawnRate: 0.48, qualityBonus: 0 },
      market: { speed: 270, spawnRate: 0.48, qualityBonus: 4 },
      old_quarter: { speed: 280, spawnRate: 0.5, qualityBonus: 6 },
      flyover: {
        speed: 280,
        spawnRate: 0.56,
        qualityBonus: skillLevel === 3 ? 22 : 14,
      },
    }[route];

    const obstacles: Obstacle[] = [];
    let elapsed = 0;
    let spawnTimer = 0.45;
    let hits = 0;
    let boosts = 0;
    let invuln = 0;
    let stripeOffset = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const success = Math.max(25, Math.min(100, 100 - hits * 14 + boosts * 3));
      const timeOrQuality = Math.max(
        20,
        Math.min(100, 58 + boosts * 7 + routeConfig.qualityBonus - hits * 9)
      );
      const mistakesAvoided = Math.max(0, 100 - hits * 18);
      if (success >= 60) soundEngine.playSuccess();
      else soundEngine.playWarn();
      onCompleteRef.current({
        success,
        timeOrQuality,
        mistakesAvoided,
        note:
          isMission && route === 'flyover'
            ? "Took Elena's narrow flyover underpass—police stayed off your tail."
            : undefined,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      // Escalate speed in the second half of D2 / M2
      const progressRatio = elapsed / totalTime;
      const escalation = progressRatio > 0.5 ? 1.14 : 1;
      const speedMult = (isMission && skillLevel === 3 ? 0.94 : 1) * escalation;
      const speed = routeConfig.speed * speedMult;
      stripeOffset = (stripeOffset + speed * dt) % 44;

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        // 4-lane circuit & pursuit: chicanes (2-3 lanes blocked) + lane-changing cars + oil slicks + boosts
        const baseSpawn = isMission ? routeConfig.spawnRate : 0.5;
        spawnTimer = progressRatio > 0.5 ? Math.max(0.4, baseSpawn - 0.08) : baseSpawn;
        const freeLane = Math.floor(Math.random() * 4);
        const waveRoll = Math.random();
        if (waveRoll < 0.36) {
          const blockCount = progressRatio > 0.55 ? 3 : 2;
          const candidates = [0, 1, 2, 3].filter((l) => l !== freeLane);
          for (let i = 0; i < Math.min(blockCount, candidates.length); i++) {
            const lane = candidates[i];
            obstacles.push({
              lane,
              y: -36,
              kind: i === 0 ? 'car' : Math.random() < 0.5 ? 'cone' : 'slick',
            });
          }
          if (Math.random() < (isMission && route === 'flyover' ? 0.55 : 0.45)) {
            obstacles.push({ lane: freeLane, y: -36, kind: 'boost' });
          }
        } else {
          const lane = Math.floor(Math.random() * 4);
          const roll = Math.random();
          const isShifter = roll >= 0.35 && roll < 0.68;
          const shiftDir = lane === 0 ? 1 : lane === 3 ? -1 : Math.random() < 0.5 ? 1 : -1;
          const boostThreshold = isMission && route === 'flyover' ? 0.32 : 0.25;
          obstacles.push({
            lane,
            targetLane: isShifter ? lane + shiftDir : undefined,
            shifted: false,
            y: -36,
            kind:
              roll < boostThreshold
                ? 'boost'
                : roll < 0.68
                  ? 'car'
                  : roll < 0.86
                    ? 'slick'
                    : 'cone',
          });
        }
      }

      const w = canvas.width;
      const h = canvas.height;
      const roadMargin = 24;
      const roadW = w - roadMargin * 2;
      const laneW = roadW / laneCount;
      const playerX = roadMargin + laneRef.current * laneW + laneW / 2;
      const playerY = h - 54;

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        ob.y += speed * dt;

        // Lane-changing traffic cars signal & shift mid-road
        if (ob.targetLane !== undefined && !ob.shifted && ob.y > 75) {
          ob.lane = ob.targetLane;
          ob.shifted = true;
        }

        const obX = roadMargin + ob.lane * laneW + laneW / 2;
        if (Math.abs(ob.y - playerY) < 28 && Math.abs(obX - playerX) < laneW * 0.38) {
          if (ob.kind === 'boost') {
            boosts += 1;
            soundEngine.playMessageChime();
            obstacles.splice(i, 1);
            continue;
          } else if (invuln <= 0) {
            hits += 1;
            invuln = 0.78;
            soundEngine.playThud();
            obstacles.splice(i, 1);
            continue;
          }
        }
        if (ob.y > h + 40) {
          obstacles.splice(i, 1);
        }
      }

      // Draw neon rain asphalt
      ctx.fillStyle = '#080B12';
      ctx.fillRect(0, 0, w, h);

      // Narrow alley walls / sidewalks
      ctx.fillStyle = isMission ? '#151026' : '#101B2D';
      ctx.fillRect(0, 0, roadMargin, h);
      ctx.fillRect(w - roadMargin, 0, roadMargin, h);

      // Barrier neon edge strips
      ctx.fillStyle = isMission ? '#FF3B5C' : '#00E5FF';
      ctx.fillRect(roadMargin - 3, 0, 3, h);
      ctx.fillRect(w - roadMargin, 0, 3, h);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(roadMargin, 0, roadW, h);

      // Lane lines (3 dividers across 4 lanes)
      ctx.strokeStyle = isMission ? 'rgba(250, 204, 21, 0.55)' : 'rgba(0, 229, 255, 0.38)';
      ctx.lineWidth = 2;
      ctx.setLineDash([22, 22]);
      ctx.lineDashOffset = -stripeOffset;
      for (let l = 1; l < laneCount; l++) {
        const lx = roadMargin + l * laneW;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Obstacles & boosts
      for (const ob of obstacles) {
        const ox = roadMargin + ob.lane * laneW + laneW / 2;
        if (ob.kind === 'boost') {
          ctx.fillStyle = 'rgba(0, 229, 255, 0.25)';
          ctx.fillRect(ox - 18, ob.y - 14, 36, 28);
          ctx.strokeStyle = '#00E5FF';
          ctx.lineWidth = 2;
          ctx.strokeRect(ox - 18, ob.y - 14, 36, 28);
          ctx.fillStyle = '#67e8f9';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('>>', ox, ob.y + 4);
        } else if (ob.kind === 'car') {
          ctx.fillStyle = isMission ? '#991b1b' : '#334155';
          ctx.fillRect(ox - 16, ob.y - 22, 32, 44);
          ctx.fillStyle = '#FF3B5C';
          ctx.fillRect(ox - 13, ob.y + 16, 8, 5);
          ctx.fillRect(ox + 5, ob.y + 16, 8, 5);
          // Turn signal indicator on lane-switching traffic
          if (ob.targetLane !== undefined && !ob.shifted) {
            ctx.fillStyle = '#FACC15';
            const sigX = ob.targetLane > ob.lane ? ox + 11 : ox - 16;
            ctx.fillRect(sigX, ob.y - 18, 5, 6);
          }
        } else if (ob.kind === 'slick') {
          ctx.fillStyle = 'rgba(157, 78, 221, 0.45)';
          ctx.beginPath();
          ctx.ellipse(ox, ob.y, 17, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9D4EDD';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(ox, ob.y, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Player taxi
      if (invuln <= 0 || Math.floor(elapsed * 14) % 2 === 0) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(playerX - 16, playerY - 24, 32, 48);
        ctx.fillStyle = '#080B12';
        ctx.fillRect(playerX - 12, playerY - 10, 24, 14);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(playerX - 13, playerY - 25, 7, 4);
        ctx.fillRect(playerX + 6, playerY - 25, 7, 4);
      }

      const progress = Math.min(100, Math.round((elapsed / totalTime) * 100));
      setHud({
        progress,
        hits,
        boosts,
        timeLeft: Math.max(0, Math.ceil(totalTime - elapsed)),
        phaseLabel: isMission
          ? progress > 55
            ? 'Siren Lock · 4-Lane Sprint'
            : '4-Lane Pursuit'
          : progress > 50
            ? 'Lap 2 · Dense Chicane Rush'
            : 'Lap 1 · Shifting Traffic',
      });

      if (elapsed >= totalTime) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, laneCount, route, isMission, skillLevel, totalTime]);

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-cyan">
            {isMission ? 'Mission 2 · 4-Lane Chase' : 'Day 2 · Complex Circuit'}
          </span>
          <h3>
            {isMission
              ? 'Outrun Pursuit Across 4 Lanes (24s)'
              : 'Read Shifting Traffic & Chicanes (28s)'}
          </h3>
        </div>
        <div className="hud-pills">
          <span className="pill">Time: {hud.timeLeft}s</span>
          <span className="pill">Apex: {hud.boosts}</span>
          <span className="pill pill-warn">Hits: {hud.hits}</span>
        </div>
      </div>

      <p className="minigame-instructions">
        {isMission
          ? '4-lane pursuit! Steer using Left / Right arrows, swipe or tap the road, or use the Steer buttons below to dodge cars, cones & oil slicks and hit >> lines.'
          : 'Watch amber blinker cars that shift lanes, dodge purple oil slicks & multi-lane chicanes, and hit >> cyan apex lines across 2 laps.'}
      </p>

      {isMission && !started && (
        <div className="route-selector">
          <p className="route-label">Choose your 4-lane pursuit route:</p>
          <div className="route-grid">
            {(
              [
                { id: 'highway', name: 'Fast Highway', desc: 'High speed 4-lane expressway' },
                { id: 'market', name: 'Crowded Market Road', desc: 'Tight stalls, dense barriers' },
                { id: 'old_quarter', name: 'Old Quarter Lanes', desc: 'Blind brick alley corridor' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`route-btn ${route === opt.id ? 'active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  setRoute(opt.id);
                }}
              >
                <strong>{opt.name}</strong>
                <span>{opt.desc}</span>
              </button>
            ))}

            {skillLevel >= 2 ? (
              <button
                key="flyover"
                type="button"
                className={`route-btn route-btn-perk ${route === 'flyover' ? 'active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  setRoute('flyover');
                }}
              >
                <strong>Elena&apos;s Flyover (Lv {skillLevel})</strong>
                <span>Clean 4-lane underpass—keeps police uninvolved</span>
              </button>
            ) : (
              <div className="route-btn locked">
                <strong>Elena&apos;s Flyover (Locked)</strong>
                <span>Requires Driving Lv 2+ from Day 2</span>
              </div>
            )}
          </div>
        </div>
      )}

        <div className="driving-wrap">
          <div className="feedback-line">{hud.phaseLabel}</div>
          <div className="progress-bar-slim">
            <div className="progress-fill-cyan" style={{ width: `${hud.progress}%` }} />
          </div>
          <div className="w-full flex flex-col md:flex-row items-center md:items-start justify-center gap-4">
            <div className="w-full md:w-auto flex flex-col items-center gap-2.5 shrink-0">
              <div className="relative flex justify-center w-full max-w-[340px]">
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={300}
                  className="game-canvas driving-canvas"
                  onPointerDown={(e) => {
                    if (!started) return;
                    e.preventDefault();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // ignore if capture unsupported
                    }
                    pointerGestureRef.current = {
                      active: true,
                      startX: e.clientX,
                      moved: false,
                    };
                  }}
                  onPointerMove={(e) => {
                    if (!started || !pointerGestureRef.current.active) return;
                    const dx = e.clientX - pointerGestureRef.current.startX;
                    if (Math.abs(dx) >= 28) {
                      moveLane(dx < 0 ? -1 : 1);
                      pointerGestureRef.current.startX = e.clientX;
                      pointerGestureRef.current.moved = true;
                    }
                  }}
                  onPointerUp={(e) => {
                    if (!started || !pointerGestureRef.current.active) return;
                    const wasMoved = pointerGestureRef.current.moved;
                    pointerGestureRef.current.active = false;
                    if (!wasMoved) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const relX = e.clientX - rect.left;
                      moveLane(relX < rect.width / 2 ? -1 : 1);
                    }
                  }}
                  onPointerCancel={() => {
                    pointerGestureRef.current.active = false;
                  }}
                />
                {!started && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070913]/65 backdrop-blur-[1.5px] rounded-xl p-4 gap-3">
                    <div className="text-xs font-mono uppercase tracking-widest text-cyan-300 text-center">
                      {isMission ? '4-Lane Pursuit Ready' : 'Downtown 4-Lane Circuit Ready'}
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-lg"
                      onClick={() => {
                        soundEngine.playIgnitionSuccess();
                        setStarted(true);
                      }}
                    >
                      Hit the Gas ({totalTime}s)
                    </button>
                  </div>
                )}
              </div>

              {/* Touch Steer Buttons placed immediately under road for thumb play on phones */}
              <div className="touch-pad-row">
                <button
                  type="button"
                  className="btn btn-outline btn-touch-steer select-none touch-manipulation"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    moveLane(-1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      moveLane(-1);
                    }
                  }}
                  disabled={!started}
                >
                  ◀ Steer Left
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-touch-steer select-none touch-manipulation"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    moveLane(1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      moveLane(1);
                    }
                  }}
                  disabled={!started}
                >
                  Steer Right ▶
                </button>
              </div>
            </div>

            {/* Obstacles Legend (right of race on desktop, neatly below steer buttons on phone) */}
            <div className="w-full md:w-52 bg-[#0b1224]/90 border border-slate-700/80 rounded-xl p-3.5 flex flex-col justify-between gap-3 text-left">
              <div className="space-y-2.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-rose-400">
                  Obstacles to Avoid
                </div>

                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-rose-950/35 border border-rose-500/30">
                  <div className="w-7 h-9 rounded bg-[#991b1b] border border-rose-400/50 relative shrink-0 flex items-end justify-between px-1 pb-1">
                    <span className="w-1.5 h-1 bg-[#FF3B5C] rounded-xs" />
                    <span className="w-1.5 h-1 bg-[#FF3B5C] rounded-xs" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Car Obstacle</div>
                    <div className="text-[10px] text-slate-400">Red/dark traffic — dodge!</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-amber-950/30 border border-amber-400/30">
                  <div className="w-7 h-7 flex items-center justify-center shrink-0">
                    <span className="w-5 h-5 rounded-full bg-[#FACC15] shadow-[0_0_8px_rgba(250,204,21,0.6)] inline-block" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Yellow Obstacle</div>
                    <div className="text-[10px] text-slate-400">Road cones &amp; barriers — avoid!</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-purple-950/35 border border-purple-500/30">
                  <div className="w-7 h-7 flex items-center justify-center shrink-0">
                    <span className="w-6 h-3.5 rounded-full bg-[#9D4EDD]/60 border border-[#9D4EDD] inline-block" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">Oil Slick</div>
                    <div className="text-[10px] text-slate-400">Purple spill — avoid!</div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
                  Collect Boost
                </div>
                <div className="flex items-center gap-2.5 p-2 rounded-lg bg-cyan-950/35 border border-cyan-400/40">
                  <div className="w-7 h-6 flex items-center justify-center bg-cyan-500/20 border-2 border-cyan-400 text-[10px] font-mono font-black text-cyan-300 shrink-0">
                    &gt;&gt;
                  </div>
                  <div>
                    <div className="text-xs font-bold text-cyan-200 leading-tight">Apex Line</div>
                    <div className="text-[10px] text-slate-400">Hit for speed bonus</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
};
