'use client';

import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { GameState, MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  allies?: GameState['allies'];
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface FareTicket {
  id: string;
  label: string;
  fuelCost: number;
  minutes: number;
  payout: number;
}

const FARES: FareTicket[] = [
  { id: 'dock', label: 'Docklands Shift Drop', fuelCost: 35, minutes: 18, payout: 650 },
  { id: 'downtown', label: 'Downtown Corporate Run', fuelCost: 50, minutes: 24, payout: 950 },
  { id: 'hospital', label: 'Old Quarter Clinic Urgent', fuelCost: 25, minutes: 14, payout: 520 },
];

export const StrategyGame: React.FC<Props> = ({ mode, skillLevel, allies, onComplete }) => {
  const isMission = mode === 'mission';

  // Day 7 state
  const [selectedFares, setSelectedFares] = useState<string[]>([]);
  const [refuelStop, setRefuelStop] = useState(false);

  // Mission 7 state
  const [recordVictor, setRecordVictor] = useState(true);
  const [makeBackup, setMakeBackup] = useState(skillLevel >= 2);
  const [allyChoice, setAllyChoice] = useState<'none' | 'meera' | 'sameer' | 'elena'>(
    allies?.meeraImran ? 'meera' : allies?.elena ? 'elena' : 'sameer'
  );
  const [exitTactic, setExitTactic] = useState<'stall' | 'bluff' | 'refuse'>('stall');

  // Day 7 calculations
  const maxFuel = 75 + (refuelStop ? 25 : 0);
  const maxMinutes = 45;
  const usedFuel = selectedFares.reduce(
    (s, id) => s + (FARES.find((f) => f.id === id)?.fuelCost ?? 0),
    0
  );
  const usedMinutes =
    selectedFares.reduce((s, id) => s + (FARES.find((f) => f.id === id)?.minutes ?? 0), 0) +
    (refuelStop ? 10 : 0);
  const totalPayout = selectedFares.reduce(
    (s, id) => s + (FARES.find((f) => f.id === id)?.payout ?? 0),
    0
  );
  const fuelValid = usedFuel <= maxFuel && usedMinutes <= maxMinutes;

  const submitTraining = () => {
    if (selectedFares.length === 0) return;
    const valid = fuelValid;
    let success = 45;
    let quality = 40;
    let mistakes = 1;

    if (valid) {
      mistakes = 0;
      if (totalPayout >= 1450) {
        success = 100;
        quality = 96;
      } else if (totalPayout >= 1150) {
        success = 85;
        quality = 82;
      } else {
        success = 65;
        quality = 62;
      }
      soundEngine.playSuccess();
    } else {
      soundEngine.playWarn();
      success = 40;
      quality = 35;
      mistakes = 2;
    }

    onComplete({
      success,
      timeOrQuality: quality,
      mistakesAvoided: Math.max(0, 100 - mistakes * 30),
      note: valid
        ? `Executed a ₹${totalPayout} dispatch plan within fuel & clock limits.`
        : 'Exceeded fuel or clock budget on the last shift.',
    });
  };

  // Mission 7 suspicion preview
  const computeMissionSuspicion = () => {
    let susp = 28;
    if (recordVictor) susp += 15;
    if (makeBackup) susp += skillLevel === 3 ? 5 : 22;
    if (exitTactic === 'refuse') susp += 20;
    if (exitTactic === 'bluff') susp += 10;
    if (exitTactic === 'stall') susp += 6;
    if (allyChoice === 'meera' && allies?.meeraImran) susp -= 22;
    else if (allyChoice === 'elena' && allies?.elena) susp -= 20;
    else if (allyChoice === 'sameer') susp -= 12;
    return Math.max(0, Math.min(100, susp));
  };

  const suspicion = computeMissionSuspicion();

  const submitMission = () => {
    const cleanRun = suspicion <= 55;
    const success = recordVictor
      ? cleanRun
        ? 95
        : 65
      : cleanRun
        ? 72
        : 50;
    const quality = Math.min(
      100,
      Math.max(
        35,
        (exitTactic === 'stall' ? 42 : exitTactic === 'bluff' ? 35 : 28) +
        (makeBackup ? 26 : 0) +
        (recordVictor ? 20 : 0) +
        (skillLevel === 3 ? 12 : 4)
      )
    );
    const mistakesAvoided = Math.max(15, 100 - Math.max(0, suspicion - 25));

    if (cleanRun) soundEngine.playSuccess();
    else soundEngine.playWarn();

    onComplete({
      success,
      timeOrQuality: quality,
      mistakesAvoided,
      bonusFlags: {
        secretBackup: makeBackup && skillLevel >= 2,
        victorRecorded: recordVictor,
      },
      note: makeBackup
        ? 'Quietly cloned a secret evidence backup without Victor or Adrian noticing.'
        : undefined,
    });
  };

  if (!isMission) {
    return (
      <div className="minigame-card">
        <div className="minigame-header">
          <div>
            <span className="badge badge-amber">Day 7 · The Last Fare</span>
            <h3>Meera&apos;s Dispatch Puzzle</h3>
          </div>
          <div className="hud-pills">
            <span className={`pill ${usedFuel > maxFuel ? 'pill-warn' : ''}`}>
              Fuel: {usedFuel}/{maxFuel}%
            </span>
            <span className={`pill ${usedMinutes > maxMinutes ? 'pill-warn' : ''}`}>
              Time: {usedMinutes}/{maxMinutes}m
            </span>
          </div>
        </div>

        <p className="minigame-instructions">
          You cannot serve all three fares. Choose the combination that maximizes total ₹ without
          exceeding <strong>{maxFuel}% fuel</strong> or <strong>{maxMinutes} minutes</strong>.
        </p>

        <div className="fare-puzzle-list">
          {FARES.map((f) => {
            const active = selectedFares.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                className={`puzzle-ticket ${active ? 'active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedFares((prev) =>
                    prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                  );
                }}
              >
                <div>
                  <strong>{f.label}</strong>
                  <span>
                    Fuel {f.fuelCost}% · {f.minutes} min
                  </span>
                </div>
                <span className="ticket-pay">₹{f.payout}</span>
              </button>
            );
          })}

          <button
            type="button"
            className={`puzzle-ticket ${refuelStop ? 'active' : ''}`}
            onClick={() => {
              soundEngine.playClick();
              setRefuelStop((v) => !v);
            }}
          >
            <div>
              <strong>Quick Pump Detour</strong>
              <span>+25% Fuel capacity · Costs 10 min</span>
            </div>
            <span className="ticket-pay">+25% Fuel</span>
          </button>
        </div>

        <div className="feedback-line">
          Projected Revenue: <strong>₹{totalPayout}</strong> ·{' '}
          {fuelValid ? 'Route within fuel & clock limits.' : 'Over limit! Adjust route.'}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-lg"
          disabled={selectedFares.length === 0}
          onClick={submitTraining}
        >
          Lock In Route Plan
        </button>
      </div>
    );
  }

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-amber">Mission 7 · The Diner Booth</span>
          <h3>Plan Your Exit Around Victor Hale</h3>
        </div>
        <div className="hud-pills">
          <span className={`pill ${suspicion > 55 ? 'pill-warn' : ''}`}>
            Suspicion Risk: {suspicion}%
          </span>
        </div>
      </div>

      <p className="minigame-instructions">
        Victor offers ₹5,00,000, a new car, and a job. Configure your counter-moves and exit
        tactic while keeping suspicion low enough to slip out cleanly.
      </p>

      <div className="skill-perk-box">
        {skillLevel >= 2 ? (
          <div className="perk-row">
            <strong>Strategy Lv {skillLevel} Unlocked:</strong> You can secretly clone a backup
            package{' '}
            {skillLevel === 3
              ? 'almost effortlessly (+5% suspicion).'
              : 'under the table (+22% suspicion).'}
          </div>
        ) : (
          <div className="perk-locked">
            Strategy Lv 1: Too slow to clone a secret backup while Victor watches.
          </div>
        )}
      </div>

      <div className="strategy-grid">
        <div className="strat-block">
          <h4>1. Choose Your Covert Action</h4>
          <p className="muted-copy">
            Select how you want to move under Victor Hale&apos;s gaze before making your exit:
          </p>
          <div className="exit-tactics">
            <button
              type="button"
              className={`route-btn ${recordVictor && !makeBackup ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setRecordVictor(true);
                setMakeBackup(false);
              }}
            >
              <strong>Record Victor&apos;s ₹5,00,000 Offer (+15% risk)</strong>
              <span>Captures Evidence 7 + 20 optional pts.</span>
            </button>

            <button
              type="button"
              disabled={skillLevel < 2}
              className={`route-btn ${skillLevel < 2 ? 'locked' : ''} ${!recordVictor && makeBackup ? 'active' : ''
                }`}
              onClick={() => {
                if (skillLevel < 2) return;
                soundEngine.playClick();
                setRecordVictor(false);
                setMakeBackup(true);
              }}
            >
              <strong>
                Clone Secret Encrypted Backup ({skillLevel === 3 ? '+5%' : '+22%'} risk)
              </strong>
              <span>
                {skillLevel < 2
                  ? 'Locked — Requires Strategy Lv 2+ from Day 7.'
                  : 'Lets you reveal the truth even without the briefcase (+20 optional pts).'}
              </span>
            </button>

            <button
              type="button"
              disabled={skillLevel < 2}
              className={`route-btn route-btn-perk ${skillLevel < 2 ? 'locked' : ''} ${recordVictor && makeBackup ? 'active' : ''
                }`}
              onClick={() => {
                if (skillLevel < 2) return;
                soundEngine.playClick();
                setRecordVictor(true);
                setMakeBackup(true);
              }}
            >
              <strong>Both: Record Offer + Secret Backup</strong>
              <span>
                {skillLevel < 2
                  ? 'Locked — Requires Strategy Lv 2+ from Day 7.'
                  : 'Maximum leverage (+40 optional pts total). Manage risk with an ally!'}
              </span>
            </button>

            <button
              type="button"
              className={`route-btn ${!recordVictor && !makeBackup ? 'active' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setRecordVictor(false);
                setMakeBackup(false);
              }}
            >
              <strong>No Covert Action — Keep Hands Visible (0% extra risk)</strong>
              <span>Safest play, though Evidence 7 will not be recorded.</span>
            </button>
          </div>
        </div>

        <div className="strat-block">
          <h4>2. Street Diversion (Allies)</h4>
          <div className="ally-pills">
            {allies?.meeraImran && (
              <button
                type="button"
                className={`btn btn-sm ${allyChoice === 'meera' ? 'btn-cyan' : 'btn-outline'}`}
                onClick={() => {
                  soundEngine.playClick();
                  setAllyChoice('meera');
                }}
              >
                Meera dims diner lights (-22% risk)
              </button>
            )}
            {allies?.elena && (
              <button
                type="button"
                className={`btn btn-sm ${allyChoice === 'elena' ? 'btn-cyan' : 'btn-outline'}`}
                onClick={() => {
                  soundEngine.playClick();
                  setAllyChoice('elena');
                }}
              >
                Elena blocks exit lane (-20% risk)
              </button>
            )}
            <button
              type="button"
              className={`btn btn-sm ${allyChoice === 'sameer' ? 'btn-cyan' : 'btn-outline'}`}
              onClick={() => {
                soundEngine.playClick();
                setAllyChoice('sameer');
              }}
            >
              Sameer waits in back alley (-12% risk)
            </button>
          </div>
        </div>

        <div className="strat-block">
          <h4>3. Exit Tactic</h4>
          <div className="exit-tactics">
            {(
              [
                {
                  id: 'stall',
                  label: 'Stall while Kabir & Maya prep the release',
                  desc: 'Lowest risk, buys time.',
                },
                {
                  id: 'bluff',
                  label: 'Accept and bluff with a dummy copy',
                  desc: 'Moderate risk, keeps Victor confident.',
                },
                {
                  id: 'refuse',
                  label: 'Refuse Victor openly and walk out',
                  desc: 'Direct confrontation; high alert.',
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`route-btn ${exitTactic === t.id ? 'active' : ''}`}
                onClick={() => {
                  soundEngine.playClick();
                  setExitTactic(t.id);
                }}
              >
                <strong>{t.label}</strong>
                <span>{t.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-lg" onClick={submitMission}>
        Execute Diner Exit
      </button>
    </div>
  );
};

