import { NextRequest, NextResponse } from 'next/server';
import { getTeamFromCookie } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { computeScoreSummary } from '@/engine/scoring';
import { GameState, MissionRecord, TrainingRecord } from '@/types';
import storyData from '../../../../../data/story.json';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const team = await getTeamFromCookie();
    if (!team) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const state = body.state as GameState | undefined;
    if (!state || typeof state !== 'object') {
      return NextResponse.json({ error: 'Invalid game state payload' }, { status: 400 });
    }

    const [gameControl, scoringConfig] = await Promise.all([
      prisma.gameControl.findFirst(),
      prisma.scoringConfig.findFirst({ where: { active: true } }),
    ]);

    if (gameControl?.gameStatus === 'ended') {
      return NextResponse.json(
        { error: 'The tournament has been ended by the Game Master.' },
        { status: 403 }
      );
    }

    // Recompute authoritative scores on the server using the active ScoringConfig
    const summary = computeScoreSummary(state, scoringConfig);
    const isCompleted = state.phase === 'results' && Boolean(state.selectedEnding);

    const startedMs = state.shiftStartedAt ?? (team.shiftStartedAt ? team.shiftStartedAt.getTime() : null);
    const endedMs = state.shiftEndedAt ?? (isCompleted ? Date.now() : null);
    const computedDurationSec = startedMs
      ? Math.max(0, Math.round(((endedMs ?? Date.now()) - startedMs) / 1000))
      : 0;

    await prisma.team.update({
      where: { id: team.id },
      data: {
        lastActiveAt: new Date(),
        phase: state.phase,
        currentDay: state.currentDay,
        currentMission: state.currentMission,
        driverName: state.player?.name || null,
        plateNumber: state.player?.plate || null,
        money: state.money ?? 0,
        trust: state.trust ?? 50,
        trainingPoints: summary.trainingPoints,
        missionPoints: summary.missionPoints,
        optionalPoints: summary.optionalPoints,
        totalScore: summary.finalScore,
        cleanEvidenceCount: summary.cleanEvidenceCount,
        totalMissionMinutes: summary.totalMissionMinutes,
        rankTitle: summary.title,
        selectedEnding: state.selectedEnding ?? null,
        endingBOutcome: state.endingBOutcome ?? null,
        shiftStartedAt: startedMs ? new Date(startedMs) : null,
        shiftDurationSec: computedDurationSec,
        gameStateJson: JSON.stringify(state),
        status: isCompleted ? 'completed' : 'active',
        completedAt: isCompleted && !team.completedAt ? new Date() : team.completedAt,
      },
    });

    // Upsert StageLog rows for each completed training day
    const trainings = Object.values(state.training ?? {}).filter(
      (t): t is TrainingRecord => Boolean(t)
    );
    for (const tr of trainings) {
      const dayMeta = storyData.act1Days.find((d) => d.day === tr.day);
      await prisma.stageLog.upsert({
        where: {
          teamId_stageType_stageNumber: {
            teamId: team.id,
            stageType: 'training',
            stageNumber: tr.day,
          },
        },
        update: {
          success: tr.success,
          timeOrQuality: tr.timeOrQuality,
          mistakesAvoided: tr.mistakesAvoided,
          rating: tr.rating,
          points: tr.points,
          skillLevel: tr.skillLevel,
        },
        create: {
          teamId: team.id,
          stageType: 'training',
          stageNumber: tr.day,
          skillId: tr.skillId,
          title: dayMeta?.title ?? `Day ${tr.day}`,
          success: tr.success,
          timeOrQuality: tr.timeOrQuality,
          mistakesAvoided: tr.mistakesAvoided,
          rating: tr.rating,
          points: tr.points,
          skillLevel: tr.skillLevel,
        },
      });
    }

    // Upsert StageLog rows for each completed Act II mission
    const missions = Object.values(state.missions ?? {}).filter(
      (m): m is MissionRecord => Boolean(m)
    );
    for (const ms of missions) {
      const missionMeta = storyData.act2Missions.find((m) => m.mission === ms.mission);
      await prisma.stageLog.upsert({
        where: {
          teamId_stageType_stageNumber: {
            teamId: team.id,
            stageType: 'mission',
            stageNumber: ms.mission,
          },
        },
        update: {
          success: ms.success,
          timeOrQuality: ms.timeOrQuality,
          mistakesAvoided: ms.mistakesAvoided,
          rating: ms.rating,
          points: ms.points,
          clean: ms.clean,
          minutesSpent: ms.minutesSpent,
          skillPayoffTriggered: ms.skillPayoffTriggered,
          note: ms.evidenceTitle,
        },
        create: {
          teamId: team.id,
          stageType: 'mission',
          stageNumber: ms.mission,
          skillId: ms.skillId,
          title: missionMeta?.title ?? `Mission ${ms.mission}`,
          success: ms.success,
          timeOrQuality: ms.timeOrQuality,
          mistakesAvoided: ms.mistakesAvoided,
          rating: ms.rating,
          points: ms.points,
          clean: ms.clean,
          minutesSpent: ms.minutesSpent,
          skillPayoffTriggered: ms.skillPayoffTriggered,
          note: ms.evidenceTitle,
        },
      });
    }

    return NextResponse.json({
      success: true,
      summary,
      status: isCompleted ? 'completed' : 'active',
    });
  } catch (error) {
    console.error('Game sync error:', error);
    return NextResponse.json({ error: 'Failed to sync game state' }, { status: 500 });
  }
}

