export type SkillId =
  | 'strength'
  | 'driving'
  | 'detective'
  | 'digital'
  | 'agility'
  | 'social'
  | 'strategy';

export type ScreenPhase =
  | 'title'
  | 'prologue'
  | 'creation'
  | 'case_brief'
  | 'act1_day'
  | 'the_call'
  | 'act2_mission'
  | 'act3_reveal'
  | 'results'
  | 'arcade';

export type Act1Step = 'fare' | 'training' | 'watcher_message' | 'choice' | 'day_summary';
export type Act2Step = 'brief' | 'minigame' | 'debrief' | 'confrontation';

export interface MiniGameMetrics {
  success: number; // 0-100
  timeOrQuality: number; // 0-100
  mistakesAvoided: number; // 0-100
  bonusFlags?: {
    creatorRecovered?: boolean;
    fullStory?: boolean;
    secretBackup?: boolean;
    victorRecorded?: boolean;
    strategyRatingBonus?: number;
  };
  note?: string;
}

export interface TrainingRecord {
  day: number;
  skillId: SkillId;
  success: number;
  timeOrQuality: number;
  mistakesAvoided: number;
  rating: number;
  points: number;
  skillLevel: 1 | 2 | 3;
}

export interface MissionRecord {
  mission: number;
  skillId: SkillId;
  success: number;
  timeOrQuality: number;
  mistakesAvoided: number;
  rating: number;
  points: number;
  clean: boolean;
  minutesSpent: number;
  evidenceTitle: string;
  evidenceSummary: string;
  skillPayoffTriggered: boolean;
}

export type EndingId = 'A' | 'B' | 'C';
export type EndingBOutcomeId = 'full_truth' | 'partial_truth' | 'buried_story';

export interface PlayerProfile {
  name: string;
  plate: string;
  backgroundId: string;
  avatarIndex: number;
}

export interface GameState {
  version: number;
  phase: ScreenPhase;
  player: PlayerProfile;
  currentDay: number; // 1..7
  act1Step: Act1Step;
  currentMission: number; // 1..7
  act2Step: Act2Step;
  money: number;
  rentPaid: number;
  trust: number;
  cooperativeChoices: number;
  suspiciousChoices: number;
  training: Record<SkillId, TrainingRecord | null>;
  missions: Record<number, MissionRecord | null>;
  optionalEarned: Record<string, boolean>;
  allies: {
    elena: boolean;
    maya: boolean;
    kabirTrace: boolean;
    zara: boolean;
    meeraImran: boolean;
  };
  flags: {
    day1StrategyBonus: boolean;
    day1Violent: boolean;
    day2Reckless: boolean;
    day3KeptCash: boolean;
    day4TrackerRemoved: boolean;
    day5SkippedSafety: boolean;
    day6RepeatedSecret: boolean;
    day7LeftImran: boolean;
    listenedToImran: boolean;
    pressedAdrianM4: boolean;
    creatorRecovered: boolean;
    zaraFullStory: boolean;
    secretBackup: boolean;
    victorRecorded: boolean;
    m3HandwritingSpotted: boolean;
    briefcaseHandedOver: boolean;
  };
  unlockedArcadeSkills: SkillId[];
  lastChoiceSummary: string | null;
  selectedEnding: EndingId | null;
  endingBOutcome: EndingBOutcomeId | null;
  shiftStartedAt: number | null;
  shiftEndedAt: number | null;
}

export interface ScoringRulesOverride {
  successWeight: number;
  timeOrQualityWeight: number;
  mistakesAvoidedWeight: number;
  level2MinRating: number;
  level3MinRating: number;
  cleanEvidenceMinRating: number;
  pointsPerTrainingDay: number;
  pointsPerNightMission: number;
  maxTrainingPoints: number;
  maxMissionPoints: number;
  maxOptionalPoints: number;
  maxTotalScore: number;
  startingTrust: number;
  cooperativeGain: number;
  suspiciousLoss: number;
}

