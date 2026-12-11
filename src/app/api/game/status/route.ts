import { NextResponse } from 'next/server';
import { getTeamFromCookie } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const team = await getTeamFromCookie();
    if (!team) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.team.update({
      where: { id: team.id },
      data: { lastActiveAt: new Date() },
    });

    const [gameControl, scoringConfig, announcements, shiftRounds] = await Promise.all([
      prisma.gameControl.findFirst(),
      prisma.scoringConfig.findFirst({ where: { active: true } }),
      prisma.announcement.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.shiftRound.findMany({
        orderBy: [{ act: 'asc' }, { stageNumber: 'asc' }],
      }),
    ]);

    let parsedState = null;
    if (team.gameStateJson) {
      try {
        parsedState = JSON.parse(team.gameStateJson);
      } catch {
        parsedState = null;
      }
    }

    return NextResponse.json({
      success: true,
      team: {
        id: team.id,
        teamCode: team.teamCode,
        name: team.name,
        institution: team.institution,
        status: team.status,
        totalScore: team.totalScore,
        rankTitle: team.rankTitle,
      },
      gameState: parsedState,
      scoringConfig,
      gameControl: gameControl ?? {
        gameStatus: 'active',
        maxUnlockedAct: 3,
        leaderboardEnabled: false,
        allowReplay: false,
      },
      announcements,
      shiftRounds,
    });
  } catch (error) {
    console.error('Game status error:', error);
    return NextResponse.json({ error: 'Failed to fetch game status' }, { status: 500 });
  }
}

