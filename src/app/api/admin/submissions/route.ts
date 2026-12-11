import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function checkAdmin() {
  const session = await getSession();
  return Boolean(session && session.role === 'ADMIN');
}

export async function GET(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const stageType = searchParams.get('stageType'); // "training" | "mission"
    const stageNumber = searchParams.get('stageNumber');
    const teamCode = searchParams.get('teamCode')?.trim().toUpperCase();

    const where: any = {};
    if (stageType && stageType !== 'All') where.stageType = stageType;
    if (stageNumber && stageNumber !== 'All') where.stageNumber = Number(stageNumber);
    if (teamCode) {
      where.team = {
        OR: [
          { teamCode: { contains: teamCode } },
          { name: { contains: searchParams.get('teamCode')?.trim() } },
        ],
      };
    }

    const [logs, teams] = await Promise.all([
      prisma.stageLog.findMany({
        where,
        include: {
          team: {
            select: {
              teamCode: true,
              name: true,
              institution: true,
              totalScore: true,
              trust: true,
              cleanEvidenceCount: true,
              rankTitle: true,
              selectedEnding: true,
            },
          },
        },
        orderBy: [{ submittedAt: 'desc' }],
      }),
      prisma.team.findMany({
        include: { stageLogs: true },
        orderBy: [{ totalScore: 'desc' }, { cleanEvidenceCount: 'desc' }],
      }),
    ]);

    return NextResponse.json({ success: true, logs, teams });
  } catch (error) {
    console.error('Submissions GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch shift logs' }, { status: 500 });
  }
}

