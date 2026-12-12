'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import storyData from '../../../data/story.json';
import { soundEngine } from '@/audio/soundEngine';
import { Act1Screen } from '@/components/Act1Screen';
import { Act2Screen } from '@/components/Act2Screen';
import { Act3Screen } from '@/components/Act3Screen';
import { CaseBriefScreen } from '@/components/CaseBriefScreen';
import { CaseDossierModal, DossierTab } from '@/components/CaseDossierModal';
import { PlayerCreation } from '@/components/PlayerCreation';
import { PrologueCinematic } from '@/components/PrologueCinematic';
import { ResultsScreen } from '@/components/ResultsScreen';
import { TheCallScreen } from '@/components/TheCallScreen';
import { TopHud } from '@/components/TopHud';
import { ViceCabBackdrop } from '@/components/ViceCabBackdrop';
import { BrandLogoBar } from '@/components/BrandLogoBar';
import {
  applyTrustDelta,
  buildMissionRecord,
  buildTrainingRecord,
  computeScoreSummary,
  createInitialGameState,
  resolveEndingBOutcome,
  SCORING,
} from '@/engine/scoring';
import {
  EndingId,
  GameState,
  MiniGameMetrics,
  ScoringRulesOverride,
  SkillId,
} from '@/types';
import { SKILL_ENVIRONMENTS } from '@/utils/environments';
import { downloadParticipationCertificate } from '@/utils/certificate';
import { AlertTriangle, Bell, CheckCircle2, Download, Lock, PauseCircle, X } from 'lucide-react';

interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  urgency: string;
}

interface GameControlState {
  gameStatus: string;
  maxUnlockedAct: number;
  leaderboardEnabled: boolean;
  allowReplay: boolean;
}

