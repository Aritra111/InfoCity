'use client';

import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CharacterId, CharacterPortrait } from '../components/CharacterPortrait';
import { computeSkillLevel, computeWeightedRating, SCORING } from '../engine/scoring';
import { GameState, MiniGameMetrics, SkillId } from '../types';
import { AgilityGame } from './AgilityGame';
import { DetectiveGame } from './DetectiveGame';
import { DigitalGame } from './DigitalGame';
import { DrivingGame } from './DrivingGame';
import { SocialGame } from './SocialGame';
import { StrengthGame } from './StrengthGame';
import { StrategyGame } from './StrategyGame';

interface Props {
  skillId: SkillId;
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  allies?: GameState['allies'];
  playerName?: string;
  playerAvatarIndex?: number;
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface SceneComms {
  charId: CharacterId;
  speaker: string;
  duringLine: string;
  successLine: string;
  struggleLine: string;
}

interface RulesGuide {
  title: string;
  steps: string[];
  controls: string;
  target: string;
  perkNote: string;
}

function getRulesGuide(
  skillId: SkillId,
  mode: 'training' | 'mission',
  skillLevel: 1 | 2 | 3
): RulesGuide {
  const isMission = mode === 'mission';
  switch (skillId) {
    case 'strength':
      return {
        title: isMission ? 'Warehouse Haul Rules' : 'Gym Iron Rules',
        steps: [
          'Watch the needle sweep across the tension gauge.',
          'Strike inside the short cyan/green zone for clean, fast lifts.',
          'Avoid red outer misses so you don’t lose grip or alert guards.',
          isMission
            ? 'Clear all required crates before the 32s timer expires.'
            : 'Complete all 8 hauls before the 30s clock runs out.',
        ],
        controls: 'Click / Tap HEFT button or press Space / Enter.',
        target: isMission ? 'Rating 60+ = Clean Evidence 1.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel >= 2
            ? `Lv ${skillLevel}: Jammed loading door shortcut unlocked (5 crates instead of 8).`
            : 'Lv 1: Shortcut locked—haul all 8 crates manually.'
          : 'Higher rating widens your warehouse options in Mission 1.',
      };
    case 'driving':
      return {
        title: isMission ? '4-Lane Pursuit Rules' : 'Complex Circuit Rules',
        steps: isMission
          ? [
            'Choose your pursuit route before hitting the gas.',
            'Switch cleanly across 4 city lanes to dodge traffic.',
            'OBSTACLES: Red boxes / cars, Yellow cones / boxes & Purple slicks — DODGE them!',
            'Cyan >> boxes are boost lines — drive through them for Apex speed bonus.',
          ]
          : [
            'Navigate 4 Downtown lanes across 2 escalating laps (28s).',
            'OBSTACLES: Red boxes / cars, Yellow cones / boxes & Purple slicks — DODGE them!',
            'Watch amber turn-blinkers—some cars switch lanes mid-road.',
            'Cyan >> boxes are boost lines — hit them for Apex bonus.',
          ],
        controls: 'Arrow Left / Right, A / D, Swipe / Tap road, or Steer buttons.',
        target: isMission ? 'Rating 60+ = Clean Evidence 2.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel >= 2
            ? `Lv ${skillLevel}: Elena’s clean 4-lane Flyover route unlocked.`
            : 'Lv 1: Elena’s Flyover locked—use standard city routes.'
          : 'Higher driving unlocks Elena’s police-free flyover in Mission 2.',
      };
    case 'detective':
      return {
        title: isMission ? 'Maya’s Desk Rules (3 Rounds)' : 'Case Board Rules',
        steps: isMission
          ? [
              'Complete all 3 forensic rounds within 1 min 30 sec (90s).',
              'Click all 3 evidence documents per round to examine clues.',
              'Select ANY deduction option — right answers earn points; wrong answers score 0 for that round.',
            ]
          : [
              'Click or tap all 3 statements to read their hidden forensic notes.',
              'Cross-check timestamps and weather details within 1 min 30 sec (90s).',
              'Select ANY verdict — correct answer earns full points; wrong answer scores 0.',
            ],
        controls: 'Click / Tap documents to inspect, then click your verdict.',
        target: isMission ? 'Rating 60+ = Clean Evidence 3.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel === 3
            ? 'Lv 3: UV Loupe spots Adrian’s handwriting (“A.V.”) on the oldest file.'
            : skillLevel === 2
              ? 'Lv 2: Forensic UV Loupe available.'
              : 'Lv 1: Manual inspection without UV Loupe.'
          : 'Higher detective skill reveals handwriting clues in Mission 3.',
      };
    case 'digital':
      return {
        title: isMission ? '3-Layer Packet Rules' : 'Fare-Meter Cipher Rules',
        steps: [
          'Read the signal rule at the top of the console (Shift / Reverse / Subtract).',
          'Apply the rule to the 3 RAW SIGNAL digits.',
          'Enter all 3 decoded digits on the keypad to crack all 3 layers.',
        ],
        controls: 'Click / Tap numeric keypad or type 0–9 (Backspace/CLR to reset).',
        target: isMission ? 'Rating 60+ = Clean Evidence 4.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel === 3
            ? 'Lv 3: Layer 1 auto-solved + Creator tag (A. Vale) decrypted (+15 pts).'
            : skillLevel === 2
              ? 'Lv 2: Day 4 meter pattern auto-solves Layer 1.'
              : 'Lv 1: Decode all 3 layers manually.'
          : 'Higher digital skill exposes the Lantern creator in Mission 4.',
      };
    case 'agility':
      return {
        title: isMission ? 'Rooftop Escape Rules' : 'Hard Edge Course Rules',
        steps: [
          'Jump over yellow rooftop vents and duck beneath red sweeping beams.',
          'Time your jumps/ducks inside the short green cadence bar for bonus precision.',
          isMission
            ? 'Reach the cab without getting caught by searchlights.'
            : 'Survive the fast 22s Neon rooftop sprint with minimal stumbles.',
        ],
        controls: 'Jump: Space / W / Up / ▲ Button · Duck: S / Down / ▼ Button.',
        target: isMission ? 'Rating 60+ = Clean Evidence 5.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel === 3
            ? 'Lv 3: Faster Upper Roof Line unlocked—avoids security cameras.'
            : skillLevel === 2
              ? 'Lv 2: Early JUMP/DUCK warnings + wider green timing bar.'
              : 'Lv 1: Tight 13% green zone, no hazard callouts.'
          : 'Higher agility unlocks the camera-free upper roof line in Mission 5.',
      };
    case 'social':
      return {
        title: isMission ? 'Zara’s Club Rules' : 'Booth Four Rules',
        steps: [
          'Observe the NPC’s posture and subtext cue before replying.',
          'Build Rapport above 70 without triggering a walk-out.',
          isMission
            ? 'Honesty earns Zara’s trust; threats end the conversation immediately.'
            : 'De-escalate the guest to learn who pressured him.',
        ],
        controls: 'Click / Tap one of the tactical dialogue approaches each turn.',
        target: isMission ? 'Rating 60+ = Clean Evidence 6.' : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel >= 2
            ? `Lv ${skillLevel}: Live subtext cues active; high rapport unlocks Adrian’s board secret (+15 pts).`
            : 'Lv 1: Subtext hints hidden; deep board interrogation locked.'
          : 'Higher social skill unlocks Adrian’s board negotiation intel in Mission 6.',
      };
    case 'strategy':
      return {
        title: isMission ? 'Diner Exit Ops Rules' : 'Last Fare Puzzle Rules',
        steps: isMission
          ? [
            '1. Explicitly choose your Covert Action (Record Offer / Secret Backup / Both / None).',
            '2. Deploy an Ally diversion to cut Victor’s suspicion.',
            '3. Pick an Exit Tactic while keeping Suspicion Risk ≤ 55%.',
          ]
          : [
            'Review all 3 fare tickets, fuel costs, and trip durations.',
            'Optionally toggle the Quick Pump Detour (+25% fuel, -10 min).',
            'Maximize total ₹ payout within fuel & 45-minute limits.',
          ],
        controls: 'Click / Tap action cards and toggles, then confirm your plan.',
        target: isMission
          ? 'Keep Suspicion ≤ 55% & Record Victor for Clean Evidence 7.'
          : '50+ = Lv 2 · 80+ = Lv 3.',
        perkNote: isMission
          ? skillLevel >= 2
            ? `Lv ${skillLevel}: Secret Encrypted Backup unlocked (+20 pts).`
            : 'Lv 1: Secret Encrypted Backup locked.'
          : 'Higher strategy lets you clone a secret backup in Mission 7.',
      };
  }
}

function getSceneComms(
  skillId: SkillId,
  mode: 'training' | 'mission',
  skillLevel: 1 | 2 | 3
): SceneComms {
  if (mode === 'training') {
    switch (skillId) {
      case 'strength':
        return {
          charId: 'rohan',
          speaker: 'Rohan',
          duringLine: '“Keep your spine straight and breathe through the lift. Don’t drop the tread.”',
          successLine: '“Solid pace. You’ve got endurance—just remember when not to swing.”',
          struggleLine: '“Too tense on the grip. You cleared the stack, but you burned breath fast.”',
        };
      case 'driving':
        return {
          charId: 'elena',
          speaker: 'Elena',
          duringLine: '“Read two cars ahead—watch those blinkers and hit the clean apex lines.”',
          successLine: '“Sharp read. Whoever paid for your track time didn’t waste their cash.”',
          struggleLine: '“You fought the wheel in the rain. Next time, trust the line before the turn.”',
        };
      case 'detective':
        return {
          charId: 'dev',
          speaker: 'Dev',
          duringLine: '“Alibis always crack in the boring details—weather, clocks, ink.”',
          successLine: '“Clean catch. You’ve got an eye for what people try to bury.”',
          struggleLine: '“You guessed too fast. Read every line twice before you call a liar.”',
        };
      case 'digital':
        return {
          charId: 'kabir',
          speaker: 'Kabir Rao',
          duringLine: '“Watch the meter shift pattern—each pulse rides one step off the clock.”',
          successLine: '“Clean decode. And look—this meter wasn’t broken, it was transmitting.”',
          struggleLine: '“Sloppy checksums. I pulled the route log anyway, though half the header jammed.”',
        };
      case 'agility':
        return {
          charId: 'nisha',
          speaker: 'Nisha',
          duringLine: '“Wet tar forgives nothing. Hit that short green rhythm and duck under the sweep.”',
          successLine: '“Smooth landing. Fast enough to stay unseen—even from that lit tower.”',
          struggleLine: '“Heavy footfalls on the gravel. You made it across, barely.”',
        };
      case 'social':
        return {
          charId: 'zara',
          speaker: 'Zara Khan',
          duringLine: '“Watch his hands, not his volume. Find out what’s actually cornering him.”',
          successLine: '“Well handled. You got him talking without turning the room upside down.”',
          struggleLine: '“Too stiff. You settled the booth down, though he kept half his story back.”',
        };
      case 'strategy':
        return {
          charId: 'meera',
          speaker: 'Meera',
          duringLine: '“Three tickets, half a tank, one clock. Don’t chase a fare that strands you.”',
          successLine: '“Smart routing. You kept fuel in the tank and still covered the night.”',
          struggleLine: '“You pushed the gauge too thin—next time, leave yourself an exit margin.”',
        };
    }
  }

  switch (skillId) {
    case 'strength':
      return {
        charId: 'adrian',
        speaker: 'Adrian (Comms)',
        duringLine:
          skillLevel >= 2
            ? '“Guards are sweeping the east aisle—pry that jammed loading door if you can.”'
            : '“Two guards on the east aisle. Clear the shelves quietly and grab the lockbox.”',
        successLine: '“Clean lift, zero alarm. Put the lockbox in the trunk and roll out.”',
        struggleLine: '“Too much noise on the crates—guards turned back early. We lost minutes getting out.”',
      };
    case 'driving':
      return {
        charId: 'adrian',
        speaker: 'Adrian (Rear Seat)',
        duringLine:
          skillLevel >= 2
            ? '“Four lanes open—drop down Elena’s flyover underpass and shake those sedans!”'
            : '“Heavy pursuit! Thread all four lanes and keep off Hale’s bumpers!”',
        successLine: '“Smooth breakaway. Sirens missed our plate completely.”',
        struggleLine: '“Hard scrapes on the barrier—Sameer’s going to hear about those fenders, and it cost time.”',
      };
    case 'detective':
      return {
        charId: 'maya',
        speaker: 'Maya Sen',
        duringLine:
          skillLevel >= 3
            ? '“Look closely at the oldest ledger margin—tell me whose handwriting signed it.”'
            : '“Three unrelated victims on paper. Find what connects all three before Hale’s people check here.”',
        successLine: '“You nailed the coercion timeline. That link ties Hale Meridian straight to every victim.”',
        struggleLine: '“Incomplete notes won’t hold up cleanly in print—we’re lucky to escape with fragments.”',
      };
    case 'digital':
      return {
        charId: 'kabir',
        speaker: 'Kabir Rao',
        duringLine:
          skillLevel === 3
            ? '“Day 4’s meter pattern matches Layer 1! Dig deeper—let’s see who authored the system.”'
            : '“Deleted account packet inbound—crack all three layers before the trace locks us out!”',
        successLine:
          skillLevel === 3
            ? '“Jackpot—Project Lantern, Imran’s voice note, AND the creator signature: A. Vale!”'
            : '“Decrypted! Project Lantern links every stop tonight—and look at that voice note from Imran.”',
        struggleLine: '“Trace cut half the packet mid-decode. We got the next address, though parts are corrupted.”',
      };
    case 'agility':
      return {
        charId: 'adrian',
        speaker: 'Adrian (Comms)',
        duringLine:
          skillLevel === 3
            ? '“Stairwell’s sealed—take the high wire roof line to stay off their cameras!”'
            : '“Stairwell’s sealed behind you. Duck the helicopter beams and get down to the cab!”',
        successLine: '“Index drive secured and zero camera lock. Drop into the passenger seat.”',
        struggleLine: '“Searchlight grazed your jacket on the skylight—you got the drive, bruised and behind schedule.”',
      };
    case 'social':
      return {
        charId: 'zara',
        speaker: 'Zara Khan',
        duringLine: '“Don’t play tough in my club. Tell me straight why you’re hauling Adrian’s briefcase.”',
        successLine: '“Honesty bought you Victor’s tape. Now get out before his board arrives.”',
        struggleLine: '“You pushed the wrong nerve. Take what scraps you have and leave.”',
      };
    case 'strategy':
      return {
        charId: 'victor',
        speaker: 'Victor Hale',
        duringLine: '“Five lakhs, a new car, and a quiet future. Choose your move carefully at my table.”',
        successLine: '“You kept your composure at the table—and slipped out with your leverage intact.”',
        struggleLine: '“Victor noticed your hesitation at the booth. His security sedan is already rolling.”',
      };
  }
}

export const MiniGameHost: React.FC<Props> = ({
  skillId,
  mode,
  skillLevel,
  allies,
  onComplete,
}) => {
  const [pendingMetrics, setPendingMetrics] = useState<MiniGameMetrics | null>(null);
  const comms = getSceneComms(skillId, mode, skillLevel);
  const rules = getRulesGuide(skillId, mode, skillLevel);

  const handleMiniGameDone = React.useCallback((metrics: MiniGameMetrics) => {
    setPendingMetrics(metrics);
  }, []);

  if (pendingMetrics) {
    const rating = computeWeightedRating(pendingMetrics);
    const isTraining = mode === 'training';
    const unlockedLevel = computeSkillLevel(rating);
    const isClean =
      mode === 'mission' &&
        skillId === 'strategy' &&
        pendingMetrics.bonusFlags?.victorRecorded === false
        ? false
        : rating >= SCORING.cleanEvidenceMinRating;
    const isGood = isTraining ? unlockedLevel >= 2 : isClean;

    return (
      <div className={`minigame-outcome-card ${isGood ? 'good' : 'rough'}`}>
        <div className="outcome-top-row">
          <span className={`badge ${isGood ? 'badge-cyan' : 'badge-warn'}`}>
            {isTraining
              ? `TRAINING COMPLETE · SKILL LEVEL ${unlockedLevel}`
              : isClean
                ? 'MISSION SUCCESS · CLEAN EVIDENCE'
                : 'STRUGGLED · DAMAGED EVIDENCE'}
          </span>
          <span className="evidence-meta">Rating: {rating} / 100</span>
        </div>

        <div className="dialogue-box dialogue-with-portrait compact">
          <CharacterPortrait characterId={comms.charId} alt={comms.speaker} size="md" />
          <div>
            <div className="speaker-tag">{comms.speaker}</div>
            <p className="dialogue-text">{isGood ? comms.successLine : comms.struggleLine}</p>
          </div>
        </div>

        <div className="summary-mini-grid">
          <div className="mini-stat">
            <span>Success (60%)</span>
            <strong>{Math.round(pendingMetrics.success)}%</strong>
          </div>
          <div className="mini-stat">
            <span>Speed / Quality (25%)</span>
            <strong>{Math.round(pendingMetrics.timeOrQuality)}%</strong>
          </div>
          <div className="mini-stat">
            <span>Mistakes Avoided (15%)</span>
            <strong>{Math.round(pendingMetrics.mistakesAvoided)}%</strong>
          </div>
        </div>

        {pendingMetrics.note && <div className="toast-note">{pendingMetrics.note}</div>}

        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => {
            soundEngine.playClick();
            const final = pendingMetrics;
            setPendingMetrics(null);
            onComplete(final);
          }}
        >
          {isTraining ? 'Log Training & Continue Shift →' : 'Collect Evidence & Debrief →'}
        </button>
      </div>
    );
  }

