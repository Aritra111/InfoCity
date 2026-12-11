'use client';

import React, { useState } from 'react';
import caseData from '../../data/case.json';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { getTrustBand } from '../engine/scoring';
import { GameState } from '../types';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';
import { EvidenceBoard } from './EvidenceBoard';
import { NovaCityMap } from './NovaCityMap';

export type DossierTab = 'map' | 'board' | 'brief' | 'poi' | 'evidence';

interface Props {
  state: GameState;
  initialTab?: DossierTab;
  onClose: () => void;
}

function isPoiUnlocked(unlock: string, state: GameState): boolean {
  if (unlock === 'creation') return true;
  if (
    state.phase === 'the_call' ||
    state.phase === 'act2_mission' ||
    state.phase === 'act3_reveal' ||
    state.phase === 'results'
  ) {
    return true;
  }
  if (unlock.startsWith('day')) {
    const dayNum = Number(unlock.replace('day', ''));
    return state.currentDay >= dayNum;
  }
  return false;
}

export const CaseDossierModal: React.FC<Props> = ({
  state,
  initialTab = 'board',
  onClose,
}) => {
  const [tab, setTab] = useState<DossierTab>(initialTab);
  const trustBand = getTrustBand(state.trust);
  const inAct2OrLater =
    state.phase === 'act2_mission' ||
    state.phase === 'act3_reveal' ||
    state.phase === 'results';

  const missionRecords = Object.values(state.missions).filter(Boolean);
  const seenDays = storyData.act1Days.filter((d) =>
    inAct2OrLater || state.phase === 'the_call' ? true : d.day <= state.currentDay
  );

  return (
    <div className="dossier-backdrop" role="dialog" aria-modal="true" aria-label="Case File">
      <div className="dossier-modal">
        <div className="dossier-header">
          <div>
            <span className="badge badge-amber">{caseData.caseId}</span>
            <h3>{caseData.caseTitle}</h3>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
          >
            ✕ Close
          </button>
        </div>

        <div className="dossier-tabs">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'map' ? 'btn-purple' : 'btn-outline'}`}
            onClick={() => {
              soundEngine.playClick();
              setTab('map');
            }}
          >
            🗺 InfoCity Map
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'board' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => {
              soundEngine.playClick();
              setTab('board');
            }}
          >
            📌 Evidence Board
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'brief' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => {
              soundEngine.playClick();
              setTab('brief');
            }}
          >
            Case Brief
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'poi' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => {
              soundEngine.playClick();
              setTab('poi');
            }}
          >
            Characters (
            {caseData.personsOfInterest.filter((p) => isPoiUnlocked(p.unlock, state)).length}/12)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'evidence' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => {
              soundEngine.playClick();
              setTab('evidence');
            }}
          >
            Sightings &amp; Logs
          </button>
        </div>

        <div className="dossier-body">
          {tab === 'map' && <NovaCityMap state={state} />}

          {tab === 'board' && <EvidenceBoard state={state} />}

          {tab === 'brief' && (
            <div className="dossier-section">
              <p className="story-narrative">{caseData.openingSummary}</p>
              {inAct2OrLater && (
                <div className="watcher-box">
                  <span className="badge badge-amber">ACT II UPDATE · PROJECT LANTERN</span>
                  <p>{caseData.act2BriefUpdate}</p>
                  <div className="muted-copy">
                    Adrian&apos;s Trust: <strong>{state.trust}/100 ({trustBand.label})</strong> —{' '}
                    {trustBand.summary}
                  </div>
                </div>
              )}

              <div className="case-objectives-grid">
                {caseData.objectives.map((obj, idx) => (
                  <div key={obj.id} className="objective-card">
                    <span className="obj-num">0{idx + 1}</span>
                    <strong>{obj.title}</strong>
                    <p>{obj.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'poi' && (
            <div className="poi-dossier-grid">
              {caseData.personsOfInterest.map((person) => {
                const unlocked = isPoiUnlocked(person.unlock, state);
                return (
                  <div key={person.id} className={`poi-card ${unlocked ? '' : 'locked'}`}>
                    {unlocked ? (
                      <CharacterPortrait
                        characterId={person.id as CharacterId}
                        alt={person.name}
                        size="md"
                      />
                    ) : (
                      <div className="poi-locked-avatar">?</div>
                    )}
                    <div className="poi-info">
                      <strong>{unlocked ? person.name : 'Unknown Contact'}</strong>
                      <span className="poi-role">
                        {unlocked ? person.role : `Unlocks ${person.unlock}`}
                      </span>
                      <p>
                        {unlocked ? person.bio : 'Continue the shift to encounter this figure.'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'evidence' && (
            <div className="dossier-section">
              <h4>Night Evidence Locker ({missionRecords.length}/7)</h4>
              {missionRecords.length === 0 ? (
                <p className="muted-copy">No night mission evidence secured yet.</p>
              ) : (
                <div className="choice-stack">
                  {missionRecords.map((m) =>
                    m ? (
                      <div key={m.mission} className={`evidence-card ${m.clean ? 'clean' : 'damaged'}`}>
                        <div className="evidence-top">
                          <strong>{m.evidenceTitle}</strong>
                          <span className={`badge ${m.clean ? 'badge-cyan' : 'badge-warn'}`}>
                            {m.clean ? 'CLEAN' : 'DAMAGED'}
                          </span>
                        </div>
                        <p>{m.evidenceSummary}</p>
                      </div>
                    ) : null
                  )}
                </div>
              )}

              <h4>Watcher &amp; Pager Log</h4>
              <div className="choice-stack">
                {seenDays.map((d) => (
                  <div key={d.day} className="pager-box">
                    <div className="pager-header">
                      <span>
                        DAY {d.day} · {d.location.toUpperCase()}
                      </span>
                    </div>
                    <p className="muted-copy">{d.watcherSign}</p>
                    <p className="pager-text">“{d.anonymousMessage}”</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
