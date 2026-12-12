'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { computeScoreSummary, getTrustBand } from '../engine/scoring';
import { EndingId, GameState } from '../types';
import { AtmosphereBar } from './AtmosphereBar';
import { CharacterId, CharacterPortrait, resolveSpeakerCharacterId } from './CharacterPortrait';

interface Props {
  state: GameState;
  onChooseEnding: (ending: EndingId) => void;
}

const PHOTO_ITEMS: { label: string; charId: CharacterId }[] = [
  { label: '1 · Old Quarter Gym', charId: 'rohan' },
  { label: '2 · Downtown Circuit', charId: 'elena' },
  { label: '3 · Detective Agency', charId: 'maya' },
  { label: '4 · Basement Tech Lab', charId: 'kabir' },
  { label: '5 · Neon Rooftop', charId: 'nisha' },
  { label: '6 · Zara’s Nightclub', charId: 'zara' },
  { label: '7 · Old Quarter Diner', charId: 'victor' },
];

export const Act3Screen: React.FC<Props> = ({ state, onChooseEnding }) => {
  const [step, setStep] = useState<'briefcase' | 'eighth_photo' | 'decision'>('briefcase');
  const [challenged, setChallenged] = useState(false);

  const summary = computeScoreSummary(state);
  const trustBand = getTrustBand(state.trust);
  const canChallenge =
    state.flags.creatorRecovered ||
    state.flags.zaraFullStory ||
    state.flags.m3HandwritingSpotted ||
    state.flags.pressedAdrianM4 ||
    state.flags.listenedToImran;

  return (
    <section className="scene-panel act3-panel scene-enter">
      <AtmosphereBar
        clock={storyData.act3.time}
        weather={storyData.act3.weather}
        radioChatter={storyData.act3.radioChatter}
        adrianNote={`Standing beneath the lone lit tower from Day 5 · Trust: ${trustBand.label}`}
        isAct2OrLater={true}
        state={state}
      />

      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(/images/environments/corporate.jpg)` }}
      >
        <div className="location-hero-overlay">
          <span className="badge badge-amber">ACT III · {storyData.act3.time} · ABANDONED TOWER</span>
          <h2>{storyData.act3.title}</h2>
          <span className="env-ambience-tag">Lone Lit Window Overlooking InfoCity</span>
        </div>
      </div>

      <p className="muted-copy">{storyData.act3.arrival}</p>

      {step === 'briefcase' && (
        <div className="story-step">
          <p className="story-narrative">{storyData.act3.sevenPhotos}</p>

          <div className="polaroid-grid">
            {PHOTO_ITEMS.map((item, i) => (
              <div key={item.label} className="polaroid-card">
                <div className="polaroid-photo-wrap">
                  <CharacterPortrait characterId={item.charId} alt={item.label} size="md" />
                  <span className="polaroid-badge">
                    #{i + 1} · {state.player.plate}
                  </span>
                </div>
                <div className="polaroid-caption">{item.label}</div>
              </div>
            ))}
          </div>

          <div className="transcript-stack">
            {storyData.act3.dialogue.map((line, i) => {
              const charId = resolveSpeakerCharacterId(line.speaker, state.player.avatarIndex);
              return (
                <div
                  key={i}
                  className={`dialogue-box compact ${charId ? 'dialogue-with-portrait' : ''} ${line.speaker === 'Player' ? 'player-line' : ''
                    }`}
                >
                  {charId && (
                    <CharacterPortrait characterId={charId} alt={line.speaker} size="sm" />
                  )}
                  <div>
                    <div className="speaker-tag">
                      {line.speaker === 'Player' ? state.player.name : line.speaker}
                    </div>
                    <p className="dialogue-text">“{line.text}”</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playShutter();
              setStep('eighth_photo');
            }}
          >
            Flip the Eighth Photograph →
          </button>
        </div>
      )}

      {step === 'eighth_photo' && (
        <div className="story-step">
          <div className="eighth-photo-card">
            <span className="badge badge-warn">PHOTOGRAPH #8 · IMRAN QURESHI</span>
            <div className="brief-with-portrait">
              <CharacterPortrait characterId="imran" alt="Imran Qureshi" size="lg" />
              <p className="story-narrative">{storyData.act3.eighthPhoto}</p>
            </div>
          </div>

          {canChallenge && !challenged && (
            <button
              type="button"
              className="btn btn-amber"
              onClick={() => {
                soundEngine.playWarn();
                setChallenged(true);
              }}
            >
              Challenge Adrian With Your Clues
            </button>
          )}

          {challenged && (
            <div className="transcript-stack">
              {storyData.act3.challengeDialogue.map((line, i) => {
                const charId = resolveSpeakerCharacterId(line.speaker, state.player.avatarIndex);
                return (
                  <div
                    key={i}
                    className={`dialogue-box compact ${charId ? 'dialogue-with-portrait' : ''} ${line.speaker === 'Player' ? 'player-line' : ''
                      }`}
                  >
                    {charId && (
                      <CharacterPortrait characterId={charId} alt={line.speaker} size="sm" />
                    )}
                    <div>
                      <div className="speaker-tag">
                        {line.speaker === 'Player' ? state.player.name : line.speaker}
                      </div>
                      <p className="dialogue-text">“{line.text}”</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {state.flags.listenedToImran && (
            <div className="pager-box">
              <div className="pager-header">
                <span>💡 IMRAN&apos;S WARNING RECALLED</span>
                <span className="pager-time">+20 PTS</span>
              </div>
              <p className="pager-text">{storyData.act3.imranWarningReturn}</p>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              setStep('decision');
            }}
          >
            Make Your Final Choice →
          </button>
        </div>
      )}

      {step === 'decision' && (
        <div className="story-step">
          <div className="choice-scene-box">
            <span className="badge badge-cyan">DAWN APPROACHES · CHOOSE YOUR ENDING</span>
            <div className="brief-with-portrait">
              <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="md" />
              <p className="story-narrative">
                Adrian holds out his hand for the evidence. Clean Evidence Secured:{' '}
                <strong>{summary.cleanEvidenceCount}/7</strong>
                {state.flags.secretBackup ? ' · Secret Backup Encrypted ✓' : ''}. No ending awards
                bonus points—decide what InfoCity deserves.
              </p>
            </div>
          </div>

          <div className="choice-stack">
            <button
              type="button"
              className="story-choice-btn ending-btn"
              onClick={() => {
                soundEngine.playClick();
                onChooseEnding('A');
              }}
            >
              <div className="choice-row-top">
                <strong>Ending A: Complete the Assignment</strong>
                <span className="fare-tag">₹25,00,000</span>
              </div>
              <span className="choice-hint">
                Hand over the briefcase to Adrian and take the payout.
                {state.flags.listenedToImran
                  ? ' (Imran’s warning: you know to insist on cash.)'
                  : ' (Take the standard account transfer.)'}
              </span>
            </button>

            <button
              type="button"
              className="story-choice-btn ending-btn"
              onClick={() => {
                soundEngine.playClick();
                onChooseEnding('B');
              }}
            >
              <div className="choice-row-top">
                <strong>Ending B: Reveal the Truth</strong>
                <span className="fare-tag">{summary.cleanEvidenceCount}/7 Clean</span>
              </div>
              <span className="choice-hint">
                Refuse Adrian’s chair and transmit the evidence to Maya Sen
                {state.flags.secretBackup ? ' using your secret encrypted backup.' : '.'}
              </span>
            </button>

            <button
              type="button"
              className="story-choice-btn ending-btn"
              onClick={() => {
                soundEngine.playClick();
                onChooseEnding('C');
              }}
            >
              <div className="choice-row-top">
                <strong>Ending C: Walk Away</strong>
                <span className="fare-tag">Sunrise</span>
              </div>
              <span className="choice-hint">
                Leave the briefcase and the ₹25,00,000 behind and drive into the morning sun.
              </span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
