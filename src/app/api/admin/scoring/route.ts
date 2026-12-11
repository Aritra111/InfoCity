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
    const config = await prisma.scoringConfig.findFirst({ where: { active: true } });
    return NextResponse.json({ success: true, config });
  } catch (error) {
    console.error('Scoring GET error:', error);
    return NextResponse.json({ error: 'Failed to load scoring config' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await checkAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const sum =
      Number(body.successWeight) +
      Number(body.timeOrQualityWeight) +
      Number(body.mistakesAvoidedWeight);
    if (Math.abs(sum - 1) > 0.01) {
      return NextResponse.json(
        { error: 'Mini-game weights must sum to 1.0' },
        { status: 400 }
      );
    }

    const existing = await prisma.scoringConfig.findFirst({ where: { active: true } });
    const data = {
      successWeight: Number(body.successWeight),
      timeOrQualityWeight: Number(body.timeOrQualityWeight),
      mistakesAvoidedWeight: Number(body.mistakesAvoidedWeight),
      level2MinRating: Number(body.level2MinRating),
      level3MinRating: Number(body.level3MinRating),
      cleanEvidenceMinRating: Number(body.cleanEvidenceMinRating),
      pointsPerTrainingDay: Number(body.pointsPerTrainingDay),
      pointsPerNightMission: Number(body.pointsPerNightMission),
      maxTrainingPoints: Number(body.maxTrainingPoints),
      maxMissionPoints: Number(body.maxMissionPoints),
      maxOptionalPoints: Number(body.maxOptionalPoints),
      maxTotalScore: Number(body.maxTotalScore),
      startingTrust: Number(body.startingTrust),
      cooperativeGain: Number(body.cooperativeGain),
      suspiciousLoss: Number(body.suspiciousLoss),
      active: true,
    };

    const config = existing
      ? await prisma.scoringConfig.update({ where: { id: existing.id }, data })
      : await prisma.scoringConfig.create({ data });

    return NextResponse.json({ success: true, config });
  } catch (error) {
    console.error('Scoring PUT error:', error);
    return NextResponse.json({ error: 'Failed to save scoring config' }, { status: 500 });
  }
}

