'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';

interface Props {
  onFinish: () => void;
}

const SCENE_BACKGROUNDS: Record<string, string> = {
  black_rain: '/images/environments/taxi_cabin.jpg',
  nova_skyline: '/images/environments/city_hero.jpg',
  taxi_redlight: '/images/environments/circuit.jpg',
};

export const PrologueCinematic: React.FC<Props> = ({ onFinish }) => {
  const [beatIdx, setBeatIdx] = useState(0);
  const beats = storyData.prologue.beats;
  const beat = beats[beatIdx];
  const bg = SCENE_BACKGROUNDS[beat.scene] ?? '/images/environments/city_hero.jpg';

  const handleNext = () => {
    soundEngine.unlockAndStartAmbience();
    soundEngine.playClick();
    if (beatIdx + 1 < beats.length) {
      setBeatIdx(beatIdx + 1);
    } else {
      onFinish();
    }
  };

  return (
    <section className="scene-panel prologue-panel scene-enter">
      <div className="prologue-top-bar">
        <span className="badge badge-cyan">PROLOGUE · INFOCITY RAIN</span>
        <button
          type="button"
          className="btn btn-xs btn-outline"
          onClick={() => {
            soundEngine.unlockAndStartAmbience();
            soundEngine.playClick();
            onFinish();
          }}
        >
          Skip Intro ⏭
        </button>
      </div>

      <div className="cinematic-frame cinema-widescreen">
        <div
          key={beat.id}
          className="cinema-still-pan"
          style={{ backgroundImage: `url(${bg})` }}
          role="img"
          aria-label={beat.caption}
        />
        <div className="cinema-letterbox-top" aria-hidden="true" />
        <div className="cinema-letterbox-bottom" aria-hidden="true" />
        <div className="cinematic-caption">{beat.caption}</div>
      </div>

      <div className="dialogue-box cinema-dialogue">
        <div className="speaker-tag">{beat.speaker}</div>
        <p className="dialogue-text">“{beat.text}”</p>
      </div>

      <div className="prologue-footer">
        <div className="beat-dots">
          {beats.map((b, i) => (
            <span key={b.id} className={`beat-dot ${i === beatIdx ? 'active' : ''}`} />
          ))}
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={handleNext}>
          {beatIdx + 1 < beats.length ? 'Continue' : 'Meet Sameer at the Garage →'}
        </button>
      </div>
    </section>
  );
};
