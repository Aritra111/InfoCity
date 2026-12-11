'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface Hazard {
  x: number;
  kind: 'vent' | 'beam';
}

export const AgilityGame: React.FC<Props> = ({ mode, skillLevel, onComplete }) => {
  const isMission = mode === 'mission';
  const [upperLine, setUpperLine] = useState(isMission && skillLevel === 3);
  const [started, setStarted] = useState(false);

  // D5 training is harder and slightly longer (22s); M5 adjusts for skill perks
  const duration = isMission ? (upperLine ? 16 : 19) : 22;

  const [hud, setHud] = useState({
    progress: 0,
    hits: 0,
    cleared: 0,
    greenVaults: 0,
    timeLeft: duration,
    cadencePos: 50,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerStateRef = useRef({ y: 0, vy: 0, duckTimer: 0 });
  const cadenceRef = useRef({ pos: 15, dir: 1, greenVaults: 0 });
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Shorter green zone on the cadence bar in D5 training (13%!) vs M5 perks (15-22%)
  const greenWidth = isMission && skillLevel === 3 ? 22 : isMission && skillLevel === 2 ? 17 : 13;
  const greenMin = 50 - greenWidth / 2;
  const greenMax = 50 + greenWidth / 2;

  const checkCadenceHit = useCallback(() => {
    const pos = cadenceRef.current.pos;
    if (pos >= greenMin && pos <= greenMax) {
      cadenceRef.current.greenVaults += 1;
    }
  }, [greenMin, greenMax]);

  const triggerJump = useCallback(() => {
    if (!started || finishedRef.current) return;
    const st = playerStateRef.current;
    if (st.y === 0) {
      st.vy = -445;
      st.duckTimer = 0;
      checkCadenceHit();
      soundEngine.playJump();
    }
  }, [started, checkCadenceHit]);

  const triggerDuck = useCallback(() => {
    if (!started || finishedRef.current) return;
    const st = playerStateRef.current;
    st.duckTimer = 0.58;
    if (st.y < 0) st.vy = 290;
    checkCadenceHit();
    soundEngine.playClick();
  }, [started, checkCadenceHit]);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        triggerDuck();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, triggerJump, triggerDuck]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!started) {
      const w = canvas.width;
      const h = canvas.height;
      const groundY = h - 38;
      ctx.fillStyle = '#080B12';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#101B2D';
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = upperLine ? '#00E5FF' : '#9D4EDD';
      ctx.fillRect(0, groundY, w, 2);
      ctx.fillStyle = '#00E5FF';
      ctx.fillRect(54, groundY - 40, 24, 40);
      return;
    }

    finishedRef.current = false;
    playerStateRef.current = { y: 0, vy: 0, duckTimer: 0 };
    cadenceRef.current = { pos: 15, dir: 1, greenVaults: 0 };

    const hazards: Hazard[] = [];
    let spawnIn = 0.85;
    let comboToggle = 0;
    let elapsed = 0;
    let hits = 0;
    let cleared = 0;
    let invuln = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const finish = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const greenBonus = cadenceRef.current.greenVaults * 5;
      const success = Math.max(25, Math.min(100, 100 - hits * 16 + Math.min(12, greenBonus)));
      const timeOrQuality = Math.max(
        20,
        Math.min(
          100,
          48 +
          cleared * 3 +
          greenBonus +
          (upperLine ? 22 : skillLevel >= 2 && isMission ? 10 : 0) -
          hits * 11
        )
      );
      const mistakesAvoided = Math.max(0, 100 - hits * 20);
      if (success >= 60) soundEngine.playSuccess();
      else soundEngine.playWarn();
      onCompleteRef.current({
        success,
        timeOrQuality,
        mistakesAvoided,
        note: upperLine
          ? 'Used the upper wire line—bypassed roof security cameras!'
          : `Timed ${cadenceRef.current.greenVaults} clean green-zone vaults.`,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      // Update cadence timing bar needle
      const c = cadenceRef.current;
      const cadenceSpeed = isMission ? 108 : 124;
      c.pos += c.dir * cadenceSpeed * dt;
      if (c.pos >= 98) {
        c.pos = 98;
        c.dir = -1;
      } else if (c.pos <= 2) {
        c.pos = 2;
        c.dir = 1;
      }

      const st = playerStateRef.current;
      if (st.y < 0 || st.vy < 0) {
        st.y += st.vy * dt;
        st.vy += 1360 * dt;
        if (st.y >= 0) {
          st.y = 0;
          st.vy = 0;
        }
      }
      if (st.duckTimer > 0) {
        st.duckTimer = Math.max(0, st.duckTimer - dt);
      }

      // Faster, tighter D5 difficulty
      const speed = isMission ? (upperLine ? 260 : skillLevel >= 2 ? 250 : 285) : 292;
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawnIn = upperLine ? 1.15 : isMission ? 0.88 + Math.random() * 0.35 : 0.72 + Math.random() * 0.32;
        comboToggle += 1;
        hazards.push({
          x: canvas.width + 30,
          kind: comboToggle % 3 === 0 ? 'beam' : Math.random() < 0.54 ? 'vent' : 'beam',
        });
      }

      const groundY = canvas.height - 46;
      const playerX = 68;
      const isDucking = st.duckTimer > 0 && st.y === 0;
      const playerTop = groundY + st.y - (isDucking ? 22 : 44);
      const playerBottom = groundY + st.y;

      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        hz.x -= speed * dt;

        const hzLeft = hz.x - 14;
        const hzRight = hz.x + 14;
        const hitX = hzRight > playerX - 12 && hzLeft < playerX + 12;

        if (hitX && invuln <= 0) {
          if (hz.kind === 'vent' && playerBottom > groundY - 29) {
            hits += 1;
            invuln = 0.72;
            soundEngine.playThud();
            hazards.splice(i, 1);
            continue;
          }
          if (hz.kind === 'beam' && playerTop < groundY - 25) {
            hits += 1;
            invuln = 0.72;
            soundEngine.playWarn();
            hazards.splice(i, 1);
            continue;
          }
        }

        if (hz.x < -30) {
          cleared += 1;
          hazards.splice(i, 1);
        }
      }

      // Draw rooftop night scene
      ctx.fillStyle = '#080B12';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Distant lit corporate window (foreshadowing!)
      ctx.fillStyle = '#101B2D';
      ctx.fillRect(260, 28, 48, 124);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(284, 54, 9, 12);

      // Roof ledge
      ctx.fillStyle = upperLine ? '#134e4a' : '#1e293b';
      ctx.fillRect(0, groundY, canvas.width, 46);
      ctx.fillStyle = '#00E5FF';
      ctx.fillRect(0, groundY, canvas.width, 2);

      // Hazards
      for (const hz of hazards) {
        if (hz.kind === 'vent') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(hz.x - 15, groundY - 30, 30, 30);
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.strokeRect(hz.x - 15, groundY - 30, 30, 30);
          if (isMission && skillLevel >= 2) {
            ctx.fillStyle = '#FACC15';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('JUMP', hz.x, groundY - 36);
          }
        } else {
          ctx.fillStyle = 'rgba(255, 59, 92, 0.25)';
          ctx.beginPath();
          ctx.moveTo(hz.x, 0);
          ctx.lineTo(hz.x - 22, groundY - 26);
          ctx.lineTo(hz.x + 22, groundY - 26);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#FF3B5C';
          ctx.fillRect(hz.x - 16, groundY - 46, 32, 18);
          if (isMission && skillLevel >= 2) {
            ctx.fillStyle = '#ffb3c1';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('DUCK', hz.x, groundY - 52);
          }
        }
      }

      // Runner silhouette
      if (invuln <= 0 || Math.floor(elapsed * 14) % 2 === 0) {
        const h = isDucking ? 22 : 44;
        ctx.fillStyle = '#00E5FF';
        ctx.fillRect(playerX - 12, groundY + st.y - h, 24, h);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(playerX - 7, groundY + st.y - h + 4, 14, 7);
      }

      setHud({
        progress: Math.min(100, Math.round((elapsed / duration) * 100)),
        hits,
        cleared,
        greenVaults: c.greenVaults,
        timeLeft: Math.max(0, Math.ceil(duration - elapsed)),
        cadencePos: c.pos,
      });

      if (elapsed >= duration) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, duration, isMission, skillLevel, upperLine]);

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-purple">
            {isMission ? 'Mission 5 · Wet Rooftops' : 'Day 5 · High-Speed Edge Course'}
          </span>
          <h3>{isMission ? 'Escape With the Index Drive' : "Run Nisha's Neon Rooftop (Hard)"}</h3>
        </div>
        <div className="hud-pills">
          <span className="pill">Time: {hud.timeLeft}s</span>
          <span className="pill">Green Vaults: {hud.greenVaults}</span>
          <span className="pill pill-warn">Stumbles: {hud.hits}</span>
        </div>
      </div>

      <p className="minigame-instructions">
        <strong>Jump</strong> (Space / Up / W) over vents and <strong>Duck</strong> (Down / S)
        under red searchlights. Time inputs when the cadence needle hits the{' '}
        <span className="text-green">short green zone</span> for bonus precision!
      </p>

      {isMission && !started && (
        <div className="skill-perk-box">
          {skillLevel === 3 ? (
            <div className="perk-row">
              <div>
                <strong>Agility Lv 3 Unlocked:</strong> Faster Upper Roof Line avoids roof security
                cameras.
              </div>
              <button
                type="button"
                className={`btn btn-sm ${upperLine ? 'btn-cyan' : 'btn-outline'}`}
                onClick={() => {
                  soundEngine.playClick();
                  setUpperLine((v) => !v);
                }}
              >
                {upperLine ? 'Upper Line Active' : 'Use Lower Roof'}
              </button>
            </div>
          ) : skillLevel === 2 ? (
            <div className="perk-row">
              <strong>Agility Lv 2:</strong> Early JUMP/DUCK markers and wider green cadence bar.
            </div>
          ) : (
            <div className="perk-locked">
              Agility Lv 1: No hazard labels, tight 13% green bar, full sweep speed.
            </div>
          )}
        </div>
      )}

        <div className="driving-wrap">
          <div className="progress-bar-slim">
            <div className="progress-fill-cyan" style={{ width: `${hud.progress}%` }} />
          </div>
          <div className="relative w-full flex justify-center">
            <canvas ref={canvasRef} width={360} height={210} className="game-canvas" />
            {!started && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070913]/82 backdrop-blur-[2px] rounded-xl p-4 gap-3">
                <div className="text-xs font-mono uppercase tracking-widest text-purple-300">
                  {isMission ? 'Neon Rooftop Escape Ready' : 'Rooftop Edge Course Ready'}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    soundEngine.playClick();
                    setStarted(true);
                  }}
                >
                  Sprint the Rooftops ({duration}s)
                </button>
              </div>
            )}
          </div>

          {/* Cadence Timing Bar with shorter green zone */}
          <div className="cadence-bar-wrap">
            <span className="cadence-label">VAULT TIMING ({greenWidth}% GREEN ZONE)</span>
            <div className="gauge-track gauge-track-sm">
              <div
                className="gauge-green-short"
                style={{ left: `${greenMin}%`, width: `${greenWidth}%` }}
              />
              <div className="gauge-needle" style={{ left: `${hud.cadencePos}%` }} />
            </div>
          </div>

          <div className="touch-pad-row">
            <button
              type="button"
              className="btn btn-primary btn-touch-steer"
              onClick={triggerJump}
              disabled={!started}
            >
              ▲ JUMP (Space)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-touch-steer"
              onClick={triggerDuck}
              disabled={!started}
            >
              ▼ DUCK (Down)
            </button>
          </div>
        </div>
    </div>
  );
};
