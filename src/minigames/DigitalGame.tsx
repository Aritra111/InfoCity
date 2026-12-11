'use client';

import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface LayerPuzzle {
  title: string;
  rule: string;
  inputDigits: number[];
  expected: number[];
}

const TRAINING_LAYERS: LayerPuzzle[] = [
  {
    title: 'Meter Pulse 01 · Shift +1',
    rule: 'Add +1 to each meter digit (wraps 9 → 0).',
    inputDigits: [2, 5, 8],
    expected: [3, 6, 9],
  },
  {
    title: 'Meter Pulse 02 · Reverse Signal',
    rule: 'Reverse the order of the three fare digits.',
    inputDigits: [4, 7, 1],
    expected: [1, 7, 4],
  },
  {
    title: 'Meter Pulse 03 · Shift +2',
    rule: 'Add +2 to each meter digit (wraps 8 → 0, 9 → 1).',
    inputDigits: [3, 8, 6],
    expected: [5, 0, 8],
  },
];

const MISSION_LAYERS: LayerPuzzle[] = [
  {
    title: 'Layer 1 · Deleted Account Header',
    rule: 'Add +2 to each fare-meter pulse (wraps 9 → 0).',
    inputDigits: [1, 6, 9],
    expected: [3, 8, 1],
  },
  {
    title: 'Layer 2 · Route Mirror',
    rule: 'Reverse the sequence and add +1 to the middle digit.',
    inputDigits: [5, 2, 7],
    expected: [7, 3, 5],
  },
  {
    title: 'Layer 3 · Lantern Key',
    rule: 'Subtract 1 from each digit (wraps 0 → 9).',
    inputDigits: [4, 0, 8],
    expected: [3, 9, 7],
  },
];

export const DigitalGame: React.FC<Props> = ({ mode, skillLevel, onComplete }) => {
  const isMission = mode === 'mission';
  const layers = isMission ? MISSION_LAYERS : TRAINING_LAYERS;

  const [layerIdx, setLayerIdx] = useState(isMission && skillLevel >= 2 ? 1 : 0);
  const [entry, setEntry] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(42);
  const [statusMsg, setStatusMsg] = useState(
    isMission && skillLevel >= 2
      ? 'Day 4 meter pattern auto-unlocked Layer 1! Decode Layers 2 & 3.'
      : 'Enter the 3 decoded digits using the keypad or keyboard.'
  );
  const [done, setDone] = useState(false);
  const layerIdxRef = useRef(layerIdx);
  layerIdxRef.current = layerIdx;
  const mistakesRef = useRef(mistakes);
  mistakesRef.current = mistakes;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const currentLayer = layers[layerIdx];
  const creatorRecovered = isMission && skillLevel === 3;

  useEffect(() => {
    if (done) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setDone(true);
          const layersDone = layerIdxRef.current;
          onCompleteRef.current({
            success: Math.round((layersDone / 3) * 100),
            timeOrQuality: 30,
            mistakesAvoided: Math.max(0, 100 - mistakesRef.current * 20),
            bonusFlags: { creatorRecovered: false },
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [done]);

  const submitDigit = (d: number) => {
    if (done || entry.length >= 3) return;
    soundEngine.playCipherBeep(d);
    const next = [...entry, d];
    setEntry(next);

    if (next.length === 3) {
      const ok = next.every((val, i) => val === currentLayer.expected[i]);
      if (ok) {
        if (layerIdx + 1 >= layers.length) {
          setDone(true);
          soundEngine.playSuccess();
          onComplete({
            success: 100,
            timeOrQuality: Math.min(100, Math.round((secondsLeft / 42) * 85 + (skillLevel >= 2 ? 15 : 5))),
            mistakesAvoided: Math.max(0, 100 - mistakes * 20),
            bonusFlags: { creatorRecovered },
            note: creatorRecovered
              ? 'Recovered hidden metadata author: A. Vale.'
              : 'All 3 cipher layers decoded.',
          });
        } else {
          soundEngine.playMessageChime();
          setLayerIdx((i) => i + 1);
          setEntry([]);
          setStatusMsg('Layer cracked! Moving to next signal layer.');
        }
      } else {
        soundEngine.playWarn();
        setMistakes((m) => m + 1);
        setEntry([]);
        setStatusMsg('Checksum mismatch! Check the cipher rule and retry.');
      }
    }
  };

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        submitDigit(Number(e.key));
      } else if (e.key === 'Backspace') {
        setEntry((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-cyan">
            {isMission ? 'Mission 4 · Deleted Packet' : 'Day 4 · Static Cipher'}
          </span>
          <h3>{currentLayer.title}</h3>
        </div>
        <div className="hud-pills">
          <span className="pill">Trace: {secondsLeft}s</span>
          <span className="pill">Layer: {layerIdx + 1}/3</span>
          <span className="pill pill-warn">Errors: {mistakes}</span>
        </div>
      </div>

      <p className="minigame-instructions">
        Rule: <strong>{currentLayer.rule}</strong> Tap digits (or type 0–9) to transmit the 3-digit
        decoded key.
      </p>

      {isMission && (
        <div className="skill-perk-box">
          {skillLevel === 3 ? (
            <div className="perk-row">
              <strong>Digital Lv 3 Bonus:</strong> Layer 1 auto-solved + raw file signature
              decrypted: <code>CREATOR: A. VALE</code>
            </div>
          ) : skillLevel === 2 ? (
            <div className="perk-row">
              <strong>Digital Lv 2 Bonus:</strong> Day 4 fare-meter calibration auto-solved Layer 1.
            </div>
          ) : (
            <div className="perk-locked">
              Digital Lv 1: Manual decode across all 3 layers; file creator tag remains obscured.
            </div>
          )}
        </div>
      )}

      <div className="cipher-console">
        <div className="cipher-row">
          <span className="cipher-label">RAW SIGNAL</span>
          <div className="digit-boxes">
            {currentLayer.inputDigits.map((d, i) => (
              <span key={i} className="digit-box raw">
                {d}
              </span>
            ))}
          </div>
        </div>

        <div className="cipher-row">
          <span className="cipher-label">DECODED</span>
          <div className="digit-boxes">
            {[0, 1, 2].map((slot) => (
              <span key={slot} className="digit-box out">
                {entry[slot] !== undefined ? entry[slot] : '_'}
              </span>
            ))}
          </div>
        </div>

        <div className="feedback-line">{statusMsg}</div>

        <div className="keypad-grid">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
            <button
              key={num}
              type="button"
              className="btn btn-outline key-btn"
              onClick={() => submitDigit(num)}
              disabled={done}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-outline key-btn key-clear"
            onClick={() => setEntry([])}
            disabled={done}
          >
            CLR
          </button>
        </div>
      </div>
    </div>
  );
};

