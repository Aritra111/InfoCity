import { NextResponse } from 'next/server';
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
    const [gameControl, teams, totalStageLogs] = await Promise.all([
      prisma.gameControl.findFirst(),
      prisma.team.findMany(),
      prisma.stageLog.count(),
    ]);

    const now = Date.now();
    const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

    const totalTeams = teams.length;
    const onlineTeams = teams.filter(
      (t) => t.lastActiveAt && now - new Date(t.lastActiveAt).getTime() < ONLINE_THRESHOLD_MS
    ).length;
    const activeTeams = teams.filter((t) => t.status === 'active').length;
    const completedTeams = teams.filter((t) => t.status === 'completed').length;
    const avgScore =
      totalTeams > 0
        ? Math.round(teams.reduce((sum, t) => sum + t.totalScore, 0) / totalTeams)
        : 0;

    return NextResponse.json({
      success: true,
      stats: {
        gameStatus: gameControl?.gameStatus ?? 'active',
        maxUnlockedAct: gameControl?.maxUnlockedAct ?? 3,
        leaderboardEnabled: gameControl?.leaderboardEnabled ?? false,
        totalTeams,
        onlineTeams,
        activeTeams,
        completedTeams,
        totalStageLogs,
        avgScore,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}

