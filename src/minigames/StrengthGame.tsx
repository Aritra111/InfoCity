'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  onComplete: (metrics: MiniGameMetrics) => void;
}

export const StrengthGame: React.FC<Props> = ({ mode, skillLevel, onComplete }) => {
  const isMission = mode === 'mission';
  const [shortcutTaken, setShortcutTaken] = useState(false);
  const targetReps = isMission ? (shortcutTaken ? 3 : 5) : 5;
  const durationSec = isMission ? 24 : 22;

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [repsDone, setRepsDone] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [perfectHits, setPerfectHits] = useState(0);
  const [timeLeft, setTimeLeft] = useState(durationSec);
  const [needle, setNeedle] = useState(15);
  const [feedback, setFeedback] = useState<string>('Ready on the grip.');

  const dirRef = useRef(1);
  const needleRef = useRef(15);
  const repsRef = useRef(0);
  const mistakesRef = useRef(0);
  const perfectRef = useRef(0);
  const timeRef = useRef(durationSec);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const sweetWidth = isMission ? (skillLevel === 3 ? 10 : skillLevel === 2 ? 8 : 6) : 13;
  const amberPad = isMission ? 8 : 13;
  const sweetMin = 50 - sweetWidth / 2;
  const sweetMax = 50 + sweetWidth / 2;

  const finishGame = useCallback(
    (completedReps: number, totalMistakes: number, perfects: number, remainingSec: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      const success = Math.min(100, Math.round((completedReps / targetReps) * 100));
      const speedBonus = Math.round((remainingSec / durationSec) * 55);
      const precisionBonus = Math.round((perfects / Math.max(1, targetReps)) * 45);
      const timeOrQuality = Math.min(100, speedBonus + precisionBonus + (shortcutTaken ? 10 : 0));
      const mistakesAvoided = Math.max(0, 100 - totalMistakes * 18);
      if (success >= 60) {
        soundEngine.playSuccess();
      } else {
        soundEngine.playWarn();
      }
      onCompleteRef.current({
        success,
        timeOrQuality,
        mistakesAvoided,
        note: shortcutTaken
          ? 'Pried open the jammed loading door shortcut!'
          : undefined,
      });
    },
    [durationSec, shortcutTaken, targetReps]
  );

  useEffect(() => {
    if (!started || finished) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const minSpeed = isMission ? (skillLevel === 3 ? 64 : 74) : 68;
      const maxSpeed = minSpeed * 3;
      const rampRatio = Math.min(1, repsRef.current / Math.max(1, targetReps - 1));
      const speed = minSpeed + (maxSpeed - minSpeed) * rampRatio;
      let next = needleRef.current + dirRef.current * speed * dt;
      if (next >= 98) {
        next = 98;
        dirRef.current = -1;
      } else if (next <= 2) {
        next = 2;
        dirRef.current = 1;
      }
      needleRef.current = next;
      setNeedle(next);

      timeRef.current = Math.max(0, timeRef.current - dt);
      setTimeLeft(Math.ceil(timeRef.current));

      if (timeRef.current <= 0) {
        finishGame(repsRef.current, mistakesRef.current, perfectRef.current, 0);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, finished, isMission, skillLevel, targetReps, finishGame]);

  const handleHeft = useCallback(() => {
    if (!started || finishedRef.current) return;
    const pos = needleRef.current;
    if (pos >= sweetMin && pos <= sweetMax) {
      soundEngine.playThud();
      repsRef.current += 1;
      perfectRef.current += 1;
      setRepsDone(repsRef.current);
      setPerfectHits(perfectRef.current);
      setFeedback('Clean lift! Solid grip.');
    } else if (pos >= sweetMin - amberPad && pos <= sweetMax + amberPad) {
      soundEngine.playThud();
      repsRef.current += 1;
      setRepsDone(repsRef.current);
      setFeedback('Heavy strain—barely cleared.');
    } else {
      soundEngine.playWarn();
      mistakesRef.current += 1;
      setMistakes(mistakesRef.current);
      setFeedback(isMission ? 'Crate slipped! Guards heard noise!' : 'Off-balance! Reset grip.');
    }

    if (repsRef.current >= targetReps) {
      finishGame(repsRef.current, mistakesRef.current, perfectRef.current, timeRef.current);
    }
  }, [started, sweetMin, sweetMax, isMission, targetReps, finishGame]);

  useEffect(() => {
    if (!started || finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleHeft();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, finished, handleHeft]);

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-amber">
            {isMission ? 'Mission 1 · Warehouse Lockbox' : 'Day 1 · Iron Training'}
          </span>
          <h3>{isMission ? 'Clear the Shelves Before Guards Return' : 'Haul Tyres & Climb Stairs'}</h3>
        </div>
        <div className="hud-pills">
          <span className="pill">Time: {timeLeft}s</span>
          <span className="pill">
            {isMission ? 'Crates' : 'Hauls'}: {repsDone}/{targetReps}
          </span>
          <span className="pill pill-warn">Slips: {mistakes}</span>
        </div>
      </div>

      <p className="minigame-instructions">
        Tap <strong>HEFT</strong> (or press <strong>Space</strong>) when the needle sweeps through the{' '}
        <span className="text-green">short green zone</span>. Avoid red misses so{' '}
        {isMission ? 'the warehouse guards stay unaware.' : 'you keep your rhythm.'}
      </p>

      {isMission && !started && (
        <div className="skill-perk-box">
          {skillLevel >= 2 ? (
            <div className="perk-row">
              <div>
                <strong>Strength Lv {skillLevel} Unlocked:</strong> Pry the jammed loading door open to
                bypass two heavy stacks (3 crates instead of 5).
              </div>
              <button
                type="button"
                className={`btn btn-sm ${shortcutTaken ? 'btn-cyan' : 'btn-outline'}`}
                onClick={() => {
                  soundEngine.playClick();
                  setShortcutTaken((v) => !v);
                }}
              >
                {shortcutTaken ? 'Shortcut Active (3 Crates)' : 'Use Loading Door Shortcut'}
              </button>
            </div>
          ) : (
            <div className="perk-locked">
              Strength Lv 1: Jammed loading door won&apos;t budge—clear all 5 heavy crates manually.
            </div>
          )}
        </div>
      )}

        <div className="strength-arena relative">
          <div className="crate-progress">
            {Array.from({ length: targetReps }).map((_, i) => (
              <div key={i} className={`crate-slot ${i < repsDone ? 'done' : ''}`}>
                {i < repsDone ? '✓' : i + 1}
              </div>
            ))}
          </div>

          <div className="gauge-track" aria-label="Strength timing bar">
            <div
              className="gauge-amber"
              style={{
                left: `${Math.max(0, sweetMin - amberPad)}%`,
                width: `${Math.min(100, sweetWidth + amberPad * 2)}%`,
              }}
            />
            <div
              className="gauge-sweet"
              style={{ left: `${sweetMin}%`, width: `${sweetWidth}%` }}
            />
            <div className="gauge-needle" style={{ left: `${needle}%` }} />
          </div>

          <div className="feedback-line">
            {feedback} · Clean hits: {perfectHits} · Bar speed:{' '}
            {(1 + 2 * Math.min(1, repsDone / Math.max(1, targetReps - 1))).toFixed(1)}x
          </div>

          {!started ? (
            <button
              type="button"
              className="btn btn-primary btn-touch-action"
              onClick={() => {
                soundEngine.playClick();
                setStarted(true);
              }}
            >
              Start {isMission ? 'Warehouse Haul' : 'Gym Trial'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-touch-action"
              onClick={handleHeft}
              disabled={finished}
            >
              HEFT! (Space / Tap)
            </button>
          )}
        </div>
    </div>
  );
};

