'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { computeWeightedRating } from '../engine/scoring';
import { loadArcadeBestScores, saveArcadeBestScore } from '../engine/storage';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { MiniGameMetrics, SkillId } from '../types';

interface Props {
  unlockedSkills: SkillId[];
  onBack: () => void;
}

export const ArcadeScreen: React.FC<Props> = ({ unlockedSkills, onBack }) => {
  const [selectedSkill, setSelectedSkill] = useState<SkillId | null>(null);
  const [mode, setMode] = useState<'training' | 'mission'>('training');
  const [simLevel, setSimLevel] = useState<1 | 2 | 3>(2);
  const [lastResult, setLastResult] = useState<number | null>(null);
  const [bests, setBests] = useState<Partial<Record<SkillId, number>>>(() =>
    loadArcadeBestScores()
  );

  const handleComplete = (skillId: SkillId, metrics: MiniGameMetrics) => {
    const rating = computeWeightedRating(metrics);
    saveArcadeBestScore(skillId, rating);
    setBests(loadArcadeBestScores());
    setLastResult(Math.round(rating));
  };

  if (selectedSkill) {
    const meta = storyData.skills.find((s) => s.id === selectedSkill)!;
    return (
      <section className="scene-panel">
        <div className="arcade-top">
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => {
              soundEngine.playClick();
              setSelectedSkill(null);
              setLastResult(null);
            }}
          >
            ← All 7 Mini-Games
          </button>
          <span className="badge badge-cyan">ARCADE REPLAY · {meta.name}</span>
        </div>

        {lastResult !== null ? (
          <div className="outcome-card">
            <h3>Practice Run Rating: {lastResult} / 100</h3>
            <p className="muted-copy">Personal Best: {bests[selectedSkill] ?? lastResult} / 100</p>
            <div className="results-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  soundEngine.playClick();
                  setLastResult(null);
                }}
              >
                Play Again
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedSkill(null);
                  setLastResult(null);
                }}
              >
                Pick Another Skill
              </button>
            </div>
          </div>
        ) : (
          <MiniGameHost
            key={`${selectedSkill}-${mode}-${simLevel}`}
            skillId={selectedSkill}
            mode={mode}
            skillLevel={simLevel}
            allies={{ elena: true, maya: true, kabirTrace: true, zara: true, meeraImran: true }}
            onComplete={(m) => handleComplete(selectedSkill, m)}
          />
        )}
      </section>
    );
  }

  return (
    <section className="scene-panel">
      <div className="arcade-top">
        <button
          type="button"
          className="btn btn-sm btn-outline"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
        >
          ← Back to Game
        </button>
        <span className="badge badge-cyan">SKILL ARCADE · REPLAYABLE CHALLENGES</span>
      </div>

      <h2>InfoCity Skill Challenges</h2>
      <p className="muted-copy">
        Replay any of the seven skill mini-games in Training or Night Mission mode.{' '}
        {unlockedSkills.length > 0
          ? `Story unlocked: ${unlockedSkills.length}/7.`
          : 'All 7 challenges are open for practice.'}
      </p>

      <div className="arcade-controls">
        <div className="pill-switch">
          <button
            type="button"
            className={`btn btn-sm ${mode === 'training' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => setMode('training')}
          >
            Act I · Training
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'mission' ? 'btn-cyan' : 'btn-outline'}`}
            onClick={() => setMode('mission')}
          >
            Act II · Night Mission
          </button>
        </div>

        {mode === 'mission' && (
          <div className="pill-switch">
            {([1, 2, 3] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                className={`btn btn-sm ${simLevel === lv ? 'btn-amber' : 'btn-outline'}`}
                onClick={() => setSimLevel(lv)}
              >
                Lv {lv}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="arcade-grid">
        {storyData.skills.map((sk) => {
          const sid = sk.id as SkillId;
          const best = bests[sid];
          return (
            <button
              key={sid}
              type="button"
              className="arcade-tile"
              onClick={() => {
                soundEngine.playClick();
                setSelectedSkill(sid);
              }}
            >
              <span className="badge badge-amber">{sk.short}</span>
              <strong>{sk.name}</strong>
              <span className="muted-copy">
                {best !== undefined ? `Best Rating: ${best}/100` : 'No practice run yet'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

