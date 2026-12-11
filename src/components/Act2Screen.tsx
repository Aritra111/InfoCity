'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { getTrustBand } from '../engine/scoring';
import { MiniGameHost } from '../minigames/MiniGameHost';
import { GameState, MiniGameMetrics, SkillId } from '../types';
import { SKILL_ENVIRONMENTS } from '../utils/environments';
import { AtmosphereBar } from './AtmosphereBar';
import { CharacterId, CharacterPortrait, resolveSpeakerCharacterId } from './CharacterPortrait';

interface Props {
  state: GameState;
  onStartMissionMiniGame: () => void;
  onCompleteMission: (missionNumber: number, skillId: SkillId, metrics: MiniGameMetrics) => void;
  onResolveConfrontation: (pressAdrian: boolean) => void;
  onNextMission: () => void;
}

const MISSION_CONTACTS: Record<number, { id: CharacterId; label: string; title: string } | undefined> = {
  3: { id: 'maya', label: 'Maya Sen', title: 'Investigative Reporter' },
  4: { id: 'kabir', label: 'Kabir Rao', title: 'Signal Analyst' },
  6: { id: 'zara', label: 'Zara Khan', title: 'Nightclub Informant' },
  7: { id: 'victor', label: 'Victor Hale', title: 'Hale Meridian CEO' },
};

function getMissionMemoryCallbacks(missionNum: number, state: GameState): { speaker: string; text: string }[] {
  const lines: { speaker: string; text: string }[] = [];

  if (missionNum === 1) {
    if (state.flags.day1Violent) {
      lines.push({
        speaker: 'Adrian',
        text: 'I saw you throw a shove outside Rohan’s gym on Day 1. Keep your temper holstered in there—two guards aren’t a street drunk.',
      });
    } else if (state.flags.day1StrategyBonus) {
      lines.push({
        speaker: 'Adrian',
        text: 'You walked away from a pointless fight outside Rohan’s gym. Use that same cool head inside the warehouse.',
      });
    }
  }

  if (missionNum === 2) {
    if (state.allies.elena) {
      lines.push({
        speaker: 'Adrian',
        text: 'Elena told me you refused a blind shortcut to keep a fare safe. Use her flyover line now.',
      });
    } else if (state.flags.day2Reckless) {
      lines.push({
        speaker: 'Adrian',
        text: 'I saw sparks fly under your cab on Day 2’s shortcut. Try not to draw every patrol car in Downtown tonight.',
      });
    }
  }

  if (missionNum === 3) {
    if (state.allies.maya) {
      lines.push({
        speaker: 'Maya Sen',
        text: 'I heard you returned a lost wallet intact instead of keeping the cash. Maybe you’re not just another one of Adrian’s errands.',
      });
    } else if (state.flags.day3KeptCash) {
      lines.push({
        speaker: 'Maya Sen',
        text: 'A source told me a wallet disappeared inside Cab #729 on Day 3. Touch nothing on my desk unless you actually solve the link.',
      });
    }
  }

  if (missionNum === 4) {
    if (state.allies.kabirTrace) {
      lines.push({
        speaker: 'Kabir Rao',
        text: 'Good thing you left that meter tracker live on Day 4—my tracer locked the deleted account’s bounce relay.',
      });
    } else if (state.flags.day4TrackerRemoved) {
      lines.push({
        speaker: 'Kabir Rao',
        text: 'You ripped out the meter tracker on Day 4, so I’m decoding this deleted packet blind without live telemetry.',
      });
    }
  }

  if (missionNum === 5 && state.flags.day5SkippedSafety) {
    lines.push({
      speaker: 'Adrian',
      text: 'You unclipped your safety line for Nisha’s clock on Day 5. Don’t slip on wet tar tonight—not with the index drive in your pocket.',
    });
  }

  if (missionNum === 6) {
    if (state.allies.zara) {
      lines.push({
        speaker: 'Zara Khan',
        text: 'You kept my guest’s confidence when others would have sold it. That buys you five minutes—don’t waste them.',
      });
    } else if (state.flags.day6RepeatedSecret) {
      lines.push({
        speaker: 'Zara Khan',
        text: 'You traded a guest’s secret back to me on Day 6. Why should I trust what you do with Victor’s tape tonight?',
      });
    }
  }

  if (missionNum === 7 && state.flags.listenedToImran) {
    lines.push({
      speaker: 'Imran (Remembered)',
      text: 'Whatever happens in Meera’s booth tonight—remember what Imran told you: never accept an account transfer in your own name.',
    });
  }

  return lines;
}

