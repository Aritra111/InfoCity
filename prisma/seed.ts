import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import storyData from '../data/story.json';
import scoringData from '../data/scoring.json';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting CTRL + ALT + ESCAPE database seed...');

  // 1. Primary Admin User (hidden /admin route)
  const adminHash = await bcrypt.hash('OPTIX@0321', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'optixclubgame@gmail.com' },
    update: { passwordHash: adminHash },
    create: {
      name: 'Optix Game Master',
      email: 'optixclubgame@gmail.com',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });
  console.log('Admin account ready:', admin.email);

  // 2. Demo Teams for quick verification
  const demoTeams = [
    { teamCode: 'CAB-001', name: 'Midnight Runners', pin: '1234', institution: 'KIIT University', leaderName: 'Demo Driver 1' },
    { teamCode: 'CAB-002', name: 'Neon Phantoms', pin: '5678', institution: 'KIIT University', leaderName: 'Demo Driver 2' },
  ];

  for (const dt of demoTeams) {
    const pinHash = await bcrypt.hash(dt.pin, 10);
    await prisma.team.upsert({
      where: { teamCode: dt.teamCode },
      update: {},
      create: {
        teamCode: dt.teamCode,
        name: dt.name,
        pin: pinHash,
        rawPin: dt.pin,
        institution: dt.institution,
        leaderName: dt.leaderName,
        status: 'registered',
      },
    });
  }
  console.log('Demo teams seeded (CAB-001 / 1234, CAB-002 / 5678)');

  // 3. Seed ShiftRounds (7 Act I Days + 7 Act II Missions)
  for (const d of storyData.act1Days) {
    await prisma.shiftRound.upsert({
      where: { act_stageNumber: { act: 1, stageNumber: d.day } },
      update: {
        skillId: d.skillId,
        title: d.title,
        location: d.location,
        npcName: d.trainer,
        shiftClock: d.shiftClock,
      },
      create: {
        act: 1,
        stageNumber: d.day,
        skillId: d.skillId,
        title: d.title,
        location: d.location,
        npcName: d.trainer,
        shiftClock: d.shiftClock,
        briefingNote: d.recap,
        isActive: true,
      },
    });
  }

  for (const m of storyData.act2Missions) {
    const matchingDay = storyData.act1Days.find((d) => d.skillId === m.skillId);
    const loc = (m as any).location || matchingDay?.location || 'InfoCity';
    await prisma.shiftRound.upsert({
      where: { act_stageNumber: { act: 2, stageNumber: m.mission } },
      update: {
        skillId: m.skillId,
        title: m.title,
        location: loc,
        npcName: m.evidenceTitle,
        shiftClock: m.time,
      },
      create: {
        act: 2,
        stageNumber: m.mission,
        skillId: m.skillId,
        title: m.title,
        location: loc,
        npcName: m.evidenceTitle,
        shiftClock: m.time,
        briefingNote: m.brief,
        isActive: true,
      },
    });
  }
  console.log('Seeded 14 ShiftRounds (7 Act I Days + 7 Act II Missions)');

  // 4. ScoringConfig matching the-night-shift/data/scoring.json
  const existingConfig = await prisma.scoringConfig.findFirst({ where: { active: true } });
  if (!existingConfig) {
    await prisma.scoringConfig.create({
      data: {
        successWeight: scoringData.weights.success,
        timeOrQualityWeight: scoringData.weights.timeOrQuality,
        mistakesAvoidedWeight: scoringData.weights.mistakesAvoided,
        level2MinRating: scoringData.skillThresholds.level2MinRating,
        level3MinRating: scoringData.skillThresholds.level3MinRating,
        cleanEvidenceMinRating: scoringData.cleanEvidenceMinRating,
        pointsPerTrainingDay: scoringData.pointsPerTrainingDay,
        pointsPerNightMission: scoringData.pointsPerNightMission,
        maxTrainingPoints: scoringData.maxTrainingPoints,
        maxMissionPoints: scoringData.maxMissionPoints,
        maxOptionalPoints: scoringData.maxOptionalPoints,
        maxTotalScore: scoringData.maxTotalScore,
        startingTrust: scoringData.trust.starting,
        cooperativeGain: scoringData.trust.cooperativeGain,
        suspiciousLoss: scoringData.trust.suspiciousOrViolentLoss,
        active: true,
      },
    });
    console.log('Seeded ScoringConfig');
  }

  // 5. GameControl
  const existingControl = await prisma.gameControl.findFirst();
  if (!existingControl) {
    await prisma.gameControl.create({
      data: {
        gameStatus: 'active',
        maxUnlockedAct: 3,
        leaderboardEnabled: false,
        allowReplay: false,
      },
    });
    console.log('Seeded GameControl');
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