  return (
    <div className="minigame-scene-wrapper">
      <div className="scene-comms-bar">
        <CharacterPortrait characterId={comms.charId} alt={comms.speaker} size="sm" />
        <div>
          <span className="comms-speaker">LIVE SCENE · {comms.speaker}</span>
          <p className="comms-line">{comms.duringLine}</p>
        </div>
      </div>

      <div className="minigame-split-layout">
        <div className="minigame-main-col">
          {skillId === 'strength' && (
            <StrengthGame mode={mode} skillLevel={skillLevel} onComplete={handleMiniGameDone} />
          )}
          {skillId === 'driving' && (
            <DrivingGame mode={mode} skillLevel={skillLevel} onComplete={handleMiniGameDone} />
          )}
          {skillId === 'detective' && (
            <DetectiveGame mode={mode} skillLevel={skillLevel} onComplete={handleMiniGameDone} />
          )}
          {skillId === 'digital' && (
            <DigitalGame mode={mode} skillLevel={skillLevel} onComplete={handleMiniGameDone} />
          )}
          {skillId === 'agility' && (
            <AgilityGame mode={mode} skillLevel={skillLevel} onComplete={handleMiniGameDone} />
          )}
          {skillId === 'social' && (
            <SocialGame
              mode={mode}
              skillLevel={skillLevel}
              zaraAlly={allies?.zara}
              onComplete={handleMiniGameDone}
            />
          )}
          {skillId === 'strategy' && (
            <StrategyGame
              mode={mode}
              skillLevel={skillLevel}
              allies={allies}
              onComplete={handleMiniGameDone}
            />
          )}
        </div>

        {/* Always-Visible Right-Side Rules Panel */}
        <aside className="minigame-rules-panel" aria-label="Mission rules and controls">
          <div className="rules-panel-head">
            <span className="badge badge-amber">MISSION RULES</span>
            <h4>{rules.title}</h4>
          </div>

          <div className="rules-block">
            <span className="rules-label">WHAT TO PERFORM</span>
            <ul className="rules-list">
              {rules.steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="rules-block">
            <span className="rules-label">CONTROLS</span>
            <p>{rules.controls}</p>
          </div>

          <div className="rules-block">
            <span className="rules-label">TARGET &amp; SKILL EFFECT</span>
            <p className="rules-target">{rules.target}</p>
            <p className="rules-perk">{rules.perkNote}</p>
          </div>

          <div className="rules-weights">
            <span>60% Success</span>
            <span>25% Speed/Quality</span>
            <span>15% No Mistakes</span>
          </div>
        </aside>
      </div>
    </div>
  );
};
