'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { SCORING } from '../engine/scoring';
import { PlayerProfile } from '../types';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';

interface Props {
  initialProfile: PlayerProfile;
  onEngineStart?: () => void;
  onComplete: (profile: PlayerProfile) => void;
}

const AVATARS: { id: 0 | 1 | 2; charId: CharacterId; label: string; styleTag: string }[] = [
  { id: 0, charId: 'driver_0', label: 'Night Raincoat', styleTag: 'Quiet Observer' },
  { id: 1, charId: 'driver_1', label: 'Flat Cap & Coat', styleTag: 'Old Quarter Grit' },
  { id: 2, charId: 'driver_2', label: 'Midnight Leather', styleTag: 'Street Sharp' },
];

export const PlayerCreation: React.FC<Props> = ({ initialProfile, onEngineStart, onComplete }) => {
  const [name, setName] = useState(initialProfile.name || '');
  const [plate, setPlate] = useState(initialProfile.plate || '');
  const [backgroundId, setBackgroundId] = useState(initialProfile.backgroundId || 'outsider');
  const [avatarIndex, setAvatarIndex] = useState(initialProfile.avatarIndex || 0);
  const [ignitionTries, setIgnitionTries] = useState(0);
  const [ignitionStatus, setIgnitionStatus] = useState(
    'Keys in the ignition. Turn the key to start Sameer’s cab.'
  );

  const activeAvatar = AVATARS[avatarIndex] ?? AVATARS[0];

  const handleIgnition = () => {
    soundEngine.unlockAndStartAmbience();
    if (ignitionTries === 0) {
      soundEngine.playIgnitionFail();
      setIgnitionTries(1);
      setIgnitionStatus(
        'The starter coughs and dies in the damp air. Sameer chuckles: “Try again—second turn always catches.”'
      );
    } else if (ignitionTries === 1) {
      soundEngine.playIgnitionSuccess();
      setIgnitionTries(2);
      setIgnitionStatus('The old engine rumbles to life. Wipers sweep the rain aside. Shift timer started!');
      onEngineStart?.();
    }
  };

  const handleBegin = (e: React.FormEvent) => {
    e.preventDefault();
    if (ignitionTries < 2 || !name.trim() || !plate.trim()) return;
    soundEngine.playClick();
    onComplete({
      name: name.trim(),
      plate: plate.trim().toUpperCase(),
      backgroundId,
      avatarIndex,
    });
  };

  return (
    <section className="scene-panel creation-panel scene-enter">
      <div
        className="location-hero-banner"
        style={{ backgroundImage: `url(/images/environments/taxi_cabin.jpg)` }}
      >
        <div className="location-hero-overlay">
          <span className="badge badge-amber">SAMEER&apos;S GARAGE · OLD QUARTER</span>
          <h2>Driver Profile &amp; Cab Assignment</h2>
          <p className="muted-copy">{storyData.playerCreation.introText}</p>
        </div>
      </div>

      <div className="dialogue-box dialogue-with-portrait compact">
        <CharacterPortrait characterId="sameer" alt="Sameer" size="md" />
        <div>
          <div className="speaker-tag">{storyData.playerCreation.mechanicName}</div>
          <p className="dialogue-text">“{storyData.playerCreation.mechanicLine}”</p>
        </div>
      </div>

      <form onSubmit={handleBegin} className="creation-form">
        <div className="console-creation-layout">
          {/* Left showcase panel (Console character creator style) */}
          <div className="driver-showcase-card">
            <div className="showcase-portrait-wrap">
              <img
                src={`/images/characters/${activeAvatar.charId}.jpg`}
                alt={activeAvatar.label}
                className="showcase-img"
              />
              <div className="showcase-hud-overlay">
                <span className="badge badge-cyan">{plate.trim() ? plate.trim().toUpperCase() : 'CAB ID'}</span>
                <h3>{name.trim() || 'CAB DRIVER'}</h3>
                <span>{activeAvatar.label} · {activeAvatar.styleTag}</span>
              </div>
            </div>
          </div>

          {/* Right selection controls */}
          <div className="creation-controls-col">
            <div className="creation-grid">
              <div className="form-group">
                <label htmlFor="driver-name">Driver Callsign / Name</label>
                <input
                  id="driver-name"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="plate-input">Cab ID / Plate</label>
                <input
                  id="plate-input"
                  type="text"
                  maxLength={18}
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  placeholder="Enter Cab ID (e.g. NV-04-729)"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Appearance Profile</label>
              <div className="avatar-row">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    className={`avatar-card ${avatarIndex === av.id ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setAvatarIndex(av.id);
                    }}
                  >
                    <CharacterPortrait characterId={av.charId} alt={av.label} size="md" />
                    <div>
                      <strong>{av.label}</strong>
                      <span className="avatar-sub">{av.styleTag}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Origin File</label>
              <div className="bg-choice-list">
                {storyData.playerCreation.backgrounds.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    className={`route-btn ${backgroundId === bg.id ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playClick();
                      setBackgroundId(bg.id);
                    }}
                  >
                    <strong>{bg.label}</strong>
                    <span>{bg.detail}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="rent-slip-box">
          <div>
            <strong>Rent Slip:</strong> Room above garage · Target{' '}
            {SCORING.meta.currencySymbol}
            {SCORING.economy.garageRentDue.toLocaleString('en-IN')} over 7 days
          </div>
          <div className="ignition-box">
            <span className="ignition-msg">{ignitionStatus}</span>
            <button
              type="button"
              className={`btn ${ignitionTries === 2 ? 'btn-cyan' : 'btn-amber'}`}
              onClick={handleIgnition}
              disabled={ignitionTries === 2}
            >
              {ignitionTries === 0
                ? '🔑 Turn Key (Try #1)'
                : ignitionTries === 1
                  ? '🔑 Turn Key Again (Try #2)'
                  : 'Engine Running ✓'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={ignitionTries < 2 || !name.trim() || !plate.trim()}
        >
          Inspect Glovebox Case File →
        </button>
      </form>
    </section>
  );
};
