import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const teams = await prisma.team.findMany({
    orderBy: { teamCode: 'asc' },
  });

  const header = [
    'Roll No / Code',
    'Name',
    'College',
    'Batch',
    'Email',
    'Status',
    'Phase',
    'Day',
    'Mission',
    'Training Pts',
    'Mission Pts',
    'Optional Pts',
    'Total Score (/1000)',
    'Clean Evidence (/7)',
    'Trust (/100)',
    'Rank Title',
    'Ending',
    'Shift Time (MM:SS)',
  ];

  const rows = teams.map((t) => {
    const mins = Math.floor((t.shiftDurationSec || 0) / 60);
    const secs = (t.shiftDurationSec || 0) % 60;
    const dur = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    return [
      t.rollNo || t.teamCode,
      `"${(t.name || '').replace(/"/g, '""')}"`,
      `"${(t.institution || '').replace(/"/g, '""')}"`,
      `"${(t.batch || '').replace(/"/g, '""')}"`,
      t.email || '',
      t.status,
      t.phase,
      t.currentDay,
      t.currentMission,
      t.trainingPoints,
      t.missionPoints,
      t.optionalPoints,
      t.totalScore,
      t.cleanEvidenceCount,
      t.trust,
      `"${t.rankTitle}"`,
      t.selectedEnding || '',
      dur,
    ].join(',');
  });

  const csv = [header.join(','), ...rows].join('\n');

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="ctrl-alt-escape-teams.csv"',
    },
  });
}

