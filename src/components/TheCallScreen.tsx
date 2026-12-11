'use client';

import React, { useEffect, useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { GameState } from '../types';
import { AtmosphereBar } from './AtmosphereBar';
import { CharacterPortrait, resolveSpeakerCharacterId } from './CharacterPortrait';

interface Props {
  state: GameState;
  onBeginAct2: () => void;
}

export const TheCallScreen: React.FC<Props> = ({ state, onBeginAct2 }) => {
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    soundEngine.playPhoneRing();
  }, []);

  return (
    <section className="scene-panel call-panel scene-enter">
      <AtmosphereBar
        clock={storyData.theCall.clock}
        weather={storyData.theCall.weather}
        radioChatter={storyData.theCall.radioChatter}
        adrianNote={
          answered
            ? 'Adrian Vale is now sitting in your back seat.'
            : 'Seven days of watching are about to end.'
        }
        isAct2OrLater={answered}
        state={state}
      />

      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(/images/environments/taxi_cabin.jpg)` }}
      >
        <div className="location-hero-overlay">
          <span className="badge badge-amber">ACT TRANSITION · {storyData.theCall.clock}</span>
          <h2>{storyData.theCall.title}</h2>
          <span className="env-ambience-tag">Sameer’s Garage · Silver Sedan Arrival</span>
        </div>
      </div>

      <p className="story-narrative">{storyData.theCall.intro}</p>

      {!answered ? (
        <div className="incoming-call-card">
          <div className="call-pulse">📞 INCOMING CALL · BLOCKED NUMBER</div>
          <p className="muted-copy">Your taxi keys sit beside seven days of worn notes.</p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playClick();
              setAnswered(true);
            }}
          >
            Answer Phone
          </button>
        </div>
      ) : (
        <div className="story-step">
          <div className="transcript-stack">
            {storyData.theCall.dialogue.map((line, i) => {
              const charId = resolveSpeakerCharacterId(line.speaker, state.player.avatarIndex);
              return (
                <div
                  key={i}
                  className={`dialogue-box compact ${charId ? 'dialogue-with-portrait' : ''} ${
                    line.speaker === 'Player' ? 'player-line' : ''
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

          <div className="watcher-box">
            <span className="badge badge-cyan">11:00 PM · THE PASSENGER</span>
            <p>{storyData.theCall.arrival}</p>
            <div className="dialogue-box dialogue-with-portrait compact">
              <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="lg" />
              <div>
                <div className="speaker-tag">Adrian Vale</div>
                <p className="dialogue-text">“{storyData.theCall.adrianLine}”</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              soundEngine.playIgnitionSuccess();
              onBeginAct2();
            }}
          >
            Pull Into Midnight (Mission 1) →
          </button>
        </div>
      )}
    </section>
  );
};
