'use client';

import React, { useState } from 'react';
import { getTrustBand } from '../engine/scoring';
import { GameState } from '../types';
import { CharacterId, CharacterPortrait } from './CharacterPortrait';

interface Props {
  state: GameState;
}

interface BoardNode {
  id: string;
  label: string;
  sublabel: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  unlocked: boolean;
  charId?: CharacterId;
  tone: 'cyan' | 'amber' | 'crimson' | 'muted';
  detail: string;
}

interface BoardEdge {
  from: string;
  to: string;
  label: string;
  unlocked: boolean;
  tone: 'crimson' | 'cyan' | 'amber';
}

export const EvidenceBoard: React.FC<Props> = ({ state }) => {
  const [selectedId, setSelectedId] = useState<string>('center');
  const inAct2OrLater =
    state.phase === 'act2_mission' ||
    state.phase === 'act3_reveal' ||
    state.phase === 'results';
  const day = state.currentDay;
  const missionNum = state.currentMission;
  const trustBand = getTrustBand(state.trust);

  const m1 = state.missions[1];
  const m2 = state.missions[2];
  const m3 = state.missions[3];
  const m4 = state.missions[4];
  const m5 = state.missions[5];
  const m6 = state.missions[6];
  const m7 = state.missions[7];

  const lanternKnown = Boolean(m4) || (inAct2OrLater && missionNum > 4);
  const adrianKnown = inAct2OrLater || state.phase === 'the_call';
  const mayaUnlocked = inAct2OrLater || state.phase === 'the_call' || day >= 3;
  const kabirUnlocked = inAct2OrLater || state.phase === 'the_call' || day >= 4;
  const zaraUnlocked = inAct2OrLater || state.phase === 'the_call' || day >= 6;
  const victorUnlocked = inAct2OrLater || state.phase === 'the_call' || day >= 6;
  const imranUnlocked = inAct2OrLater || state.phase === 'the_call' || day >= 7;

  const nodes: BoardNode[] = [
    {
      id: 'center',
      label: lanternKnown ? 'PROJECT LANTERN' : 'CAB #729 MYSTERY',
      sublabel: lanternKnown ? 'Secret Debt & Blackmail Archive' : 'Missing Driver & Surveillance',
      x: 50,
      y: 48,
      unlocked: true,
      tone: 'amber',
      detail: lanternKnown
        ? `Project Lantern links all 7 locations tonight.${
            state.flags.creatorRecovered ? ' Hidden creator tag confirmed: A. Vale.' : ''
          }`
        : 'Six months ago Driver #729 vanished mid-shift. Someone in a silver sedan is evaluating you across 7 districts.',
    },
    {
      id: 'adrian',
      label: adrianKnown ? 'Adrian Vale' : 'Silver Sedan Watcher',
      sublabel: adrianKnown ? `Trust: ${state.trust} (${trustBand.label})` : 'Unidentified Evaluator',
      x: 18,
      y: 22,
      unlocked: true,
      charId: adrianKnown ? 'adrian' : undefined,
      tone: adrianKnown ? 'cyan' : 'muted',
      detail: adrianKnown
        ? `Hired you for ₹25,000. ${
            state.flags.pressedAdrianM4 || state.flags.creatorRecovered
              ? 'Admitted designing Lantern’s filing system.'
              : 'Motives remain guarded.'
          }${
            state.flags.zaraFullStory
              ? ' Zara revealed he is negotiating with Hale’s board!'
              : ''
          }`
        : 'Spotted outside the gym, prepaying Elena, and messaging your pager at midnight.',
    },
    {
      id: 'victor',
      label: victorUnlocked ? 'Victor Hale' : 'Unknown Executive',
      sublabel: victorUnlocked ? 'Hale Meridian CEO' : 'Unlocks Day 6',
      x: 82,
      y: 22,
      unlocked: victorUnlocked,
      charId: victorUnlocked ? 'victor' : undefined,
      tone: 'crimson',
      detail: victorUnlocked
        ? `Knew your name before being introduced on Day 6.${
            m6 ? ' Tape confirms he issues coercion orders.' : ''
          }${
            m7
              ? state.flags.victorRecorded
                ? ' Offered ₹5,00,000 bribe at the diner (RECORDED).'
                : ' Offered ₹5,00,000 bribe at the diner (not recorded).'
              : ''
          }`
        : 'Unlocks as surveillance reveals who steers Hale Meridian.',
    },
    {
      id: 'maya',
      label: mayaUnlocked ? 'Maya Sen' : 'Press Contact',
      sublabel: mayaUnlocked
        ? state.allies.maya
          ? 'Ally · Wallet Returned'
          : state.flags.day3KeptCash
          ? 'Wary · Wallet Cash Kept'
          : 'Investigative Reporter'
        : 'Unlocks Day 3',
      x: 82,
      y: 74,
      unlocked: mayaUnlocked,
      charId: mayaUnlocked ? 'maya' : undefined,
      tone: state.allies.maya ? 'cyan' : 'amber',
      detail: mayaUnlocked
        ? `Investigating Hale Meridian coercion.${
            state.allies.maya
              ? ' Remembers you returned the lost wallet intact.'
              : state.flags.day3KeptCash
              ? ' Suspects you pocketed the cab wallet cash.'
              : ''
          }${
            state.flags.m3HandwritingSpotted
              ? ' You spotted Adrian’s handwriting on her oldest file!'
              : ''
          }`
        : 'Unlocks Day 3 at the detective agency.',
    },
    {
      id: 'kabir',
      label: kabirUnlocked ? 'Kabir Rao' : 'Signal Contact',
      sublabel: kabirUnlocked
        ? state.allies.kabirTrace
          ? 'Meter Tracker Traced'
          : state.flags.day4TrackerRemoved
          ? 'Tracker Removed Early'
          : 'Basement Tech Analyst'
        : 'Unlocks Day 4',
      x: 18,
      y: 74,
      unlocked: kabirUnlocked,
      charId: kabirUnlocked ? 'kabir' : undefined,
      tone: state.allies.kabirTrace ? 'cyan' : 'amber',
      detail: kabirUnlocked
        ? `Cracked your glitching fare meter cipher.${
            state.allies.kabirTrace
              ? ' Left the tracker in—Kabir traced packets toward Lantern.'
              : state.flags.day4TrackerRemoved
              ? ' You ripped the tracker out early, forcing him to decode blind.'
              : ''
          }${m4 ? ` Decoded deleted account packet & Imran’s voice note.` : ''}`
        : 'Unlocks Day 4 in the basement tech lab.',
    },
    {
      id: 'imran',
      label: imranUnlocked ? 'Imran Qureshi' : 'Previous Driver',
      sublabel: imranUnlocked
        ? state.flags.listenedToImran
          ? 'Warning Heard (+Cash Tip)'
          : 'Former Driver #729'
        : 'Unlocks Day 7',
      x: 50,
      y: 14,
      unlocked: imranUnlocked,
      charId: imranUnlocked ? 'imran' : undefined,
      tone: state.flags.listenedToImran ? 'cyan' : 'crimson',
      detail: imranUnlocked
        ? `Drove Cab #729 six months ago.${
            state.flags.listenedToImran
              ? ' Warned you: the ₹25,000 payout account is registered in the driver’s name—insist on cash!'
              : ' You rushed out for another fare before hearing his warning.'
          }`
        : 'Unlocks Day 7 at Meera’s Diner.',
    },
    {
      id: 'zara',
      label: zaraUnlocked ? 'Zara Khan' : 'Club Informant',
      sublabel: zaraUnlocked
        ? state.allies.zara
          ? 'Ally · Secret Protected'
          : state.flags.day6RepeatedSecret
          ? 'Guarded · Secret Repeated'
          : 'Nightclub Owner'
        : 'Unlocks Day 6',
      x: 50,
      y: 84,
      unlocked: zaraUnlocked,
      charId: zaraUnlocked ? 'zara' : undefined,
      tone: state.allies.zara ? 'cyan' : 'amber',
      detail: zaraUnlocked
        ? `Holds Victor Hale’s instruction recording.${
            state.allies.zara
              ? ' Trusts you because you protected her guest’s secret.'
              : state.flags.day6RepeatedSecret
              ? ' Cold because you repeated her guest’s secret.'
              : ''
          }${
            state.flags.zaraFullStory
              ? ' Revealed Adrian has been negotiating with Hale’s board!'
              : ''
          }`
        : 'Unlocks Day 6 at the Neon District club.',
    },
  ];

  const edges: BoardEdge[] = [
    {
      from: 'adrian',
      to: 'center',
      label: state.flags.creatorRecovered || state.flags.pressedAdrianM4 ? 'Built Filing System' : 'Watching Cab #729',
      unlocked: true,
      tone: 'cyan',
    },
    {
      from: 'victor',
      to: 'center',
      label: m3 ? 'Coercion Archive' : 'Hale Meridian Link',
      unlocked: victorUnlocked,
      tone: 'crimson',
    },
    {
      from: 'imran',
      to: 'adrian',
      label: 'Hired 6 Months Ago',
      unlocked: imranUnlocked && adrianKnown,
      tone: 'crimson',
    },
    {
      from: 'kabir',
      to: 'center',
      label: state.allies.kabirTrace ? 'Meter Packet Trace' : 'Cipher Signal',
      unlocked: kabirUnlocked,
      tone: 'cyan',
    },
    {
      from: 'maya',
      to: 'victor',
      label: m3 ? 'Coercion Pattern' : 'Tower Surveillance',
      unlocked: mayaUnlocked && victorUnlocked,
      tone: 'amber',
    },
    {
      from: 'zara',
      to: 'adrian',
      label: state.flags.zaraFullStory ? 'Board Negotiations' : 'Club Intelligence',
      unlocked: zaraUnlocked && adrianKnown,
      tone: state.flags.zaraFullStory ? 'crimson' : 'amber',
    },
  ];

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const evidenceSlots = [1, 2, 3, 4, 5, 6, 7].map((num) => ({
    num,
    rec: state.missions[num],
  }));

  return (
    <div className="evidence-board-wrap">
      <div className="corkboard-canvas">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="board-strings-svg" aria-hidden="true">
          {edges.map((edge, idx) => {
            if (!edge.unlocked) return null;
            const a = nodes.find((n) => n.id === edge.from);
            const b = nodes.find((n) => n.id === edge.to);
            if (!a || !b) return null;
            const stroke =
              edge.tone === 'crimson'
                ? '#f43f5e'
                : edge.tone === 'cyan'
                ? '#22d3ee'
                : '#facc15';
            return (
              <g key={idx}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={stroke}
                  strokeWidth="0.65"
                  strokeDasharray={edge.tone === 'amber' ? '1.6 1.2' : undefined}
                  opacity="0.8"
                />
              </g>
            );
          })}
        </svg>

        {nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            className={`board-node tone-${node.tone} ${selectedId === node.id ? 'selected' : ''} ${
              !node.unlocked ? 'locked' : ''
            }`}
            onClick={() => setSelectedId(node.id)}
          >
            <span className="pin-head" aria-hidden="true" />
            {node.charId && node.unlocked && (
              <CharacterPortrait characterId={node.charId} alt={node.label} size="sm" />
            )}
            <div className="board-node-text">
              <strong>{node.label}</strong>
              <span>{node.sublabel}</span>
            </div>
          </button>
        ))}
      </div>

      <div className="board-inspector">
        <div className="inspector-head">
          <span className="badge badge-amber">PIN INSPECTOR</span>
          <strong>{selectedNode.label}</strong>
          <span className="muted-copy">— {selectedNode.sublabel}</span>
        </div>
        <p className="story-narrative">{selectedNode.detail}</p>
        <div className="board-links-row">
          {edges
            .filter((e) => e.unlocked && (e.from === selectedNode.id || e.to === selectedNode.id))
            .map((e, i) => (
              <span key={i} className={`link-chip tone-${e.tone}`}>
                🔗 {e.label}
              </span>
            ))}
        </div>
      </div>

      <div className="board-evidence-strip">
        <h4>Physical Evidence Chain ({evidenceSlots.filter((s) => s.rec).length}/7)</h4>
        <div className="evidence-pin-grid">
          {evidenceSlots.map(({ num, rec }) => (
            <div
              key={num}
              className={`ev-pin-card ${
                rec ? (rec.clean ? 'clean' : 'damaged') : 'pending'
              }`}
            >
              <div className="ev-pin-top">
                <strong>E{num}</strong>
                <span>{rec ? (rec.clean ? 'CLEAN' : 'DAMAGED') : 'LOCKED'}</span>
              </div>
              <p>
                {rec
                  ? rec.evidenceSummary
                  : num === 1
                  ? '11:00 PM Warehouse'
                  : num === 2
                  ? '11:50 PM City Chase'
                  : num === 3
                  ? '12:40 AM Maya’s Desk'
                  : num === 4
                  ? '1:30 AM Kabir’s Lab'
                  : num === 5
                  ? '2:20 AM Rooftops'
                  : num === 6
                  ? '3:10 AM Zara’s Club'
                  : '4:00 AM Diner Booth'}
              </p>
            </div>
          ))}
        </div>
        {m1 && m2 && m5 && (
          <div className="muted-copy">
            Confirmed trace links: Warehouse initials (E1) · Hale Meridian bumper tracker (E2) ·
            Index drive (E5){m6 ? ' · Victor tape (E6)' : ''}{m7 ? ' · Diner offer (E7)' : ''}.
          </div>
        )}
      </div>
    </div>
  );
};

