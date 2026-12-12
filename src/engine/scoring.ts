import scoringData from '../../data/scoring.json';
import {
  EndingBOutcomeId,
  GameState,
  MiniGameMetrics,
  MissionRecord,
  ScoringRulesOverride,
  SkillId,
  TrainingRecord,
} from '../types';

export const SCORING = scoringData;

export function getActiveScoring(override?: Partial<ScoringRulesOverride> | null) {
  return {
    weights: {
      success: override?.successWeight ?? SCORING.weights.success,
      timeOrQuality: override?.timeOrQualityWeight ?? SCORING.weights.timeOrQuality,
      mistakesAvoided: override?.mistakesAvoidedWeight ?? SCORING.weights.mistakesAvoided,
    },
    skillThresholds: {
      level2MinRating: override?.level2MinRating ?? SCORING.skillThresholds.level2MinRating,
      level3MinRating: override?.level3MinRating ?? SCORING.skillThresholds.level3MinRating,
    },
    cleanEvidenceMinRating:
      override?.cleanEvidenceMinRating ?? SCORING.cleanEvidenceMinRating,
    pointsPerTrainingDay: override?.pointsPerTrainingDay ?? SCORING.pointsPerTrainingDay,
    pointsPerNightMission: override?.pointsPerNightMission ?? SCORING.pointsPerNightMission,
    maxTrainingPoints: override?.maxTrainingPoints ?? SCORING.maxTrainingPoints,
    maxMissionPoints: override?.maxMissionPoints ?? SCORING.maxMissionPoints,
    maxOptionalPoints: override?.maxOptionalPoints ?? SCORING.maxOptionalPoints,
    maxTotalScore: override?.maxTotalScore ?? SCORING.maxTotalScore,
    trust: {
      ...SCORING.trust,
      starting: override?.startingTrust ?? SCORING.trust.starting,
      cooperativeGain: override?.cooperativeGain ?? SCORING.trust.cooperativeGain,
      suspiciousOrViolentLoss: override?.suspiciousLoss ?? SCORING.trust.suspiciousOrViolentLoss,
    },
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeWeightedRating(
  metrics: MiniGameMetrics,
  bonusRating = 0,
  override?: Partial<ScoringRulesOverride> | null
): number {
  const cfg = getActiveScoring(override);
  const { success, timeOrQuality, mistakesAvoided } = cfg.weights;
  const raw =
    clamp(metrics.success, 0, 100) * success +
    clamp(metrics.timeOrQuality, 0, 100) * timeOrQuality +
    clamp(metrics.mistakesAvoided, 0, 100) * mistakesAvoided +
    bonusRating;
  return Math.round(clamp(raw, 0, 100) * 100) / 100;
}

export function computeSkillLevel(
  rating: number,
  override?: Partial<ScoringRulesOverride> | null
): 1 | 2 | 3 {
  const cfg = getActiveScoring(override);
  if (rating >= cfg.skillThresholds.level3MinRating) return 3;
  if (rating >= cfg.skillThresholds.level2MinRating) return 2;
  return 1;
}

export function buildTrainingRecord(
  day: number,
  skillId: SkillId,
  metrics: MiniGameMetrics,
  bonusRating = 0,
  override?: Partial<ScoringRulesOverride> | null
): TrainingRecord {
  const cfg = getActiveScoring(override);
  const rating = computeWeightedRating(metrics, bonusRating, override);
  const points = Math.round((rating / 100) * cfg.pointsPerTrainingDay * 100) / 100;
  return {
    day,
    skillId,
    success: Math.round(clamp(metrics.success, 0, 100)),
    timeOrQuality: Math.round(clamp(metrics.timeOrQuality, 0, 100)),
    mistakesAvoided: Math.round(clamp(metrics.mistakesAvoided, 0, 100)),
    rating,
    points,
    skillLevel: computeSkillLevel(rating, override),
  };
}

export function buildMissionRecord(
  mission: number,
  skillId: SkillId,
  metrics: MiniGameMetrics,
  evidenceTitle: string,
  evidenceSummary: string,
  skillPayoffTriggered: boolean,
  override?: Partial<ScoringRulesOverride> | null
): MissionRecord {
  const cfg = getActiveScoring(override);
  const rating = computeWeightedRating(metrics, 0, override);
  const points = Math.round((rating / 100) * cfg.pointsPerNightMission * 100) / 100;
  const clean =
    mission === 7 && metrics.bonusFlags?.victorRecorded === false
      ? false
      : rating >= cfg.cleanEvidenceMinRating;
  const minutesSpent = Math.round(
    SCORING.missionTime.baseMinutesPerMission +
    ((100 - rating) / 100) * SCORING.missionTime.maxPenaltyMinutesPerMission
  );
  return {
    mission,
    skillId,
    success: Math.round(clamp(metrics.success, 0, 100)),
    timeOrQuality: Math.round(clamp(metrics.timeOrQuality, 0, 100)),
    mistakesAvoided: Math.round(clamp(metrics.mistakesAvoided, 0, 100)),
    rating,
    points,
    clean,
    minutesSpent,
    evidenceTitle,
    evidenceSummary,
    skillPayoffTriggered,
  };
}

export function getTrustBand(trust: number) {
  const clamped = clamp(trust, SCORING.trust.min, SCORING.trust.max);
  for (const band of SCORING.trust.bands) {
    if (clamped >= band.min && clamped <= band.max) {
      return band;
    }
  }
  return SCORING.trust.bands[1];
}

export function applyTrustDelta(
  state: GameState,
  trustType: 'cooperative' | 'suspicious' | 'neutral',
  override?: Partial<ScoringRulesOverride> | null
): { trust: number; cooperativeChoices: number; suspiciousChoices: number } {
  const cfg = getActiveScoring(override);
  if (trustType === 'cooperative') {
    return {
      trust: clamp(state.trust + cfg.trust.cooperativeGain, cfg.trust.min, cfg.trust.max),
      cooperativeChoices: state.cooperativeChoices + 1,
      suspiciousChoices: state.suspiciousChoices,
    };
  }
  if (trustType === 'suspicious') {
    return {
      trust: clamp(
        state.trust - cfg.trust.suspiciousOrViolentLoss,
        cfg.trust.min,
        cfg.trust.max
      ),
      cooperativeChoices: state.cooperativeChoices,
      suspiciousChoices: state.suspiciousChoices + 1,
    };
  }
  return {
    trust: state.trust,
    cooperativeChoices: state.cooperativeChoices,
    suspiciousChoices: state.suspiciousChoices,
  };
}

export function computeScoreSummary(
  state: GameState,
  override?: Partial<ScoringRulesOverride> | null
) {
  const cfg = getActiveScoring(override);
  const trainingPointsRaw = Object.values(state.training).reduce(
    (sum, rec) => sum + (rec ? rec.points : 0),
    0
  );
  const missionRecords = Object.values(state.missions).filter((m): m is MissionRecord => Boolean(m));
  const missionPointsRaw = missionRecords.reduce((sum, rec) => sum + rec.points, 0);

  const optionalBreakdown = SCORING.optionalPointsBreakdown as Record<
    string,
    { label: string; points: number }
  >;
  const optionalItems = Object.entries(optionalBreakdown).map(([key, item]) => ({
    key,
    label: item.label,
    points: item.points,
    earned: Boolean(state.optionalEarned[key]),
  }));

  const optionalPoints = Math.min(
    cfg.maxOptionalPoints,
    optionalItems.reduce((sum, item) => sum + (item.earned ? item.points : 0), 0)
  );

  const trainingPoints = Math.min(
    cfg.maxTrainingPoints,
    Math.round(trainingPointsRaw * 100) / 100
  );
  const missionPoints = Math.min(
    cfg.maxMissionPoints,
    Math.round(missionPointsRaw * 100) / 100
  );
  const finalScore = Math.min(
    cfg.maxTotalScore,
    Math.round(trainingPoints + missionPoints + optionalPoints)
  );

  const cleanEvidenceCount = missionRecords.filter((m) => m.clean).length;
  const totalMissionMinutes = missionRecords.reduce((sum, m) => sum + m.minutesSpent, 0);

  const titleObj =
    SCORING.titles.find((t) => finalScore >= t.minScore) ??
    SCORING.titles[SCORING.titles.length - 1];

  return {
    trainingPoints,
    missionPoints,
    optionalPoints,
    optionalItems,
    finalScore,
    cleanEvidenceCount,
    totalMissionMinutes,
    title: titleObj.title,
    tagline: titleObj.tagline,
    trustBand: getTrustBand(state.trust),
  };
}

export function resolveEndingBOutcome(cleanEvidenceCount: number): EndingBOutcomeId {
  if (cleanEvidenceCount >= SCORING.endingBThresholds.fullTruthMinClean) {
    return 'full_truth';
  }
  if (cleanEvidenceCount >= SCORING.endingBThresholds.partialTruthMinClean) {
    return 'partial_truth';
  }
  return 'buried_story';
}

export function createInitialGameState(): GameState {
  return {
    version: 1,
    phase: 'prologue',
    player: {
      name: '',
      plate: 'NV-04-729',
      backgroundId: 'outsider',
      avatarIndex: 0,
    },
    currentDay: 1,
    act1Step: 'fare',
    currentMission: 1,
    act2Step: 'brief',
    money: 0,
    rentPaid: 0,
    trust: SCORING.trust.starting,
    cooperativeChoices: 0,
    suspiciousChoices: 0,
    training: {
      strength: null,
      driving: null,
      detective: null,
      digital: null,
      agility: null,
      social: null,
      strategy: null,
    },
    missions: {},
    optionalEarned: {},
    allies: {
      elena: false,
      maya: false,
      kabirTrace: false,
      zara: false,
      meeraImran: false,
    },
    flags: {
      day1StrategyBonus: false,
      day1Violent: false,
      day2Reckless: false,
      day3KeptCash: false,
      day4TrackerRemoved: false,
      day5SkippedSafety: false,
      day6RepeatedSecret: false,
      day7LeftImran: false,
      listenedToImran: false,
      pressedAdrianM4: false,
      creatorRecovered: false,
      zaraFullStory: false,
      secretBackup: false,
      victorRecorded: false,
      m3HandwritingSpotted: false,
      briefcaseHandedOver: false,
    },
    unlockedArcadeSkills: [],
    lastChoiceSummary: null,
    selectedEnding: null,
    endingBOutcome: null,
    shiftStartedAt: null,
    shiftEndedAt: null,
  };
}

