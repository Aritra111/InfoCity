import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function checkAdmin() {
  const session = await getSession();
  return Boolean(session && session.role === 'ADMIN');
}

export async function GET() {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let control = await prisma.gameControl.findFirst();
    if (!control) {
      control = await prisma.gameControl.create({
        data: {
          gameStatus: 'active',
          maxUnlockedAct: 3,
          leaderboardEnabled: false,
          allowReplay: false,
        },
      });
    }
    return NextResponse.json({ success: true, control });
  } catch (error) {
    console.error('Game control GET error:', error);
    return NextResponse.json({ error: 'Failed to load game control' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    let control = await prisma.gameControl.findFirst();
    if (!control) {
      control = await prisma.gameControl.create({
        data: {
          gameStatus: 'active',
          maxUnlockedAct: 3,
          leaderboardEnabled: false,
          allowReplay: false,
        },
      });
    }

    if (action === 'setStatus') {
      await prisma.gameControl.update({
        where: { id: control.id },
        data: { gameStatus: body.gameStatus },
      });
    } else if (action === 'setMaxUnlockedAct') {
      await prisma.gameControl.update({
        where: { id: control.id },
        data: { maxUnlockedAct: Number(body.maxUnlockedAct) || 3 },
      });
    } else if (action === 'toggleLeaderboard') {
      await prisma.gameControl.update({
        where: { id: control.id },
        data: { leaderboardEnabled: Boolean(body.enabled) },
      });
    } else if (action === 'toggleReplay') {
      await prisma.gameControl.update({
        where: { id: control.id },
        data: { allowReplay: Boolean(body.enabled) },
      });
    } else if (action === 'resetGame') {
      await prisma.$transaction([
        prisma.stageLog.deleteMany({}),
        prisma.team.updateMany({
          data: {
            phase: 'prologue',
            currentDay: 1,
            currentMission: 1,
            driverName: null,
            plateNumber: null,
            money: 0,
            trust: 50,
            trainingPoints: 0,
            missionPoints: 0,
            optionalPoints: 0,
            totalScore: 0,
            cleanEvidenceCount: 0,
            totalMissionMinutes: 0,
            rankTitle: 'Night Rookie',
            selectedEnding: null,
            endingBOutcome: null,
            shiftStartedAt: null,
            shiftDurationSec: 0,
            gameStateJson: null,
            status: 'registered',
            completedAt: null,
          },
        }),
        prisma.gameControl.update({
          where: { id: control.id },
          data: {
            gameStatus: 'active',
            maxUnlockedAct: 3,
            leaderboardEnabled: false,
          },
        }),
      ]);
    }

    const updated = await prisma.gameControl.findFirst();
    return NextResponse.json({ success: true, control: updated });
  } catch (error) {
    console.error('Game control POST error:', error);
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
  }
}

