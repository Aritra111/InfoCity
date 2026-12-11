'use client';

import React from 'react';
import caseData from '../../data/case.json';
import { soundEngine } from '../audio/soundEngine';
import { GameState } from '../types';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';

interface Props {
  state: GameState;
  onBeginDay1: () => void;
}

export const CaseBriefScreen: React.FC<Props> = ({ state, onBeginDay1 }) => {
  const driverId = (`driver_${Math.min(2, Math.max(0, state.player.avatarIndex))}`) as CharacterId;

  return (
    <section className="scene-panel case-brief-panel">
      <div className="panel-header">
        <span className="badge badge-amber">
          {caseData.caseId} · {caseData.classification}
        </span>
        <h2>{caseData.caseTitle}</h2>
        <p className="muted-copy">
          Found inside the glovebox of <strong>{state.player.plate}</strong> before your first shift.
        </p>
      </div>

      <div className="case-hero-row">
        <div className="case-driver-badge">
          <CharacterPortrait characterId={driverId} alt={state.player.name} size="lg" />
          <div className="case-driver-meta">
            <strong>{state.player.name || 'Night Driver'}</strong>
            <span>Plate {state.player.plate}</span>
            <span>Garage Bay #04</span>
          </div>
        </div>

        <div className="case-clipping-card">
          <div className="clipping-stamp">ARCHIVE CLIPPING · 6 MONTHS AGO</div>
          <h3>{caseData.headline}</h3>
          <p className="story-narrative">{caseData.openingSummary}</p>
        </div>
      </div>

      <div className="case-objectives-grid">
        {caseData.objectives.map((obj, idx) => (
          <div key={obj.id} className="objective-card">
            <span className="obj-num">0{idx + 1}</span>
            <strong>{obj.title}</strong>
            <p>{obj.detail}</p>
          </div>
        ))}
      </div>

      <div className="case-contacts-preview">
        <span className="badge badge-cyan">INITIAL CASE CONTACTS</span>
        <div className="poi-mini-row">
          <div className="poi-mini-card">
            <CharacterPortrait characterId="sameer" alt="Sameer" size="sm" />
            <div>
              <strong>Sameer</strong>
              <span>Garage Mechanic</span>
            </div>
          </div>
          <div className="poi-mini-card">
            <CharacterPortrait characterId="rohan" alt="Rohan" size="sm" />
            <div>
              <strong>Rohan</strong>
              <span>Day 1 Contact · Old Quarter Gym</span>
            </div>
          </div>
          <div className="poi-mini-card unknown">
            <div className="unknown-slot">?</div>
            <div>
              <strong>Silver Sedan</strong>
              <span>Unidentified Surveillance</span>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg"
        onClick={() => {
          soundEngine.playClick();
          onBeginDay1();
        }}
      >
        Accept Case &amp; Start Day 1 →
      </button>
    </section>
  );
};

