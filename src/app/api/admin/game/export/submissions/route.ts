import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const logs = await prisma.stageLog.findMany({
    include: { team: true },
    orderBy: [{ team: { teamCode: 'asc' } }, { stageType: 'asc' }, { stageNumber: 'asc' }],
  });

  const header = [
    'Team Code',
    'Team Name',
    'Stage Type',
    'Stage #',
    'Skill',
    'Title',
    'Success %',
    'Speed/Quality %',
    'Mistakes Avoided %',
    'Weighted Rating',
    'Points',
    'Skill Level',
    'Clean Evidence',
    'Minutes Spent',
    'Submitted At',
  ];

  const rows = logs.map((l) =>
    [
      l.team.teamCode,
      `"${l.team.name.replace(/"/g, '""')}"`,
      l.stageType,
      l.stageNumber,
      l.skillId,
      `"${l.title.replace(/"/g, '""')}"`,
      l.success,
      l.timeOrQuality,
      l.mistakesAvoided,
      l.rating,
      l.points,
      l.skillLevel ?? '',
      l.clean ?? '',
      l.minutesSpent ?? '',
      l.submittedAt.toISOString(),
    ].join(',')
  );

  const csv = [header.join(','), ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ctrl-alt-escape-stage-logs.csv"',
    },
  });
}

