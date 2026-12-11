'use client';

import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  zaraAlly?: boolean;
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface TurnOption {
  label: string;
  tag: 'Truth' | 'Empathy' | 'Bargain' | 'Flatter' | 'Threaten';
  rapportDelta: number;
  quality: number;
  mistake: boolean;
  endsEarly?: boolean;
  reply: string;
}

interface DialogueTurn {
  npc: string;
  cue: string;
  subtextHint: string;
  line: string;
  options: TurnOption[];
}

const TRAINING_TURNS: DialogueTurn[] = [
  {
    npc: 'Angry VIP Guest',
    cue: 'Tight jaw, gripping his coat collar, glancing toward the door.',
    subtextHint: 'He is not drunk—he looks cornered. Meet him calmly.',
    line: '“Keep your distance! Nobody in this club listens until something breaks!”',
    options: [
      {
        label: '“Step into the quiet alcove with me. Tell me what actually happened.”',
        tag: 'Empathy',
        rapportDelta: 22,
        quality: 95,
        mistake: false,
        reply: 'He pauses, breathing hard, and steps out of the crowd.',
      },
      {
        label: '“You’re causing a scene. Calm down or security throws you out.”',
        tag: 'Threaten',
        rapportDelta: -25,
        quality: 25,
        mistake: true,
        reply: 'His fists clench. He nearly bolts before Zara steps into view.',
      },
      {
        label: '“I’ll comp your next drink if you lower your voice.”',
        tag: 'Bargain',
        rapportDelta: 8,
        quality: 60,
        mistake: false,
        reply: 'He scoffs. “I don’t care about a drink.”',
      },
    ],
  },
  {
    npc: 'Angry VIP Guest',
    cue: 'Shoulders drop slightly; eyes dart to a folded notice in his palm.',
    subtextHint: 'Acknowledge his fear directly without pushing.',
    line: '“Someone at that corner table just reminded me of a debt I never signed.”',
    options: [
      {
        label: '“Who sent them—and what did they ask you to sign tonight?”',
        tag: 'Truth',
        rapportDelta: 20,
        quality: 92,
        mistake: false,
        reply: 'He whispers: “Hale Meridian’s clerk. They know where my sister teaches.”',
      },
      {
        label: '“Relax, a man like you can handle a routine bill.”',
        tag: 'Flatter',
        rapportDelta: -8,
        quality: 45,
        mistake: true,
        reply: '“You don’t know who you’re talking about,” he snaps.',
      },
      {
        label: '“Say nothing if you don’t want to. I’ll drive you out the back.”',
        tag: 'Empathy',
        rapportDelta: 14,
        quality: 78,
        mistake: false,
        reply: 'He nods gratefully, finally letting go of the folded notice.',
      },
    ],
  },
];