export default function GamePlayPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [teamInfo, setTeamInfo] = useState<{
    id: string;
    teamCode: string;
    name: string;
    status: string;
  } | null>(null);
  const [state, setState] = useState<GameState>(() => createInitialGameState());
  const [thankYouVisible, setThankYouVisible] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [dossierTab, setDossierTab] = useState<DossierTab | null>(null);
  const [scoringConfig, setScoringConfig] = useState<ScoringRulesOverride | null>(null);
  const [gameControl, setGameControl] = useState<GameControlState>({
    gameStatus: 'active',
    maxUnlockedAct: 3,
    leaderboardEnabled: false,
    allowReplay: false,
  });
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [dismissedAnnouncements, setDismissedAnnouncements] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);

  const hydratedRef = useRef(false);

  useEffect(() => {
    return soundEngine.subscribe(setMuted);
  }, []);

  const fetchStatus = useCallback(async (isInitial = false) => {
    try {
      const res = await fetch('/api/game/status', { cache: 'no-store' });
      if (res.status === 401) {
        router.push('/');
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setTeamInfo((prev) =>
          JSON.stringify(prev) === JSON.stringify(data.team) ? prev : data.team
        );
        if (data.scoringConfig) {
          setScoringConfig((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.scoringConfig) ? prev : data.scoringConfig
          );
        }
        if (data.gameControl) {
          setGameControl((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.gameControl) ? prev : data.gameControl
          );
        }
        if (Array.isArray(data.announcements)) {
          setAnnouncements((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.announcements) ? prev : data.announcements
          );
        }

        if (isInitial) {
          if (data.gameState && typeof data.gameState === 'object') {
            const base = createInitialGameState();
            const restored: GameState = {
              ...base,
              ...data.gameState,
              player: { ...base.player, ...(data.gameState.player ?? {}) },
              allies: { ...base.allies, ...(data.gameState.allies ?? {}) },
              flags: { ...base.flags, ...(data.gameState.flags ?? {}) },
              training: { ...base.training, ...(data.gameState.training ?? {}) },
              missions: { ...base.missions, ...(data.gameState.missions ?? {}) },
              optionalEarned: { ...base.optionalEarned, ...(data.gameState.optionalEarned ?? {}) },
            };
            if (restored.phase === 'title') restored.phase = 'prologue';
            setState(restored);
          } else {
            const fresh = createInitialGameState();
            fresh.phase = 'prologue';
            setState(fresh);
          }
          hydratedRef.current = true;
          setLoading(false);
        }
      }
    } catch (err) {
      console.error('Status fetch error:', err);
      if (isInitial) setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchStatus(true);
    const interval = setInterval(() => fetchStatus(false), 5000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  // Sync GameState to server whenever it changes (after initial hydration)
  useEffect(() => {
    if (!hydratedRef.current || loading || thankYouVisible) return;
    let active = true;
    const syncToServer = async () => {
      try {
        setSyncing(true);
        await fetch('/api/game/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state }),
        });
      } catch (err) {
        console.error('Sync error:', err);
      } finally {
        if (active) setSyncing(false);
      }
    };
    syncToServer();
    return () => {
      active = false;
    };
  }, [state, loading]);

  const handleLogout = async () => {
    soundEngine.playClick();
    await fetch('/api/auth/team-logout', { method: 'POST' });
    router.push('/');
  };

  // Dynamic environment background
  let activeBg = '/images/environments/city_hero.jpg';
  let showCab = true;

  if (state.phase === 'creation' || state.phase === 'case_brief' || state.phase === 'the_call') {
    activeBg = '/images/environments/taxi_cabin.jpg';
    showCab = true;
  } else if (state.phase === 'act1_day') {
    const d = storyData.act1Days[state.currentDay - 1];
    activeBg =
      state.act1Step === 'fare'
        ? '/images/environments/taxi_cabin.jpg'
        : SKILL_ENVIRONMENTS[d.skillId as SkillId].image;
    showCab = state.act1Step !== 'training';
  } else if (state.phase === 'act2_mission') {
    const m = storyData.act2Missions[state.currentMission - 1];
    activeBg = SKILL_ENVIRONMENTS[m.skillId as SkillId].image;
    showCab = state.act2Step !== 'minigame';
  } else if (state.phase === 'act3_reveal') {
    activeBg = '/images/environments/corporate.jpg';
    showCab = false;
  }

  const handleToggleMute = () => {
    soundEngine.toggleMute();
  };

  const handleEndGame = async () => {
    try {
      await fetch('/api/game/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state }),
      });
      await fetch('/api/auth/team-logout', { method: 'POST' });
    } catch { }
    setThankYouVisible(true);
  };

  const handleCompleteTraining = (skillId: SkillId, metrics: MiniGameMetrics) => {
    setState((prev) => {
      const bonus =
        skillId === 'strategy' && prev.flags.day1StrategyBonus
          ? SCORING.day1WalkAwayStrategyBonus
          : 0;
      const rec = buildTrainingRecord(prev.currentDay, skillId, metrics, bonus, scoringConfig);
      const unlocked = prev.unlockedArcadeSkills.includes(skillId)
        ? prev.unlockedArcadeSkills
        : [...prev.unlockedArcadeSkills, skillId];
      soundEngine.playMessageChime();
      return {
        ...prev,
        act1Step: 'watcher_message',
        training: { ...prev.training, [skillId]: rec },
        unlockedArcadeSkills: unlocked,
        lastChoiceSummary: metrics.note ?? null,
      };
    });
  };

  const handleSelectChoice = (choiceId: string) => {
    setState((prev) => {
      const dayData = storyData.act1Days[prev.currentDay - 1];
      const choice = dayData.choices.find((c) => c.id === choiceId);
      if (!choice) return prev;

      const trustUpdate = applyTrustDelta(
        prev,
        choice.trustType as 'cooperative' | 'suspicious' | 'neutral',
        scoringConfig
      );

      const nextOptional = { ...prev.optionalEarned };
      if (choice.optionalKey) {
        nextOptional[choice.optionalKey] = true;
      }

      const nextAllies = { ...prev.allies };
      const nextFlags = { ...prev.flags };
      if ('allyFlag' in choice) {
        if (choice.allyFlag === 'elena') nextAllies.elena = true;
        if (choice.allyFlag === 'maya') nextAllies.maya = true;
        if (choice.allyFlag === 'kabir_trace') nextAllies.kabirTrace = true;
        if (choice.allyFlag === 'zara') nextAllies.zara = true;
        if (choice.allyFlag === 'meera_imran') {
          nextAllies.meeraImran = true;
          nextFlags.listenedToImran = true;
        }
      }
      if ('strategyBonus' in choice && choice.strategyBonus) {
        nextFlags.day1StrategyBonus = true;
      }

      if (dayData.day === 1 && choice.id === 'shove_back') nextFlags.day1Violent = true;
      if (dayData.day === 2 && choice.id === 'risky_shortcut') nextFlags.day2Reckless = true;
      if (dayData.day === 3 && choice.id === 'keep_cash') nextFlags.day3KeptCash = true;
      if (dayData.day === 4 && choice.id === 'remove_tracker') nextFlags.day4TrackerRemoved = true;
      if (dayData.day === 5 && choice.id === 'skip_safety') nextFlags.day5SkippedSafety = true;
      if (dayData.day === 6 && choice.id === 'repeat_secret') nextFlags.day6RepeatedSecret = true;
      if (dayData.day === 7 && choice.id === 'leave_for_fare') nextFlags.day7LeftImran = true;

      return {
        ...prev,
        ...trustUpdate,
        money: Math.max(0, prev.money + (choice.fareDelta ?? 0)),
        optionalEarned: nextOptional,
        allies: nextAllies,
        flags: nextFlags,
        act1Step: 'day_summary',
        lastChoiceSummary: choice.outcome,
      };
    });
  };

  const handleCompleteMission = (
    missionNumber: number,
    skillId: SkillId,
    metrics: MiniGameMetrics
  ) => {
    setState((prev) => {
      const missionMeta = storyData.act2Missions[missionNumber - 1];
      const trainedLevel = prev.training[skillId]?.skillLevel ?? 1;
      const payoffTriggered = trainedLevel >= 2 && metrics.success >= 60;
      const rec = buildMissionRecord(
        missionNumber,
        skillId,
        metrics,
        missionMeta.evidenceTitle,
        missionMeta.evidenceSummary,
        payoffTriggered,
        scoringConfig
      );

      const nextFlags = { ...prev.flags };
      const nextOptional = { ...prev.optionalEarned };

      if (missionNumber === 3 && trainedLevel >= 3 && metrics.success >= 60) {
        nextFlags.m3HandwritingSpotted = true;
      }
      if (missionNumber === 4 && metrics.bonusFlags?.creatorRecovered) {
        nextFlags.creatorRecovered = true;
        nextOptional.mission4_creator_recovered = true;
      }
      if (missionNumber === 6 && metrics.bonusFlags?.fullStory) {
        nextFlags.zaraFullStory = true;
        nextOptional.mission6_full_story = true;
      }
      if (missionNumber === 7) {
        if (metrics.bonusFlags?.secretBackup) {
          nextFlags.secretBackup = true;
          nextOptional.mission7_secret_backup = true;
        }
        if (metrics.bonusFlags?.victorRecorded) {
          nextFlags.victorRecorded = true;
          nextOptional.mission7_record_victor = true;
        }
      }

      return {
        ...prev,
        act2Step: 'debrief',
        missions: { ...prev.missions, [missionNumber]: rec },
        flags: nextFlags,
        optionalEarned: nextOptional,
        lastChoiceSummary: metrics.note ?? null,
      };
    });
  };

  const handleResolveConfrontation = (pressAdrian: boolean) => {
    setState((prev) => {
      const trustUpdate = applyTrustDelta(prev, pressAdrian ? 'suspicious' : 'neutral', scoringConfig);
      return {
        ...prev,
        ...trustUpdate,
        flags: {
          ...prev.flags,
          pressedAdrianM4: pressAdrian,
        },
        currentMission: 5,
        act2Step: 'brief',
        lastChoiceSummary: null,
      };
    });
  };

  const handleNextMission = () => {
    setState((prev) => {
      if (prev.currentMission === 4) {
        return { ...prev, act2Step: 'confrontation' };
      }
      if (prev.currentMission < 7) {
        return {
          ...prev,
          currentMission: prev.currentMission + 1,
          act2Step: 'brief',
          lastChoiceSummary: null,
        };
      }
      const nextOptional = { ...prev.optionalEarned };
      if (prev.flags.listenedToImran) {
        nextOptional.imran_warning_payoff = true;
      }
      return {
        ...prev,
        phase: 'act3_reveal',
        optionalEarned: nextOptional,
        lastChoiceSummary: null,
      };
    });
  };

  const handleChooseEnding = (ending: EndingId) => {
    setState((prev) => {
      const summary = computeScoreSummary(prev, scoringConfig);
      const endingBOutcome =
        ending === 'B' ? resolveEndingBOutcome(summary.cleanEvidenceCount) : null;
      const moneyBonus = ending === 'A' ? SCORING.economy.adrianNightOffer : 0;

      return {
        ...prev,
        phase: 'results',
        selectedEnding: ending,
        endingBOutcome,
        shiftEndedAt: prev.shiftEndedAt ?? Date.now(),
        money: prev.money + moneyBonus,
        flags: {
          ...prev.flags,
          briefcaseHandedOver: ending === 'A',
        },
      };
    });
  };

  const activeAnnouncements = announcements.filter((a) => !dismissedAnnouncements.has(a.id));

  // Act gate enforcement by Game Master
  const isActBlocked =
    (state.phase === 'act2_mission' && gameControl.maxUnlockedAct < 2) ||
    (state.phase === 'act3_reveal' && gameControl.maxUnlockedAct < 3);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#070913] text-white relative overflow-x-hidden">
        <ViceCabBackdrop showCab={true} />
        <BrandLogoBar />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="relative z-10 text-center space-y-3 bg-[#0a0f20]/85 border border-pink-500/30 px-6 sm:px-8 py-6 rounded-2xl backdrop-blur-xl">
            <div className="text-xs font-mono text-cyan-300 uppercase tracking-widest">
              Initializing Cab #729
            </div>
            <div className="text-xl font-black vice-gradient-text">CTRL + ALT + ESCAPE</div>
          </div>
        </div>
      </div>
    );
  }

  if (thankYouVisible) {
    const summary = computeScoreSummary(state, scoringConfig);
    const totalSec = state.shiftStartedAt
      ? Math.max(0, Math.round(((state.shiftEndedAt ?? Date.now()) - state.shiftStartedAt) / 1000))
      : 0;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return (
      <div className="min-h-screen flex flex-col bg-[#070913] text-white relative overflow-x-hidden">
        <ViceCabBackdrop showCab={true} />
        <BrandLogoBar />
        <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
          <div className="relative z-10 max-w-lg w-full bg-[#0a0f20]/92 border border-pink-500/35 rounded-3xl p-6 sm:p-10 text-center space-y-5 backdrop-blur-xl shadow-2xl">
            <CheckCircle2 size={48} className="text-cyan-300 mx-auto" />
            <div className="text-xs font-mono uppercase tracking-[0.22em] text-amber-300">
              Shift Logged &amp; Session Closed
            </div>
            <h1 className="text-3xl sm:text-4xl font-black vice-gradient-text">
              Thank You for Playing!
            </h1>
            <p className="text-sm text-slate-300">
              Thank you, <strong className="text-white">{teamInfo?.name || state.player.name || 'Driver'}</strong>. Your final score and shift time have been recorded for the Game Master.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-center">
              <div className="p-3 rounded-2xl bg-[#11182e]/85 border border-slate-700/70">
                <div className="text-[10px] font-mono text-slate-400 uppercase">Score</div>
                <div className="text-xl font-black text-amber-300 mt-0.5">{summary.finalScore}/1000</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#11182e]/85 border border-slate-700/70">
                <div className="text-[10px] font-mono text-slate-400 uppercase">Rank</div>
                <div className="text-sm font-bold text-pink-300 mt-1.5">{summary.title}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#11182e]/85 border border-slate-700/70">
                <div className="text-[10px] font-mono text-slate-400 uppercase">Shift Time</div>
                <div className="text-xl font-black text-cyan-300 mt-0.5">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={downloadingCert}
                onClick={async () => {
                  setDownloadingCert(true);
                  try {
                    await downloadParticipationCertificate(teamInfo?.name || state.player.name || 'Participant');
                  } finally {
                    setDownloadingCert(false);
                  }
                }}
                className="w-full py-3.5 rounded-xl text-sm font-bold uppercase tracking-wider bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/30 transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <Download size={16} />
                <span>{downloadingCert ? 'Generating...' : 'Download Certificate'}</span>
              </button>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="w-full vice-cta-btn py-3.5 rounded-xl text-sm uppercase tracking-wider cursor-pointer"
              >
                Back to Login →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <ViceCabBackdrop showCab={showCab} backgroundUrl={activeBg} />

      <TopHud
        state={state}
        muted={muted}
        teamCode={teamInfo?.teamCode}
        teamName={teamInfo?.name}
        leaderboardEnabled={gameControl.leaderboardEnabled}
        onOpenLeaderboard={() => router.push('/game/leaderboard')}
        onLogout={handleLogout}
        onToggleMute={handleToggleMute}
        onOpenMap={() => {
          soundEngine.playClick();
          setDossierTab('map');
        }}
        onOpenBoard={() => {
          soundEngine.playClick();
          setDossierTab('board');
        }}
        onOpenDossier={() => {
          soundEngine.playClick();
          setDossierTab('brief');
        }}
        onGoTitle={() => {
          soundEngine.playClick();
          setDossierTab('brief');
        }}
      />

      {/* Live Announcements from Game Master */}
      {activeAnnouncements.length > 0 && (
        <div className="relative z-20 max-w-5xl mx-auto w-full px-4 pt-3 space-y-2">
          {activeAnnouncements.map((a) => {
            const cls =
              a.urgency === 'EMERGENCY'
                ? 'bg-red-950/90 border-red-500/70 text-red-100'
                : a.urgency === 'WARNING'
                  ? 'bg-amber-950/90 border-amber-500/70 text-amber-100'
                  : 'bg-cyan-950/85 border-cyan-400/50 text-cyan-100';
            return (
              <div
                key={a.id}
                className={`flex items-start justify-between gap-3 px-4 py-2.5 rounded-xl border backdrop-blur-md text-xs shadow-lg ${cls}`}
              >
                <div className="flex items-start gap-2.5">
                  <Bell size={15} className="shrink-0 mt-0.5" />
                  <div>
                    <strong className="uppercase tracking-wider mr-2">[{a.urgency}] {a.title}:</strong>
                    <span>{a.message}</span>
                  </div>
                </div>
                <button
                  onClick={() =>
                    setDismissedAnnouncements((prev) => new Set(prev).add(a.id))
                  }
                  className="opacity-70 hover:opacity-100 p-0.5"
                  aria-label="Dismiss announcement"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {dossierTab && (
        <CaseDossierModal
          state={state}
          initialTab={dossierTab}
          onClose={() => setDossierTab(null)}
        />
      )}

      {/* Paused / Ended / Act-Locked Overlays */}
      {gameControl.gameStatus === 'paused' && (
        <div className="fixed inset-0 z-50 bg-[#050711]/90 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0c1226] border border-amber-400/50 rounded-3xl p-8 text-center space-y-3 shadow-2xl">
            <PauseCircle size={44} className="text-amber-400 mx-auto" />
            <h2 className="text-2xl font-black text-white">Shift Paused by Game Master</h2>
            <p className="text-sm text-slate-300">
              Hold position inside Cab #729. Your progress and score are safely saved and will
              resume automatically when the Game Master unpauses.
            </p>
          </div>
        </div>
      )}

      {gameControl.gameStatus === 'ended' && state.phase !== 'results' && (
        <div className="fixed inset-0 z-50 bg-[#050711]/92 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0c1226] border border-pink-500/50 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
            <AlertTriangle size={44} className="text-pink-400 mx-auto" />
            <h2 className="text-2xl font-black text-white">Shift Ended by Game Master</h2>
            <p className="text-sm text-slate-300">
              The tournament clock has closed. Your current score is locked and recorded on the
              official leaderboard.
            </p>
            {gameControl.leaderboardEnabled && (
              <button
                onClick={() => router.push('/game/leaderboard')}
                className="w-full vice-cta-btn py-3 rounded-xl text-sm uppercase"
              >
                View Live Standings
              </button>
            )}
          </div>
        </div>
      )}

      {isActBlocked && gameControl.gameStatus === 'active' && (
        <div className="fixed inset-0 z-40 bg-[#050711]/88 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0c1226] border border-cyan-400/50 rounded-3xl p-8 text-center space-y-3 shadow-2xl">
            <Lock size={40} className="text-cyan-300 mx-auto" />
            <h2 className="text-xl font-black text-white">Next Act Locked by Game Master</h2>
            <p className="text-sm text-slate-300">
              Hold position in Cab #729. Wait for the Game Master signal to unlock Act{' '}
              {gameControl.maxUnlockedAct + 1}.
            </p>
          </div>
        </div>
      )}

      <main className="main-stage">
        {state.phase === 'prologue' && (
          <PrologueCinematic
            onFinish={() => {
              soundEngine.unlockAndStartAmbience();
              setState((prev) => ({ ...prev, phase: 'creation' }));
            }}
          />
        )}

        {state.phase === 'creation' && (
          <PlayerCreation
            initialProfile={state.player}
            onEngineStart={() =>
              setState((prev) => ({
                ...prev,
                shiftStartedAt: prev.shiftStartedAt ?? Date.now(),
              }))
            }
            onComplete={(profile) =>
              setState((prev) => ({
                ...prev,
                player: profile,
                shiftStartedAt: prev.shiftStartedAt ?? Date.now(),
                phase: 'case_brief',
                currentDay: 1,
                act1Step: 'fare',
              }))
            }
          />
        )}

        {state.phase === 'case_brief' && (
          <CaseBriefScreen
            state={state}
            onBeginDay1={() =>
              setState((prev) => ({
                ...prev,
                phase: 'act1_day',
                currentDay: 1,
                act1Step: 'fare',
              }))
            }
          />
        )}

        {state.phase === 'act1_day' && (
          <Act1Screen
            state={state}
            onSelectFare={(fareAmount, note) =>
              setState((prev) => ({
                ...prev,
                money: prev.money + fareAmount,
                act1Step: 'training',
                lastChoiceSummary: note,
              }))
            }
            onCompleteTraining={handleCompleteTraining}
            onAdvanceFromWatcher={() =>
              setState((prev) => ({ ...prev, act1Step: 'choice' }))
            }
            onSelectChoice={handleSelectChoice}
            onNextDay={() =>
              setState((prev) =>
                prev.currentDay < 7
                  ? {
                    ...prev,
                    currentDay: prev.currentDay + 1,
                    act1Step: 'fare',
                    lastChoiceSummary: null,
                  }
                  : { ...prev, phase: 'the_call', lastChoiceSummary: null }
              )
            }
          />
        )}

        {state.phase === 'the_call' && (
          <TheCallScreen
            state={state}
            onBeginAct2={() =>
              setState((prev) => ({
                ...prev,
                phase: 'act2_mission',
                currentMission: 1,
                act2Step: 'brief',
                lastChoiceSummary: null,
              }))
            }
          />
        )}

        {state.phase === 'act2_mission' && (
          <Act2Screen
            state={state}
            onStartMissionMiniGame={() =>
              setState((prev) => ({ ...prev, act2Step: 'minigame' }))
            }
            onCompleteMission={handleCompleteMission}
            onResolveConfrontation={handleResolveConfrontation}
            onNextMission={handleNextMission}
          />
        )}

        {state.phase === 'act3_reveal' && (
          <Act3Screen state={state} onChooseEnding={handleChooseEnding} />
        )}

        {state.phase === 'results' && (
          <ResultsScreen
            state={state}
            accountName={teamInfo?.name}
            onEndGame={handleEndGame}
          />
        )}

        {syncing && (
          <div className="fixed bottom-3 right-4 z-30 text-[10px] font-mono text-cyan-300/75 bg-[#070913]/80 border border-cyan-500/25 px-2.5 py-1 rounded-full">
            SYNCING SHIFT...
          </div>
        )}
      </main>
    </div>
  );
}

