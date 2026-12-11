import { NextRequest, NextResponse } from 'next/server';
import { getSession, hashPassword } from '@/lib/auth';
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
    const teams = await prisma.team.findMany({
      include: {
        _count: { select: { stageLogs: true } },
      },
      orderBy: { teamCode: 'asc' },
    });

    const now = Date.now();
    const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

    const teamsWithStatus = teams.map((t) => ({
      ...t,
      isOnline: t.lastActiveAt
        ? now - new Date(t.lastActiveAt).getTime() < ONLINE_THRESHOLD_MS
        : false,
      lastActiveAt: t.lastActiveAt ? t.lastActiveAt.toISOString() : null,
    }));

    return NextResponse.json({ success: true, teams: teamsWithStatus });
  } catch (error) {
    console.error('Teams GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch teams' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'create') {
      const { name, teamCode, pin, leaderName, email, phone, institution, department, year } = body;
      if (!name || !teamCode || !pin) {
        return NextResponse.json({ error: 'Name, Team Code, and PIN are required' }, { status: 400 });
      }
      const hashedPin = await hashPassword(String(pin).trim());

      const team = await prisma.team.create({
        data: {
          name: String(name).trim(),
          teamCode: String(teamCode).trim().toUpperCase(),
          pin: hashedPin,
          rawPin: String(pin).trim(),
          leaderName: leaderName || null,
          email: email || null,
          phone: phone || null,
          institution: institution || null,
          department: department || null,
          year: year || null,
          status: 'registered',
        },
      });
      return NextResponse.json({ success: true, team });
    }

    if (action === 'bulk') {
      const count = Math.min(200, Math.max(1, Number(body.count) || 10));
      const prefix = String(body.prefix || 'CAB').trim().toUpperCase();
      const institution = body.institution ? String(body.institution).trim() : null;
      const namePattern = body.namePattern ? String(body.namePattern) : 'Unit #{n}';

      const existing = await prisma.team.findMany({ select: { teamCode: true } });
      const usedCodes = new Set(existing.map((e) => e.teamCode));
      const createdTeams = [];
      let seq = 1;

      while (createdTeams.length < count) {
        const code = `${prefix}-${String(seq).padStart(3, '0')}`;
        seq++;
        if (usedCodes.has(code)) continue;
        usedCodes.add(code);

        const rawPin = Math.floor(1000 + Math.random() * 9000).toString();
        const hashedPin = await hashPassword(rawPin);
        const team = await prisma.team.create({
          data: {
            name: namePattern.replace('{n}', String(seq - 1)),
            teamCode: code,
            pin: hashedPin,
            rawPin,
            institution,
            status: 'registered',
          },
        });
        createdTeams.push(team);
      }

      return NextResponse.json({ success: true, teams: createdTeams });
    }

    if (action === 'delete') {
      await prisma.team.delete({ where: { id: body.id } });
      return NextResponse.json({ success: true });
    }

    if (action === 'reset') {
      await prisma.stageLog.deleteMany({ where: { teamId: body.id } });
      const team = await prisma.team.update({
        where: { id: body.id },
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
      });
      return NextResponse.json({ success: true, team });
    }

    if (action === 'forceLogout') {
      await prisma.team.update({
        where: { id: body.id },
        data: { activeSessionId: null, lastActiveAt: null },
      });
      return NextResponse.json({ success: true });
    }

    if (action === 'deleteAll') {
      await prisma.stageLog.deleteMany({});
      await prisma.team.deleteMany({});
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error: any) {
    console.error('Teams POST error:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'Team Code already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
  }
}

