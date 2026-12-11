import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyPassword, createTeamSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { teamCode, pin, forceLogin } = await request.json();

    if (!teamCode || !pin) {
      return NextResponse.json(
        { error: 'Team Code / Name and Access Code are required' },
        { status: 400 }
      );
    }

    const input = teamCode.trim();
    let team = await prisma.team.findUnique({
      where: { teamCode: input.toUpperCase() },
    });

    if (!team) {
      const allTeams = await prisma.team.findMany();
      team =
        allTeams.find(
          (t) =>
            t.name.toLowerCase() === input.toLowerCase() ||
            t.teamCode.toLowerCase() === input.toLowerCase()
        ) ?? null;
    }

    if (!team || !team.isActive) {
      return NextResponse.json(
        { error: 'Invalid Team Code or Access Code' },
        { status: 401 }
      );
    }

    const isPinValid =
      (team.rawPin && team.rawPin === pin.trim()) ||
      (await verifyPassword(pin.trim(), team.pin));

    if (!isPinValid) {
      return NextResponse.json(
        { error: 'Invalid Team Code or Access Code' },
        { status: 401 }
      );
    }

    const control = await prisma.gameControl.findFirst();

    if (team.status === 'completed' && !control?.allowReplay) {
      return NextResponse.json(
        {
          error: 'Shift already completed',
          code: 'GAME_COMPLETED',
          teamName: team.name,
          totalScore: team.totalScore,
          rankTitle: team.rankTitle,
        },
        { status: 403 }
      );
    }

    // Check active session conflict (within last 2 minutes)
    const TWO_MIN_MS = 2 * 60 * 1000;
    const hasRecentActiveSession =
      Boolean(team.activeSessionId) &&
      Boolean(team.lastActiveAt) &&
      Date.now() - new Date(team.lastActiveAt!).getTime() < TWO_MIN_MS;

    if (hasRecentActiveSession && !forceLogin) {
      return NextResponse.json(
        {
          error: 'This team is already logged in on another device.',
          code: 'SESSION_CONFLICT',
        },
        { status: 409 }
      );
    }

    await createTeamSession(team.id);

    if (team.status === 'registered') {
      await prisma.team.update({
        where: { id: team.id },
        data: { status: 'active' },
      });
    }

    await prisma.auditLog.create({
      data: {
        teamId: team.id,
        action: forceLogin ? 'TEAM_FORCE_LOGIN' : 'TEAM_LOGIN',
        details: `${team.teamCode} (${team.name}) logged in`,
      },
    });

    return NextResponse.json({
      success: true,
      team: {
        id: team.id,
        teamCode: team.teamCode,
        name: team.name,
        status: team.status === 'registered' ? 'active' : team.status,
      },
    });
  } catch (error) {
    console.error('Team login error:', error);
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}

