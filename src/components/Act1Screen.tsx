'use client';

import React from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { SCORING } from '../engine/scoring';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { GameState, MiniGameMetrics, SkillId } from '../types';
import { SKILL_ENVIRONMENTS } from '../utils/environments';
import { AtmosphereBar } from './AtmosphereBar';
import { CharacterPortrait, resolveSpeakerCharacterId } from './CharacterPortrait';

interface Props {
  state: GameState;
  onSelectFare: (fareAmount: number, note: string) => void;
  onCompleteTraining: (skillId: SkillId, metrics: MiniGameMetrics) => void;
  onAdvanceFromWatcher: () => void;
  onSelectChoice: (choiceId: string) => void;
  onNextDay: () => void;
}

export const Act1Screen: React.FC<Props> = ({
  state,
  onSelectFare,
  onCompleteTraining,
  onAdvanceFromWatcher,
  onSelectChoice,
  onNextDay,
}) => {
  const dayData = storyData.act1Days[state.currentDay - 1];
  const skillId = dayData.skillId as SkillId;
  const skillMeta = storyData.skills.find((s) => s.id === skillId)!;
  const envMeta = SKILL_ENVIRONMENTS[skillId];
  const trainingRec = state.training[skillId];
  const trainerCharId = resolveSpeakerCharacterId(dayData.trainer, state.player.avatarIndex);

  const watcherSpeakerCharId =
    'watcherLine' in dayData && dayData.watcherLine
      ? resolveSpeakerCharacterId(dayData.watcherLine.speaker, state.player.avatarIndex)
      : null;

  const currentOptKey = dayData.choices.find((c) => c.optionalKey)?.optionalKey;
  const gainedOptionalToday = currentOptKey ? Boolean(state.optionalEarned[currentOptKey]) : false;

  let memoryNote: string | null = null;
  if (dayData.day === 2 && state.flags.day1Violent) {
    memoryNote = 'The silver sedan noted your street brawl outside the gym last night.';
  } else if (dayData.day === 2 && state.flags.day1StrategyBonus) {
    memoryNote = 'Your calm restraint outside Rohan’s gym sharpened your instincts for tonight.';
  } else if (dayData.day >= 4 && state.allies.maya) {
    memoryNote =
      'Word is circulating in the press district that Cab #729 returned a lost wallet intact.';
  } else if (dayData.day >= 5 && state.flags.day4TrackerRemoved) {
    memoryNote =
      'Since you ripped out the meter tracker, whoever was logging your cab knows you spotted them.';
  } else if (dayData.day >= 5 && state.allies.kabirTrace) {
    memoryNote = 'Kabir’s trace is still quietly running inside your fare meter.';
  }

  const bannerImg =
    state.act1Step === 'fare' ? '/images/environments/taxi_cabin.jpg' : envMeta.image;
  const bannerLabel =
    state.act1Step === 'fare'
      ? `INSIDE CAB ${state.player.plate || 'NV-04-729'} · NIGHT FARE DISPATCH`
      : envMeta.districtTag;

  return (
    <section className="scene-panel scene-enter">
      <AtmosphereBar
        clock={dayData.shiftClock}
        weather={dayData.weather}
        radioChatter={dayData.radioChatter}
        adrianNote={dayData.adrianPresence}
        isAct2OrLater={false}
        state={state}
      />

      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(${bannerImg})` }}
      >
        <div className="location-hero-overlay">
          <div className="day-stepper">
            {storyData.act1Days.map((d) => (
              <span
                key={d.day}
                className={`step-pill ${d.day === state.currentDay ? 'current' : d.day < state.currentDay ? 'done' : ''
                  }`}
              >
                D{d.day}
              </span>
            ))}
          </div>
          <span className="badge badge-cyan">{bannerLabel}</span>
          <h2>
            {dayData.title} — {skillMeta.name}
          </h2>
          <span className="env-ambience-tag">
            {state.act1Step === 'fare' ? 'Rain-Streaked Windshield & Fare Meter' : envMeta.ambienceLabel}
          </span>
        </div>
      </div>

      {state.act1Step === 'fare' && (
        <div className="story-step">
          <div className="recap-card">
            <span className="badge badge-amber">SHIFT RECAP</span>
            <p>{dayData.recap}</p>
            {memoryNote && <p className="memory-callout">💭 {memoryNote}</p>}
          </div>

          <p className="story-narrative">{dayData.farePrompt}</p>

          <div className="transcript-stack">
            {dayData.passengerDialogue.map((line, i) => (
              <div key={i} className="dialogue-box compact">
                <div className="speaker-tag">Rear Seat · {line.speaker}</div>
                <p className="dialogue-text">“{line.text}”</p>
              </div>
            ))}
          </div>

          <div className="rent-progress">
            <span>
              Garage Rent Saved: {SCORING.meta.currencySymbol}
              {state.money.toLocaleString('en-IN')} / {SCORING.meta.currencySymbol}
              {SCORING.economy.garageRentDue.toLocaleString('en-IN')}
            </span>
            <div className="progress-bar-slim">
              <div
                className="progress-fill-cyan"
                style={{
                  width: `${Math.min(100, Math.round((state.money / SCORING.economy.garageRentDue) * 100))}%`,
                }}
              />
            </div>
          </div>

          <div className="choice-stack">
            {dayData.fareOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="story-choice-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectFare(opt.fare, opt.note);
                }}
              >
                <div className="choice-row-top">
                  <strong>{opt.label}</strong>
                  <span className="fare-tag">
                    +{SCORING.meta.currencySymbol}
                    {opt.fare}
                  </span>
                </div>
                <span className="choice-hint">{opt.note}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {state.act1Step === 'training' && (
        <div className="story-step">
          {state.lastChoiceSummary && <div className="toast-note">{state.lastChoiceSummary}</div>}
          <div className="dialogue-box dialogue-with-portrait compact">
            {trainerCharId && (
              <CharacterPortrait characterId={trainerCharId} alt={dayData.trainer} size="md" />
            )}
            <div>
              <div className="speaker-tag">District Trainer · {dayData.trainer}</div>
              <p className="dialogue-text">{dayData.trainingBrief}</p>
            </div>
          </div>

          <MiniGameHost
            skillId={skillId}
            mode="training"
            skillLevel={1}
            playerName={state.player.name}
            playerAvatarIndex={state.player.avatarIndex}
            onComplete={(metrics) => onCompleteTraining(skillId, metrics)}
          />
        </div>
      )}

      {state.act1Step === 'watcher_message' && (
        <div className="story-step">
          {trainingRec && (
            <div className="result-banner">
              <div>
                <span className="badge badge-amber">Training Complete</span>
                <h4>
                  {skillMeta.name}: Level {trainingRec.skillLevel} Unlocked
                </h4>
              </div>
              <div className="result-metrics">
                <span>Rating: {trainingRec.rating}/100</span>
                <span>+{trainingRec.points} pts</span>
              </div>
            </div>
          )}

          <div className="watcher-box">
            <span className="badge badge-warn">Someone Is Watching</span>
            <p>{dayData.watcherSign}</p>
            <p className="muted-copy">{dayData.adrianPresence}</p>
            {'watcherLine' in dayData && dayData.watcherLine && (
              <div className="dialogue-box dialogue-with-portrait compact">
                {watcherSpeakerCharId && (
                  <CharacterPortrait
                    characterId={watcherSpeakerCharId}
                    alt={dayData.watcherLine.speaker}
                    size="md"
                  />
                )}
                <div>
                  <div className="speaker-tag">{dayData.watcherLine.speaker}</div>
                  <p className="dialogue-text">“{dayData.watcherLine.text}”</p>
                </div>
              </div>
            )}
          </div>

          <div className="pager-box">
            <div className="pager-header">
              <span>📟 ANONYMOUS MESSAGE</span>
              <span className="pager-time">MIDNIGHT</span>
            </div>
            <p className="pager-text">“{dayData.anonymousMessage}”</p>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              onAdvanceFromWatcher();
            }}
          >
            Continue Shift →
          </button>
        </div>
      )}

      {state.act1Step === 'choice' && (
        <div className="story-step">
          <div className="choice-scene-box">
            <span className="badge badge-cyan">NIGHT DECISION</span>
            <p className="story-narrative">{dayData.choicePrompt}</p>
          </div>

          <div className="choice-stack">
            {dayData.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                className="story-choice-btn"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectChoice(c.id);
                }}
              >
                <div className="choice-row-top">
                  <strong>{c.label}</strong>
                  {c.fareDelta !== 0 && (
                    <span className={`fare-tag ${c.fareDelta < 0 ? 'cost' : ''}`}>
                      {c.fareDelta > 0
                        ? `+${SCORING.meta.currencySymbol}${c.fareDelta}`
                        : `-${SCORING.meta.currencySymbol}${Math.abs(c.fareDelta)}`}
                    </span>
                  )}
                </div>
                <span className="choice-hint">{c.hint}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {state.act1Step === 'day_summary' && (
        <div className="story-step">
          <div className="outcome-card">
            <span className="badge badge-cyan">Day {dayData.day} Debrief</span>
            <p className="story-narrative">{state.lastChoiceSummary}</p>

            <div className="debrief-checklist">
              <div className="debrief-item gained">
                ✓ <strong>Gained:</strong> {skillMeta.name} Lv {trainingRec?.skillLevel ?? 1} (
                {trainingRec?.points ?? 0}/50 pts)
              </div>
              {gainedOptionalToday ? (
                <div className="debrief-item gained">
                  ✓ <strong>Key Choice Bonus (+10 pts):</strong> Earned trust &amp; city goodwill.
                </div>
              ) : (
                <div className="debrief-item missed">
                  ○ <strong>Missed Bonus:</strong> Choosing caution or cooperation would have
                  earned +10 optional pts and stronger future support.
                </div>
              )}
              {dayData.day === 1 && state.flags.day1StrategyBonus && (
                <div className="debrief-item gained">
                  ✓ <strong>Carryover Perk:</strong> Restraint adds +10 rating to Day 7 Strategy.
                </div>
              )}
              {dayData.day === 7 && state.flags.listenedToImran && (
                <div className="debrief-item gained">
                  ✓ <strong>Vital Warning Unlocked:</strong> Imran warned you about the account
                  name trap.
                </div>
              )}
            </div>

            {trainingRec && (
              <div className="summary-mini-grid">
                <div className="mini-stat">
                  <span>{skillMeta.name}</span>
                  <strong>Level {trainingRec.skillLevel}</strong>
                </div>
                <div className="mini-stat">
                  <span>Day Score</span>
                  <strong>{trainingRec.points} / 50</strong>
                </div>
                <div className="mini-stat">
                  <span>Trust</span>
                  <strong>{state.trust} / 100</strong>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              onNextDay();
            }}
          >
            {state.currentDay < 7
              ? `Start Day ${state.currentDay + 1} →`
              : 'Count Seven Days of Earnings →'}
          </button>
        </div>
      )}
    </section>
  );
};
