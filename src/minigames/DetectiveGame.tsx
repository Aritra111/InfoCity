'use client';

import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { MiniGameMetrics } from '../types';

interface Props {
  mode: 'training' | 'mission';
  skillLevel: 1 | 2 | 3;
  onComplete: (metrics: MiniGameMetrics) => void;
}

interface EvidenceCard {
  id: string;
  title: string;
  body: string;
  clue: string;
}

interface VerdictOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

interface DetectiveRound {
  roundTitle: string;
  prompt: string;
  cards: EvidenceCard[];
  options: VerdictOption[];
}

export const DetectiveGame: React.FC<Props> = ({ mode, skillLevel, onComplete }) => {
  const isMission = mode === 'mission';
  const totalSeconds = 90; // 1 min 30 sec

  const [roundIdx, setRoundIdx] = useState(0);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [wrongRounds, setWrongRounds] = useState(0);
  const [inspected, setInspected] = useState<string[]>([]);
  const [totalInspectedCount, setTotalInspectedCount] = useState(0);
  const [uvEnabled, setUvEnabled] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [feedback, setFeedback] = useState<string>(
    isMission
      ? 'Round 1/3: Inspect the three evidence items on Maya’s desk, then lock in your deduction.'
      : 'Inspect all three statements about the lost bag, then choose which statement is false.'
  );
  const [done, setDone] = useState(false);

  const correctRef = useRef(correctRounds);
  correctRef.current = correctRounds;
  const wrongRef = useRef(wrongRounds);
  wrongRef.current = wrongRounds;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const trainingRounds: DetectiveRound[] = [
    {
      roundTitle: 'Day 3 · Spot the False Statement',
      prompt: 'Tap each statement below to examine its forensic note, then select the false statement.',
      cards: [
        {
          id: 'witness_a',
          title: 'Statement A · Night Watchman',
          body: '“I locked the west alley gate at 10:50 PM. Nobody walked out with a duffel bag while the rain was pouring.”',
          clue: 'Alley gate log shows rain didn’t start until 11:20 PM—consistent with dry tarmac.',
        },
        {
          id: 'witness_b',
          title: 'Statement B · Bakery Clerk',
          body: '“I saw a tall man sprint past the corner at 11:05 PM carrying a soaked leather bag under a broken streetlight.”',
          clue: 'Contradiction! Meter data confirms the downpour started at 11:20 PM—and lamp #14 was repaired at 9 PM.',
        },
        {
          id: 'witness_c',
          title: 'Statement C · Dispatch Courier',
          body: '“I set the bag on the bench while signing the clipboard at 10:58 PM. When I turned back, it was gone.”',
          clue: 'Clipboard timestamp matches 10:58 PM.',
        },
      ],
      options: [
        { id: 'a', label: 'Statement A is False', isCorrect: false },
        { id: 'b', label: 'Statement B is False', isCorrect: true },
        { id: 'c', label: 'Statement C is False', isCorrect: false },
      ],
    },
  ];

  const missionRounds: DetectiveRound[] = [
    {
      roundTitle: 'Round 1/3 · Connect the Liaison Files',
      prompt: 'Examine Maya’s three files and identify what binds all three victims together.',
      cards: [
        {
          id: 'ledger',
          title: 'Torn Ledger Page',
          body: 'Municipal dock permit reversed 5 days after a late meeting logged with “H.M. Rep #04”.',
          clue:
            skillLevel >= 3
              ? 'UV & margin analysis: Faint handwritten initials “A.V.” in the corner—Adrian Vale’s own handwriting.'
              : 'Dates show a 5-day gap between the visit and the permit reversal.',
        },
        {
          id: 'receipt',
          title: 'Hotel Receipt',
          body: 'City councillor checked into Room 408 under a shell firm; voted against transit audit 6 days later.',
          clue: 'Keycard signed out by the same Hale Meridian liaison (#04).',
        },
        {
          id: 'bakery',
          title: 'Photo · Closed Bakery',
          body: 'Old Quarter bakery shutters chained up four days after declining a buyout offer.',
          clue: 'Notice taped to glass carries the exact same Hale Meridian case stamp (#04).',
        },
      ],
      options: [
        { id: 'random', label: 'Unrelated neighborhood robberies', isCorrect: false },
        {
          id: 'coercion',
          label: 'Coercion pattern: flipped within 7 days of Hale #04',
          isCorrect: true,
        },
        { id: 'tax', label: 'Routine municipal tax audits', isCorrect: false },
      ],
    },
    {
      roundTitle: 'Round 2/3 · Verify the #729 Vanishing Timeline',
      prompt: 'Cross-check the old Cab #729 records to spot how Imran was framed six months ago.',
      cards: [
        {
          id: 'fuel_slip',
          title: 'Old Quarter Fuel Receipt',
          body: 'Pump #3 printed a diesel receipt for Cab #729 at 11:05 PM—five miles south of Meridian Tower.',
          clue: 'Fuel pump clock is synced to city GPS and impossible to backdate.',
        },
        {
          id: 'toll_log',
          title: 'Expressway Toll Scan',
          body: 'Meridian Security filed a hit-and-run report placing Cab #729 at Gate 2 at 11:08 PM.',
          clue: 'Driving 5 miles across flooded streets in 3 minutes is physically impossible.',
        },
        {
          id: 'dock_cam',
          title: 'Pier 4 Garage Still',
          body: 'Blurred security still shows a silver sedan carrying duplicate #729 plates at 11:07 PM.',
          clue: 'The plate font has a squared “7” used by Hale Meridian fleet decals.',
        },
      ],
      options: [
        { id: 'imran_speed', label: 'Imran sped through the toll at 140 km/h', isCorrect: false },
        { id: 'pump_broken', label: 'The Old Quarter fuel pump clock was off by an hour', isCorrect: false },
        {
          id: 'cloned_plates',
          label: 'Duplicate #729 plates were staged on a Hale Meridian sedan',
          isCorrect: true,
        },
      ],
    },
    {
      roundTitle: 'Round 3/3 · Trace the Lantern Architect',
      prompt: 'Inspect the final archive fragments to identify who designed Project Lantern’s filing system.',
      cards: [
        {
          id: 'wire_memo',
          title: 'Offshore Retainer Memo',
          body: 'Payment signed by Victor Hale: “Final tranche for Lantern schema & blackout index.”',
          clue: 'Payee line is redacted except for the title: “Lead Systems Architect”.',
        },
        {
          id: 'call_log',
          title: 'Encrypted Switchboard Log',
          body: 'Seven midnight calls routed from a private tower suite matching tonight’s exact stops.',
          clue: 'Every call ends with the same two-tone clearance chime you heard at 11:00 PM.',
        },
        {
          id: 'margin_note',
          title: 'Original Blueprint Margin',
          body: 'Schema header carries an inked revision stamp beneath a coffee ring.',
          clue:
            skillLevel >= 3
              ? 'UV Loupe confirms cursive signature: “A.V. — Adrian Vale, Architect”.'
              : 'Initials “A.V.” appear next to the earliest Project Lantern table.',
        },
      ],
      options: [
        { id: 'victor_only', label: 'Victor Hale coded and filed every ledger himself', isCorrect: false },
        {
          id: 'adrian_vale',
          label: 'Adrian Vale (“A.V.”) architected Project Lantern’s system',
          isCorrect: true,
        },
        { id: 'zara_club', label: 'Zara Khan ran the Lantern database from her club', isCorrect: false },
      ],
    },
  ];

  const rounds = isMission ? missionRounds : trainingRounds;
  const currentRound = rounds[roundIdx];

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setDone(true);
          const totalR = isMission ? 3 : 1;
          const wins = correctRef.current;
          const success = wins === 0 ? 0 : Math.round((wins / totalR) * 100);
          onCompleteRef.current({
            success,
            timeOrQuality: wins === 0 ? 0 : Math.round((wins / totalR) * 40),
            mistakesAvoided: wins === 0 ? 0 : Math.round((wins / totalR) * 100),
            note: wins === 0 ? 'Time expired before completing the case deductions.' : undefined,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [done, isMission]);

  const inspectCard = (id: string) => {
    if (done) return;
    soundEngine.playClick();
    if (!inspected.includes(id)) {
      setInspected((prev) => [...prev, id]);
      setTotalInspectedCount((c) => c + 1);
    }
  };

  const handleVerdict = (option: VerdictOption) => {
    if (done) return;

    const nextCorrect = correctRounds + (option.isCorrect ? 1 : 0);
    const nextWrong = wrongRounds + (option.isCorrect ? 0 : 1);

    if (option.isCorrect) {
      soundEngine.playSuccess();
    } else {
      soundEngine.playWarn();
    }

    setCorrectRounds(nextCorrect);
    setWrongRounds(nextWrong);

    if (roundIdx + 1 < rounds.length) {
      const nextIdx = roundIdx + 1;
      setRoundIdx(nextIdx);
      setInspected([]);
      setFeedback(
        option.isCorrect
          ? `Round ${roundIdx + 1} verified! Moving to Round ${nextIdx + 1}/${rounds.length}.`
          : `Round ${roundIdx + 1} logged as incorrect (0 pts for that round). Moving to Round ${nextIdx + 1}/${rounds.length}.`
      );
      return;
    }

    // Final round finished
    setDone(true);
    const totalR = rounds.length;
    const totalPossibleCards = rounds.reduce((s, r) => s + r.cards.length, 0);
    const inspectedRatio = Math.min(1, totalInspectedCount / Math.max(1, totalPossibleCards));

    if (nextCorrect === 0) {
      onCompleteRef.current({
        success: 0,
        timeOrQuality: 0,
        mistakesAvoided: 0,
        note: isMission
          ? 'Incorrect deductions across all 3 rounds (0 points).'
          : 'Wrong statement selected (0 points).',
      });
      return;
    }

    const success = Math.round((nextCorrect / totalR) * 100);
    const rawTimeScore = Math.min(
      100,
      Math.round((secondsLeft / totalSeconds) * 70 + inspectedRatio * 30)
    );
    const timeOrQuality = Math.round(rawTimeScore * (nextCorrect / totalR));
    const mistakesAvoided = Math.max(0, Math.round((nextCorrect / totalR) * 100));
    const handwritingSpotted = isMission && skillLevel >= 3 && nextCorrect >= 2;

    onCompleteRef.current({
      success,
      timeOrQuality,
      mistakesAvoided,
      note: handwritingSpotted
        ? `Solved ${nextCorrect}/${totalR} rounds and spotted Adrian's handwriting ('A.V.')!`
        : isMission
        ? `Completed ${nextCorrect}/${totalR} forensic rounds (${nextWrong} wrong).`
        : option.label,
    });
  };

  return (
    <div className="minigame-card">
      <div className="minigame-header">
        <div>
          <span className="badge badge-cyan">
            {isMission
              ? `Mission 3 · Maya's Desk (Round ${roundIdx + 1}/${rounds.length})`
              : 'Day 3 · Small Things'}
          </span>
          <h3>{currentRound.roundTitle}</h3>
        </div>
        <div className="hud-pills">
          <span className="pill">
            Time: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </span>
          <span className="pill">
            Clues: {inspected.length}/{currentRound.cards.length}
          </span>
          {isMission && (
            <span className="pill">
              Score: {correctRounds}/{rounds.length}
            </span>
          )}
        </div>
      </div>

      <p className="minigame-instructions">{currentRound.prompt}</p>

      {isMission && (
        <div className="skill-perk-box">
          {skillLevel >= 2 ? (
            <div className="perk-row">
              <div>
                <strong>Detective Lv {skillLevel}:</strong>{' '}
                {skillLevel === 3
                  ? 'UV Loupe active—reveals Adrian’s hidden handwriting on key files.'
                  : 'Forensic Loupe available to inspect liaison stamps.'}
              </div>
              <button
                type="button"
                className={`btn btn-sm ${uvEnabled ? 'btn-cyan' : 'btn-outline'}`}
                onClick={() => {
                  soundEngine.playClick();
                  setUvEnabled((v) => !v);
                }}
              >
                {uvEnabled ? 'UV Loupe: ON' : 'Toggle UV Loupe'}
              </button>
            </div>
          ) : (
            <div className="perk-locked">
              Detective Lv 1: No forensic loupe—read every timestamp carefully on your own.
            </div>
          )}
        </div>
      )}

      <div className="evidence-cards-grid">
        {currentRound.cards.map((card) => {
          const isOpen = inspected.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              className={`doc-card ${isOpen ? 'inspected' : ''} ${uvEnabled ? 'uv-lit' : ''}`}
              onClick={() => inspectCard(card.id)}
            >
              <div className="doc-title">{card.title}</div>
              <p className="doc-body">{card.body}</p>
              <div className="doc-clue">
                {isOpen ? (
                  <>
                    <strong>Note:</strong> {card.clue}
                  </>
                ) : (
                  <span className="tap-hint">Tap to inspect clue</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="feedback-line">{feedback}</div>

      <div className="verdict-grid">
        {currentRound.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="btn btn-outline"
            disabled={done}
            onClick={() => handleVerdict(opt)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
