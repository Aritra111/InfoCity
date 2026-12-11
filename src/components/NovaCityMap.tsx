'use client';

import React, { useState } from 'react';
import storyData from '../../data/story.json';
import { soundEngine } from '../audio/soundEngine';
import { GameState, SkillId } from '../types';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';

interface Props {
  state: GameState;
}

interface DistrictPin {
  day: number;
  skillId: SkillId;
  name: string;
  district: string;
  x: number;
  y: number;
  envImg: string;
  contactId: CharacterId;
  contactName: string;
  accent: 'cyan' | 'purple' | 'red';
  missionName: string;
}

const DISTRICTS: DistrictPin[] = [
  {
    day: 1,
    skillId: 'strength',
    name: 'Old Quarter Gym',
    district: 'OLD QUARTER · DOCKS',
    x: 20,
    y: 66,
    envImg: '/images/environments/gym.jpg',
    contactId: 'rohan',
    contactName: 'Rohan',
    accent: 'red',
    missionName: 'M1 · The Wrong Address',
  },
  {
    day: 2,
    skillId: 'driving',
    name: 'Downtown Circuit',
    district: 'DOWNTOWN · EXPRESSWAY',
    x: 56,
    y: 54,
    envImg: '/images/environments/circuit.jpg',
    contactId: 'elena',
    contactName: 'Elena',
    accent: 'cyan',
    missionName: 'M2 · The City Chase',
  },
  {
    day: 3,
    skillId: 'detective',
    name: 'Detective Agency',
    district: 'MIDTOWN · PRESS BLOCK',
    x: 42,
    y: 38,
    envImg: '/images/environments/agency.jpg',
    contactId: 'dev',
    contactName: 'Dev / Maya Sen',
    accent: 'purple',
    missionName: 'M3 · The Missing Connection',
  },
  {
    day: 4,
    skillId: 'digital',
    name: 'Basement Tech Lab',
    district: 'TECH ARCADE · SUB-LEVEL',
    x: 72,
    y: 34,
    envImg: '/images/environments/lab.jpg',
    contactId: 'kabir',
    contactName: 'Kabir Rao',
    accent: 'cyan',
    missionName: 'M4 · The Digital Ghost',
  },
  {
    day: 5,
    skillId: 'agility',
    name: 'Neon Rooftops',
    district: 'NEON DISTRICT · SKYLINE',
    x: 28,
    y: 26,
    envImg: '/images/environments/rooftop.jpg',
    contactId: 'nisha',
    contactName: 'Nisha',
    accent: 'purple',
    missionName: 'M5 · The Rooftop Escape',
  },
  {
    day: 6,
    skillId: 'social',
    name: "Zara's Nightclub",
    district: 'NEON DISTRICT · VELVET ROW',
    x: 78,
    y: 66,
    envImg: '/images/environments/club.jpg',
    contactId: 'zara',
    contactName: 'Zara Khan',
    accent: 'purple',
    missionName: 'M6 · The Informant',
  },
  {
    day: 7,
    skillId: 'strategy',
    name: "Diner & Hale Tower",
    district: 'OLD QUARTER / CORPORATE PLAZA',
    x: 50,
    y: 78,
    envImg: '/images/environments/corporate.jpg',
    contactId: 'meera',
    contactName: 'Meera / Victor Hale',
    accent: 'red',
    missionName: 'M7 · Final Destination',
  },
];

export const NovaCityMap: React.FC<Props> = ({ state }) => {
  const activeStep =
    state.phase === 'act2_mission'
      ? state.currentMission
      : state.phase === 'act3_reveal' || state.phase === 'results'
      ? 7
      : state.currentDay;

  const [selectedDay, setSelectedDay] = useState<number>(activeStep);
  const selected = DISTRICTS.find((d) => d.day === selectedDay) ?? DISTRICTS[0];
  const currentTaxiPin = DISTRICTS.find((d) => d.day === activeStep) ?? DISTRICTS[0];

  const trainingRec = state.training[selected.skillId];
  const missionRec = state.missions[selected.day];
  const skillMeta = storyData.skills.find((s) => s.id === selected.skillId)!;

  return (
    <div className="nova-map-wrap">
      <div className="nova-map-viewport">
        <img
          src="/images/environments/city_map.jpg"
          alt="InfoCity aerial night map"
          className="nova-map-img"
        />
        <div className="nova-map-tint" aria-hidden="true" />

        {/* Glowing GPS route lines */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="nova-map-svg" aria-hidden="true">
          {DISTRICTS.slice(0, -1).map((d, i) => {
            const next = DISTRICTS[i + 1];
            const lit = d.day < activeStep;
            return (
              <line
                key={d.day}
                x1={d.x}
                y1={d.y}
                x2={next.x}
                y2={next.y}
                stroke={lit ? '#00E5FF' : '#9D4EDD'}
                strokeWidth={lit ? '0.6' : '0.4'}
                strokeDasharray={lit ? undefined : '1.4 1.2'}
                opacity={lit ? '0.85' : '0.45'}
              />
            );
          })}
        </svg>

        {/* District location markers */}
        {DISTRICTS.map((pin) => {
          const isCurrent = pin.day === activeStep;
          const isVisited =
            state.phase === 'act2_mission'
              ? Boolean(state.missions[pin.day]) || pin.day < state.currentMission
              : pin.day < state.currentDay;
          return (
            <button
              key={pin.day}
              type="button"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className={`map-marker accent-${pin.accent} ${
                selected.day === pin.day ? 'selected' : ''
              } ${isCurrent ? 'current' : ''} ${isVisited ? 'visited' : ''}`}
              onClick={() => {
                soundEngine.playClick();
                setSelectedDay(pin.day);
              }}
            >
              <span className="marker-pulse" />
              <span className="marker-tag">0{pin.day}</span>
              <span className="marker-name">{pin.name}</span>
            </button>
          );
        })}

        {/* Animated Taxi GPS Icon */}
        <div
          className="taxi-gps-beacon"
          style={{ left: `${currentTaxiPin.x}%`, top: `${currentTaxiPin.y}%` }}
          title={`Taxi ${state.player.plate || 'NV-04-729'}`}
        >
          <span>🚕 {state.player.plate || 'CAB #729'}</span>
        </div>
      </div>

      {/* Selected District Preview Card */}
      <div className="map-district-card">
        <div
          className="district-thumb"
          style={{ backgroundImage: `url(${selected.envImg})` }}
        >
          <div className="district-thumb-overlay">
            <span className="badge badge-cyan">{selected.district}</span>
            <h4>{selected.name}</h4>
          </div>
        </div>

        <div className="district-details">
          <div className="district-contact-row">
            <CharacterPortrait
              characterId={selected.contactId}
              alt={selected.contactName}
              size="md"
            />
            <div>
              <span className="comms-speaker">LOCAL CONTACT</span>
              <strong>{selected.contactName}</strong>
              <span className="muted-copy">
                {skillMeta.name} · {selected.missionName}
              </span>
            </div>
          </div>

          <div className="district-status-pills">
            <span className="pill">
              Training: {trainingRec ? `Lv ${trainingRec.skillLevel} (${trainingRec.points}/50)` : 'Pending'}
            </span>
            <span className={`pill ${missionRec ? (missionRec.clean ? '' : 'pill-warn') : ''}`}>
              Mission:{' '}
              {missionRec
                ? `${missionRec.clean ? 'Clean' : 'Damaged'} (${missionRec.points}/70)`
                : 'Unexplored'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

