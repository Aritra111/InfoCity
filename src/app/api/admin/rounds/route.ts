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
    const rounds = await prisma.shiftRound.findMany({
      orderBy: [{ act: 'asc' }, { stageNumber: 'asc' }],
    });
    return NextResponse.json({ success: true, rounds });
  } catch (error) {
    console.error('Rounds GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch rounds' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, title, location, npcName, shiftClock, briefingNote, isActive } = body;

    const updated = await prisma.shiftRound.update({
      where: { id: Number(id) },
      data: {
        title,
        location,
        npcName,
        shiftClock,
        briefingNote,
        isActive: Boolean(isActive),
      },
    });

    return NextResponse.json({ success: true, round: updated });
  } catch (error) {
    console.error('Rounds PUT error:', error);
    return NextResponse.json({ error: 'Failed to update round' }, { status: 500 });
  }
}