export const Act2Screen: React.FC<Props> = ({
  state,
  onStartMissionMiniGame,
  onCompleteMission,
  onResolveConfrontation,
  onNextMission,
}) => {
  const [confrontChoice, setConfrontChoice] = useState<'press_adrian' | 'stay_quiet' | null>(null);

  const mission = storyData.act2Missions[state.currentMission - 1];
  const skillId = mission.skillId as SkillId;
  const skillMeta = storyData.skills.find((s) => s.id === skillId)!;
  const envMeta = SKILL_ENVIRONMENTS[skillId];
  const trainedLevel = state.training[skillId]?.skillLevel ?? 1;
  const trustBand = getTrustBand(state.trust);
  const missionRec = state.missions[mission.mission];
  const missionContact = MISSION_CONTACTS[mission.mission];
  const memoryLines = getMissionMemoryCallbacks(mission.mission, state);

  const trustLine = mission.trustDialogue[trustBand.id as 'guarded' | 'neutral' | 'open'];

  const debriefLine = missionRec
    ? missionRec.clean
      ? mission.debriefDialogue[
      `clean_${trustBand.id}` as 'clean_open' | 'clean_neutral' | 'clean_guarded'
      ]
      : mission.debriefDialogue.damaged
    : '';

  const selectedConfrontOption = confrontChoice
    ? mission.confrontationOptions?.find((o) => o.id === confrontChoice)
    : null;

  return (
    <section className="scene-panel scene-enter">
      <AtmosphereBar
        clock={mission.time}
        weather={mission.weather}
        radioChatter={mission.radioChatter}
        adrianNote={trustLine}
        isAct2OrLater={true}
        state={state}
      />

      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(${envMeta.image})` }}
      >
        <div className="location-hero-overlay">
          <div className="day-stepper">
            {storyData.act2Missions.map((m) => (
              <span
                key={m.mission}
                className={`step-pill ${m.mission === state.currentMission
                    ? 'current'
                    : m.mission < state.currentMission
                      ? 'done'
                      : ''
                  }`}
              >
                M{m.mission}
              </span>
            ))}
          </div>
          <span className="badge badge-amber">
            ACT II · {mission.time} · {envMeta.districtTag}
          </span>
          <h2>{mission.title}</h2>
          <span className="env-ambience-tag">
            {skillMeta.name} · {envMeta.ambienceLabel}
          </span>
        </div>
      </div>

      {state.act2Step === 'brief' && (
        <div className="story-step">
          <div className="recap-card">
            <span className="badge badge-cyan">NIGHT RECAP</span>
            <p>{mission.recap}</p>
          </div>

          <div className={missionContact ? 'character-spotlight-card' : ''}>
            {missionContact && (
              <div className="spotlight-portrait">
                <CharacterPortrait
                  characterId={missionContact.id}
                  alt={missionContact.label}
                  size="lg"
                />
                <div className="spotlight-meta">
                  <strong>{missionContact.label}</strong>
                  <span>{missionContact.title}</span>
                </div>
              </div>
            )}
            <p className="story-narrative">{mission.brief}</p>
          </div>

          {memoryLines.map((ml, idx) => {
            const cId = resolveSpeakerCharacterId(ml.speaker, state.player.avatarIndex);
            return (
              <div key={idx} className="dialogue-box dialogue-with-portrait compact memory-box">
                {cId && <CharacterPortrait characterId={cId} alt={ml.speaker} size="sm" />}
                <div>
                  <div className="speaker-tag">Memory · {ml.speaker}</div>
                  <p className="dialogue-text">“{ml.text}”</p>
                </div>
              </div>
            );
          })}

          <div className="skill-perk-box">
            <div className="perk-row">
              <strong>
                Your {skillMeta.name} Level: {trainedLevel}
              </strong>
              <span>
                {trainedLevel >= 2
                  ? `Advantage active: ${mission.skillPayoffText}`
                  : `Standard route only (Level 2+ unlocks: ${mission.skillPayoffText})`}
              </span>
            </div>
          </div>

          <div className="dialogue-box dialogue-with-portrait compact">
            <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="md" />
            <div>
              <div className="speaker-tag">
                Cab Atmosphere · Adrian ({trustBand.label} Trust)
              </div>
              <p className="dialogue-text">{trustLine}</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              onStartMissionMiniGame();
            }}
          >
            Begin {mission.time} Mission →
          </button>
        </div>
      )}

      {state.act2Step === 'minigame' && (
        <div className="story-step">
          <MiniGameHost
            skillId={skillId}
            mode="mission"
            skillLevel={trainedLevel}
            allies={state.allies}
            playerName={state.player.name}
            playerAvatarIndex={state.player.avatarIndex}
            onComplete={(metrics) => onCompleteMission(mission.mission, skillId, metrics)}
          />
        </div>
      )}

      {state.act2Step === 'debrief' && missionRec && (
        <div className="story-step">
          <div className={`evidence-card ${missionRec.clean ? 'clean' : 'damaged'}`}>
            <div className="evidence-top">
              <span className={`badge ${missionRec.clean ? 'badge-cyan' : 'badge-warn'}`}>
                {missionRec.clean ? 'CLEAN EVIDENCE' : 'DAMAGED EVIDENCE'}
              </span>
              <span className="evidence-meta">
                Rating {missionRec.rating}/100 · +{missionRec.points} pts ·{' '}
                {missionRec.minutesSpent} min
              </span>
            </div>
            <h3>{missionRec.evidenceTitle}</h3>
            <p>{missionRec.evidenceSummary}</p>
            {state.lastChoiceSummary && (
              <div className="evidence-note">{state.lastChoiceSummary}</div>
            )}
          </div>

          <div className="debrief-checklist">
            <div className={`debrief-item ${missionRec.clean ? 'gained' : 'missed'}`}>
              {missionRec.clean ? '✓' : '⚠'}{' '}
              <strong>{missionRec.clean ? 'Clean Record:' : 'Damaged Record:'}</strong>{' '}
              {missionRec.clean
                ? `Secured cleanly in ${missionRec.minutesSpent} min.`
                : `Struggled under pressure—cost ${missionRec.minutesSpent} min and damaged the evidence, though the night continues.`}
            </div>
            <div className={`debrief-item ${missionRec.skillPayoffTriggered ? 'gained' : 'missed'}`}>
              {missionRec.skillPayoffTriggered ? '✓' : '○'} <strong>Skill Payoff:</strong>{' '}
              {missionRec.skillPayoffTriggered
                ? mission.skillPayoffText
                : `Missed (${skillMeta.name} Lv ${trainedLevel} or low mission rating).`}
            </div>
            {mission.mission === 4 && (
              <div className={`debrief-item ${state.flags.creatorRecovered ? 'gained' : 'missed'}`}>
                {state.flags.creatorRecovered ? '✓' : '○'}{' '}
                <strong>Hidden Metadata (+15 pts):</strong>{' '}
                {state.flags.creatorRecovered
                  ? 'Recovered file creator tag: A. Vale.'
                  : 'Missed creator metadata (requires Digital Lv 3).'}
              </div>
            )}
            {mission.mission === 6 && (
              <div className={`debrief-item ${state.flags.zaraFullStory ? 'gained' : 'missed'}`}>
                {state.flags.zaraFullStory ? '✓' : '○'}{' '}
                <strong>Zara’s Deep Intel (+15 pts):</strong>{' '}
                {state.flags.zaraFullStory
                  ? 'Learned Adrian has been negotiating with Hale’s board.'
                  : 'Missed Adrian’s board negotiation intel.'}
              </div>
            )}
            {mission.mission === 7 && (
              <>
                <div className={`debrief-item ${state.flags.victorRecorded ? 'gained' : 'missed'}`}>
                  {state.flags.victorRecorded ? '✓' : '○'}{' '}
                  <strong>Victor’s Offer Tape (+20 pts):</strong>{' '}
                  {state.flags.victorRecorded
                    ? 'Recorded Victor Hale’s ₹5,00,000 bribe offer.'
                    : 'Left Victor’s offer unrecorded.'}
                </div>
                <div className={`debrief-item ${state.flags.secretBackup ? 'gained' : 'missed'}`}>
                  {state.flags.secretBackup ? '✓' : '○'}{' '}
                  <strong>Secret Encrypted Backup (+20 pts):</strong>{' '}
                  {state.flags.secretBackup
                    ? 'Backup hidden safely away from Victor and Adrian.'
                    : 'No secret backup created.'}
                </div>
              </>
            )}
          </div>

          <div className="transcript-stack">
            {mission.dialogue.map((d, idx) => {
              const charId = resolveSpeakerCharacterId(d.speaker, state.player.avatarIndex);
              return (
                <div
                  key={idx}
                  className={`dialogue-box compact ${charId ? 'dialogue-with-portrait' : ''} ${d.speaker === 'Player' ? 'player-line' : ''
                    }`}
                >
                  {charId && <CharacterPortrait characterId={charId} alt={d.speaker} size="md" />}
                  <div>
                    <div className="speaker-tag">
                      {d.speaker === 'Player' ? state.player.name : d.speaker}
                    </div>
                    <p className="dialogue-text">“{d.text}”</p>
                  </div>
                </div>
              );
            })}

            <div className="dialogue-box dialogue-with-portrait compact">
              <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="md" />
              <div>
                <div className="speaker-tag">Adrian ({trustBand.label} Trust Reaction)</div>
                <p className="dialogue-text">{debriefLine}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              onNextMission();
            }}
          >
            {mission.mission === 4
              ? 'Step Back to the Taxi →'
              : mission.mission < 7
                ? `Drive to Next Stop (${storyData.act2Missions[mission.mission].time}) →`
                : 'Drive to 4:45 AM Final Stop →'}
          </button>
        </div>
      )}

      {state.act2Step === 'confrontation' && mission.confrontationOptions && (
        <div className="story-step">
          {!selectedConfrontOption ? (
            <>
              <div className="choice-scene-box">
                <span className="badge badge-warn">1:30 AM · CONFRONTATION</span>
                <div className="brief-with-portrait">
                  <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="md" />
                  <p className="story-narrative">{mission.confrontationPrompt}</p>
                </div>
              </div>

              <div className="choice-stack">
                {mission.confrontationOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="story-choice-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      setConfrontChoice(opt.id as 'press_adrian' | 'stay_quiet');
                    }}
                  >
                    <strong>{opt.label}</strong>
                    <span className="choice-hint">
                      {opt.id === 'press_adrian'
                        ? 'Suspicious confrontation (-10 Adrian Trust), forces an admission.'
                        : 'Hold your cards close without alerting Adrian.'}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="story-step">
              <div className="transcript-stack">
                {selectedConfrontOption.dialogue.map((line, i) => {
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
              <div className="toast-note">{selectedConfrontOption.note}</div>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  const pressed = confrontChoice === 'press_adrian';
                  setConfrontChoice(null);
                  soundEngine.playClick();
                  onResolveConfrontation(pressed);
                }}
              >
                Drive to 2:20 AM Rooftop →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
