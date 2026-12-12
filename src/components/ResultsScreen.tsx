'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { computeScoreSummary, SCORING } from '../engine/scoring';
import { GameState, SkillId } from '../types';
import { downloadParticipationCertificate } from '../utils/certificate';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';

interface Props {
  state: GameState;
  accountName?: string;
  onEndGame: () => void;
}

export const ResultsScreen: React.FC<Props> = ({
  state,
  accountName,
  onEndGame,
}) => {
  const [downloadingCert, setDownloadingCert] = useState(false);
  const certificateName = (accountName || state.player.name || 'Participant').trim();
  const summary = computeScoreSummary(state);
  const driverCharId = (`driver_${Math.min(2, Math.max(0, state.player.avatarIndex))}`) as CharacterId;
  const scorePct = Math.round((summary.finalScore / SCORING.maxTotalScore) * 100);

  let endingTitle = '';
  let endingSub = '';
  let endingBody = '';
  let endingTag = '';

  if (state.selectedEnding === 'A') {
    endingTitle = storyData.act3.endings.A.title;
    endingSub = state.flags.listenedToImran
      ? 'Paid in Cash · New Owner of Lantern'
      : 'Wire Transfer Trap · Police Lights at Garage';
    endingBody = `${storyData.act3.endings.A.summary} ${state.flags.listenedToImran
      ? storyData.act3.endings.A.withWarning
      : storyData.act3.endings.A.withoutWarning
      }`;
  } else if (state.selectedEnding === 'B') {
    endingTitle = storyData.act3.endings.B.title;
    const outcomeKey = state.endingBOutcome ?? 'buried_story';
    const outcome = storyData.act3.endings.B.outcomes[outcomeKey];
    endingSub = outcome.label;
    endingBody = `${storyData.act3.endings.B.summary} ${outcome.text}`;
  } else {
    endingTitle = storyData.act3.endings.C.title;
    endingSub = 'Left the Briefcase and Money Behind';
    endingBody = `${storyData.act3.endings.C.summary} ${storyData.act3.endings.C.text}`;
    endingTag = storyData.act3.endings.C.closingTag;
  }

  return (
    <section className="scene-panel results-panel scene-enter">
      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(/images/environments/city_hero.jpg)` }}
      >
        <div className="location-hero-overlay">
          <span className="badge badge-amber">{endingTitle.toUpperCase()}</span>
          <h2>{endingSub}</h2>
          <span className="env-ambience-tag">
            Driver {state.player.name || 'Night Driver'} · Plate {state.player.plate}
          </span>
        </div>
      </div>

      <div className="ending-hero">
        <div className="brief-with-portrait">
          <CharacterPortrait characterId={driverCharId} alt={state.player.name} size="lg" />
          <div>
            <p className="story-narrative">{endingBody}</p>
            {endingTag && <div className="closing-tag">{endingTag}</div>}
          </div>
        </div>
      </div>

      <div className="score-headline-grid">
        <div className="score-card primary">
          <span className="score-label">CLASSIFIED PERFORMANCE REPORT</span>
          <div className="score-big">
            {summary.finalScore} <span>/ {SCORING.maxTotalScore}</span>
          </div>
          <div className="progress-bar-slim" aria-label="Final score percentage">
            <div className="progress-fill-cyan" style={{ width: `${scorePct}%` }} />
          </div>
          <div className="score-title-badge">{summary.title}</div>
          <p className="muted-copy">{summary.tagline}</p>
        </div>

        <div className="score-card">
          <span className="score-label">CASE METRICS</span>
          <ul className="metrics-list">
            <li>
              <span>Clean Evidence</span>
              <strong>{summary.cleanEvidenceCount} / 7</strong>
            </li>
            <li>
              <span>Adrian&apos;s Trust</span>
              <strong>
                {state.trust}/100 ({summary.trustBand.label})
              </strong>
            </li>
            <li>
              <span>Total Mission Time</span>
              <strong>{summary.totalMissionMinutes} min</strong>
            </li>
            <li>
              <span>Victor&apos;s Offer Recorded</span>
              <strong>{state.flags.victorRecorded ? 'Yes' : 'No'}</strong>
            </li>
            <li>
              <span>Shift Wallet</span>
              <strong>
                {SCORING.meta.currencySymbol}
                {state.money.toLocaleString('en-IN')}
              </strong>
            </li>
          </ul>
        </div>
      </div>

      <div className="score-breakdown-bar">
        <div className="bk-item">
          <span>Training (350 max)</span>
          <strong>{summary.trainingPoints}</strong>
        </div>
        <div className="bk-item">
          <span>Missions (490 max)</span>
          <strong>{summary.missionPoints}</strong>
        </div>
        <div className="bk-item">
          <span>Optional &amp; Choices (160 max)</span>
          <strong>{summary.optionalPoints}</strong>
        </div>
      </div>

      <div className="results-tables">
        <div className="table-card">
          <h3>Act I · 7-Day Skill Progression</h3>
          <div className="mini-table">
            {storyData.act1Days.map((d) => {
              const rec = state.training[d.skillId as SkillId];
              const lv = rec?.skillLevel ?? 1;
              return (
                <div key={d.day} className="mini-row">
                  <span>
                    Day {d.day}: {d.title.replace(`Day ${d.day}: `, '')}
                  </span>
                  <span className={`badge ${lv === 3 ? 'badge-cyan' : lv === 2 ? 'badge-amber' : 'badge-warn'}`}>
                    Lv {lv}
                  </span>
                  <strong>{rec?.points ?? 0} / 50</strong>
                </div>
              );
            })}
          </div>
        </div>

        <div className="table-card">
          <h3>Act II · 7 Night Missions</h3>
          <div className="mini-table">
            {storyData.act2Missions.map((m) => {
              const rec = state.missions[m.mission];
              return (
                <div key={m.mission} className="mini-row">
                  <span>
                    M{m.mission} ({m.time})
                  </span>
                  <span className={rec?.clean ? 'text-cyan' : 'text-warn'}>
                    {rec?.clean ? 'Clean' : 'Damaged'}
                  </span>
                  <strong>{rec?.points ?? 0} / 70</strong>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="table-card">
        <h3>Optional Clues &amp; Key Choices ({summary.optionalPoints} / 160 pts)</h3>
        <div className="optional-grid">
          {summary.optionalItems.map((item) => (
            <div key={item.key} className={`opt-chip ${item.earned ? 'earned' : ''}`}>
              <span>
                {item.earned ? '✓' : '○'} {item.label}
              </span>
              <strong>+{item.points}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="results-actions">
        <button
          type="button"
          className="btn btn-cyan btn-lg"
          disabled={downloadingCert}
          onClick={async () => {
            soundEngine.playClick();
            setDownloadingCert(true);
            try {
              await downloadParticipationCertificate(certificateName);
            } finally {
              setDownloadingCert(false);
            }
          }}
        >
          {downloadingCert ? 'Generating Certificate...' : 'Download Certificate'}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => {
            soundEngine.playClick();
            onEndGame();
          }}
        >
          End Game
        </button>
      </div>
    </section>
  );
};