export const SocialGame: React.FC<Props> = ({ mode, skillLevel, zaraAlly = false, onComplete }) => {
  const isMission = mode === 'mission';
  const [turnIdx, setTurnIdx] = useState(0);
  const [rapport, setRapport] = useState(isMission ? (zaraAlly ? 62 : 48) : 45);
  const [qualitySum, setQualitySum] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [lastReply, setLastReply] = useState<string | null>(null);
  const [showDeepProbe, setShowDeepProbe] = useState(false);

  const missionTurns: DialogueTurn[] = [
    {
      npc: 'Zara Khan',
      cue: 'Arms crossed behind the dark bar; watching the alley door behind you.',
      subtextHint: 'Zara distrusts Adrian. Plain honesty works far better than charm or threats.',
      line: '“You drove up in Adrian’s shadow at three in the morning. Give me one reason I don’t call security.”',
      options: [
        {
          label: '“I’m not his partner—I’m his driver, and I’m trying to figure out what he’s hiding.”',
          tag: 'Truth',
          rapportDelta: 22,
          quality: 95,
          mistake: false,
          reply: 'Zara studies your eyes. “Finally, someone who doesn’t rehearse a pitch.”',
        },
        {
          label: '“Name your price, Zara. Everyone in InfoCity has one.”',
          tag: 'Bargain',
          rapportDelta: -6,
          quality: 50,
          mistake: false,
          reply: 'She smirks coldly. “Wrong room for cheap cash.”',
        },
        {
          label: '“If this place stays closed tomorrow, it’ll be because you stayed quiet.”',
          tag: 'Threaten',
          rapportDelta: -40,
          quality: 10,
          mistake: true,
          endsEarly: true,
          reply: 'Zara locks the booth door. “We’re done talking. Get out.”',
        },
      ],
    },
    {
      npc: 'Zara Khan',
      cue: zaraAlly
        ? 'She remembers you kept her guest’s secret on Day 6—her tone softens a notch.'
        : 'She taps an unlit cigarette against a silver recorder on the counter.',
      subtextHint: 'Ask directly what Victor and Adrian are really doing.',
      line: '“Victor Hale sat in that booth three nights ago. Why should I hand you what’s on this tape?”',
      options: [
        {
          label: '“Because if Adrian takes over Lantern quietly, nothing in this city changes.”',
          tag: 'Truth',
          rapportDelta: 24,
          quality: 98,
          mistake: false,
          reply: 'Zara slides Victor’s recording across the mahogany bar.',
        },
        {
          label: '“Nobody runs a room like you, Zara. Help me and I’ll owe you a favor.”',
          tag: 'Flatter',
          rapportDelta: 4,
          quality: 58,
          mistake: false,
          reply: '“Keep your favors,” she mutters, pushing the tape halfway.',
        },
        {
          label: '“Give me the tape now before I bring the police here.”',
          tag: 'Threaten',
          rapportDelta: -40,
          quality: 10,
          mistake: true,
          endsEarly: true,
          reply: 'Zara drops the recorder into her coat and calls the bouncer. Talk ended early.',
        },
      ],
    },
  ];

  const turns = isMission ? missionTurns : TRAINING_TURNS;
  const currentTurn = turns[turnIdx];

  const handleOption = (opt: TurnOption) => {
    const nextRapport = Math.max(0, Math.min(100, rapport + opt.rapportDelta));
    const nextQuality = qualitySum + opt.quality;
    const nextMistakes = mistakes + (opt.mistake ? 1 : 0);

    setRapport(nextRapport);
    setQualitySum(nextQuality);
    setMistakes(nextMistakes);
    setLastReply(opt.reply);

    if (opt.endsEarly) {
      soundEngine.playWarn();
      onComplete({
        success: 35,
        timeOrQuality: 25,
        mistakesAvoided: Math.max(0, 100 - nextMistakes * 35),
        bonusFlags: { fullStory: false },
        note: 'Threatening Zara ended the conversation early.',
      });
      return;
    }

    if (opt.mistake) soundEngine.playWarn();
    else soundEngine.playMessageChime();

    if (turnIdx + 1 < turns.length) {
      setTurnIdx(turnIdx + 1);
      return;
    }

    // End of main turns: check high-social deep story in Mission 6
    const canUnlockFullStory =
      isMission && (skillLevel === 3 || (skillLevel >= 2 && zaraAlly)) && nextRapport >= 70;

    if (canUnlockFullStory) {
      setShowDeepProbe(true);
    } else {
      const avgQuality = Math.round(nextQuality / turns.length);
      const success = Math.min(100, Math.max(40, nextRapport + (zaraAlly ? 10 : 0)));
      if (success >= 60) soundEngine.playSuccess();
      onComplete({
        success,
        timeOrQuality: avgQuality,
        mistakesAvoided: Math.max(0, 100 - nextMistakes * 25),
        bonusFlags: { fullStory: false },
      });
    }
  };

  const handleDeepProbe = (askBoardQuestion: boolean) => {
    soundEngine.playSuccess();
    const avgQuality = Math.round(qualitySum / turns.length);
    onComplete({
      success: 100,
      timeOrQuality: Math.min(100, avgQuality + (askBoardQuestion ? 12 : 4)),
      mistakesAvoided: Math.max(0, 100 - mistakes * 25),
      bonusFlags: { fullStory: askBoardQuestion },
      note: askBoardQuestion
        ? "Zara revealed the full story: Adrian has been negotiating with Hale's board."
        : undefined,
    });
  };

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-cyan">
            {isMission ? 'Mission 6 · Closed Nightclub' : 'Day 6 · The Room'}
          </span>
          <h3>{isMission ? 'Earn the Truth From Zara Khan' : 'Calm the Guest at Booth Four'}</h3>
        </div>
        <div className="hud-pills">
          <span className="pill">Rapport: {rapport}/100</span>
          <span className="pill">
            Turn: {Math.min(turnIdx + 1, turns.length)}/{turns.length}
          </span>
        </div>
      </div>

      <p className="minigame-instructions">
        Read body language before choosing how to respond.{' '}
        {isMission ? 'Honesty works best; threats end the talk immediately.' : 'Keep composure high.'}
      </p>

      {isMission && (
        <div className="skill-perk-box">
          {skillLevel >= 2 ? (
            <div className="perk-row">
              <strong>Social Lv {skillLevel} Insight:</strong>{' '}
              {zaraAlly
                ? 'Protecting her guest on Day 6 earned Zara’s respect (+14 starting rapport).'
                : 'Subtext cues unlocked below.'}
            </div>
          ) : (
            <div className="perk-locked">
              Social Lv 1: Subtext hints disabled; deep board intel locked.
            </div>
          )}
        </div>
      )}

      {lastReply && <div className="feedback-line">{lastReply}</div>}

      {showDeepProbe ? (
        <div className="dialogue-probe-box">
          <div className="npc-cue">
            <strong>Zara lowers her voice (High Social Skill Payoff):</strong> “Wait. Before you walk
            out—do you even know who Adrian met upstairs last Tuesday?”
          </div>
          <div className="choice-stack">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleDeepProbe(true)}
            >
              “Tell me everything—who on Hale’s board is talking to him?”
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => handleDeepProbe(false)}
            >
              “I have the recording. That’s enough for tonight.”
            </button>
          </div>
        </div>
      ) : (
        <div className="dialogue-stage">
          <div className="npc-card">
            <div className="npc-name">{currentTurn.npc}</div>
            <div className="npc-cue">Observation: {currentTurn.cue}</div>
            {(!isMission || skillLevel >= 2) && (
              <div className="npc-subtext">Subtext Cue: {currentTurn.subtextHint}</div>
            )}
            <blockquote className="npc-quote">{currentTurn.line}</blockquote>
          </div>

          <div className="choice-stack">
            {currentTurn.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                className="social-choice-btn"
                onClick={() => handleOption(opt)}
              >
                <span className="choice-tag">{opt.tag}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

