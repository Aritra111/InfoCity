'use client';

import { GameState, SkillId } from '../types';
import { createInitialGameState } from './scoring';

const SAVE_KEY = 'optix_the_night_shift_save_v1';
const ARCADE_KEY = 'optix_the_night_shift_arcade_v1';
const MUTE_KEY = 'optix_the_night_shift_muted_v1';

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private-mode / quota errors cleanly
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || parsed.version !== 1) return null;
    const base = createInitialGameState();
    return {
      ...base,
      ...parsed,
      player: { ...base.player, ...(parsed.player ?? {}) },
      allies: { ...base.allies, ...(parsed.allies ?? {}) },
      flags: { ...base.flags, ...(parsed.flags ?? {}) },
      training: { ...base.training, ...(parsed.training ?? {}) },
      missions: { ...base.missions, ...(parsed.missions ?? {}) },
      optionalEarned: { ...base.optionalEarned, ...(parsed.optionalEarned ?? {}) },
    };
  } catch {
    return null;
  }
}

export function clearGameState(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadArcadeBestScores(): Partial<Record<SkillId, number>> {
  try {
    const raw = localStorage.getItem(ARCADE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<SkillId, number>>;
  } catch {
    return {};
  }
}

export function saveArcadeBestScore(skillId: SkillId, rating: number): void {
  try {
    const current = loadArcadeBestScores();
    const prev = current[skillId] ?? 0;
    if (rating > prev) {
      current[skillId] = Math.round(rating);
      localStorage.setItem(ARCADE_KEY, JSON.stringify(current));
    }
  } catch {
    // Ignore
  }
}

export function loadMutedPref(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPref(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

