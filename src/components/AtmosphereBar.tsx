'use client';

import React from 'react';
import { getTrustBand } from '../engine/scoring';
import { GameState } from '../types';
import { CharacterPortrait } from './CharacterPortrait';

interface Props {
  clock: string;
  weather: string;
  radioChatter: string;
  adrianNote: string;
  isAct2OrLater: boolean;
  state: GameState;
}

export const AtmosphereBar: React.FC<Props> = ({
  clock,
  weather,
  radioChatter,
  adrianNote,
  isAct2OrLater,
  state,
}) => {
  const trustBand = getTrustBand(state.trust);

  return (
    <div className="atmosphere-strip">
      <div className="atmo-top-row">
        <div className="atmo-meta-pills">
          <span className="atmo-pill clock">🕒 {clock}</span>
          <span className="atmo-pill weather">🌧 {weather}</span>
        </div>

        <div className={`atmo-adrian-pill band-${trustBand.id}`}>
          {isAct2OrLater ? (
            <CharacterPortrait characterId="adrian" alt="Adrian Vale" size="sm" />
          ) : (
            <span className="watcher-eye" aria-hidden="true">👁</span>
          )}
          <div className="atmo-adrian-text">
            <strong>
              {isAct2OrLater ? `Adrian · ${trustBand.label} (${state.trust})` : `Watcher · ${trustBand.label} (${state.trust})`}
            </strong>
            <span>{adrianNote}</span>
          </div>
        </div>
      </div>

      <div className="radio-chatter-bar">
        <span className="radio-tag">📻 CAB RADIO</span>
        <span className="radio-copy">{radioChatter}</span>
      </div>
    </div>
  );
};

