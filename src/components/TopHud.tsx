'use client';

import React, { useEffect, useState } from 'react';
import storyData from '../../data/story.json';
import { getTrustBand, SCORING } from '../engine/scoring';
import { GameState } from '../types';

interface Props {
  state: GameState;
  muted: boolean;
  teamCode?: string;
  teamName?: string;
  leaderboardEnabled?: boolean;
  onOpenLeaderboard?: () => void;
  onLogout?: () => void;
  onToggleMute: () => void;
  onOpenMap: () => void;
  onOpenBoard: () => void;
  onOpenDossier: () => void;
  onGoTitle: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TopHud: React.FC<Props> = ({
  state,
  muted,
  teamCode,
  teamName,
  leaderboardEnabled,
  onOpenLeaderboard,
  onLogout,
  onToggleMute,
  onOpenMap,
  onOpenBoard,
  onOpenDossier,
  onGoTitle,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!state.shiftStartedAt || state.shiftEndedAt) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [state.shiftStartedAt, state.shiftEndedAt]);

  const elapsedSec = state.shiftStartedAt
    ? Math.max(0, Math.round(((state.shiftEndedAt ?? nowMs) - state.shiftStartedAt) / 1000))
    : 0;

  const cleanCount = Object.values(state.missions).filter((m) => m && m.clean).length;
  const trustBand = getTrustBand(state.trust);

  let clockLabel = 'INFOCITY';
  if (state.phase === 'prologue') clockLabel = 'PROLOGUE · MIDNIGHT';
  else if (state.phase === 'creation') clockLabel = 'SAMEER’S GARAGE';
  else if (state.phase === 'case_brief') clockLabel = 'CASE #NC-04 BRIEFING';
  else if (state.phase === 'act1_day') {
    const d = storyData.act1Days[state.currentDay - 1];
    clockLabel = `DAY ${state.currentDay}/7 · ${d?.shiftClock ?? 'NIGHT'}`;
  } else if (state.phase === 'the_call') clockLabel = '11:00 PM · THE CALL';
  else if (state.phase === 'act2_mission') {
    const m = storyData.act2Missions[state.currentMission - 1];
    clockLabel = `M${state.currentMission}/7 · ${m?.time ?? 'NIGHT'}`;
  } else if (state.phase === 'act3_reveal') clockLabel = 'ACT III · 4:45 AM';
  else if (state.phase === 'results') clockLabel = 'SHIFT COMPLETE';

  const showCaseFileBtn =
    state.phase !== 'title' && state.phase !== 'prologue';

  return (
    <header className="top-hud">
      <div className="hud-top-row">
        <div className="hud-logo-college-wrap">
          <img
            src="/images/college-logo.png"
            alt="KIIT School of Management"
            className="hud-logo-college"
          />
        </div>
        <div className="hud-left">
          <button type="button" className="brand-btn" onClick={onGoTitle} title="Shift Overview">
            <span className="brand-optix">OPTIX</span>
            <span className="brand-title">CTRL + ALT + ESCAPE</span>
          </button>
          {teamCode && (
            <span className="hud-stat" title={teamName || teamCode}>
              {teamCode}
            </span>
          )}
          <span className="hud-clock">{clockLabel}</span>
          {state.shiftStartedAt && (
            <span className="hud-stat hud-evidence" title="Shift Elapsed Timer">
              ⏱ {formatDuration(elapsedSec)}
            </span>
          )}
        </div>
        <div className="hud-logo-club-wrap">
          <img
            src="/images/club-logo.jpg"
            alt="OPTIX Ahead of Time"
            className="hud-logo-club"
          />
        </div>
      </div>

      <div className="hud-right">
        {state.phase !== 'title' && state.phase !== 'prologue' && (
          <>
            <span className="hud-stat" title="Taxi Earnings">
              {SCORING.meta.currencySymbol}
              {state.money.toLocaleString('en-IN')}
            </span>
            <span className="hud-stat hud-trust" title={`Trust (${trustBand.label})`}>
              Trust: {state.trust} ({trustBand.label})
            </span>
            {(state.phase === 'act2_mission' ||
              state.phase === 'act3_reveal' ||
              state.phase === 'results') && (
                <span className="hud-stat hud-evidence" title="Clean Evidence Collected">
                  Clean: {cleanCount}/7
                </span>
              )}
          </>
        )}

        {showCaseFileBtn && (
          <>
            <button type="button" className="btn btn-xs btn-purple" onClick={onOpenMap}>
              🗺 City Map
            </button>
            <button type="button" className="btn btn-xs btn-cyan" onClick={onOpenBoard}>
              📌 Evidence
            </button>
            <button type="button" className="btn btn-xs btn-amber" onClick={onOpenDossier}>
              📁 Case File
            </button>
          </>
        )}

        {leaderboardEnabled && onOpenLeaderboard && (
          <button type="button" className="btn btn-xs btn-amber" onClick={onOpenLeaderboard}>
            🏆 Standings
          </button>
        )}

        <button
          type="button"
          className={`btn btn-xs ${muted ? 'btn-warn' : 'btn-outline'}`}
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? '🔇 Muted' : '🔊 Audio'}
        </button>

        {onLogout && (
          <button type="button" className="btn btn-xs btn-warn" onClick={onLogout}>
            Logout
          </button>
        )}
      </div>
    </header>
  );
};
