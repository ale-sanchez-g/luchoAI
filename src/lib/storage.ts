import {
  DEFAULT_SESSION_MINUTES,
  SKILL_LEVELS,
  TEAM_MAX_AGE,
  TEAM_MAX_ENTRY_LENGTH,
  TEAM_MAX_GOALS,
  TEAM_MAX_NAME_LENGTH,
  TEAM_MAX_SQUAD,
  TEAM_MIN_AGE,
  TEAM_MIN_SQUAD,
  isCoachExperience,
  isEquipmentId,
} from './team-profile';
import { FREE_PLAN_LIMIT, FREE_QUESTION_LIMIT } from './free-key';
import type { AIProviderConfig, SavedPlan, TeamProfile, TrainingPlan } from '@/types';

export const STORAGE_KEYS = {
  API_KEY: 'luchoai_api_key',
  TEAM_PROFILE: 'luchoai_team_profile',
  PROVIDER_CONFIG: 'luchoai_provider_config',
  SAVED_PLANS: 'luchoai_saved_plans',
  FREE_QUESTIONS_USED: 'luchoai_free_questions_used',
  FREE_PLANS_USED: 'luchoai_free_plans_used',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

// The free-trial counts say nothing about the player, and keeping them stops "delete my data"
// from handing out a fresh free trial on the shared key.
const KEPT_ON_DELETE: readonly StorageKey[] = [
  STORAGE_KEYS.FREE_QUESTIONS_USED,
  STORAGE_KEYS.FREE_PLANS_USED,
];

// Keys from the version of LuchoAI that coached one child. They held a child's profile and
// wellbeing check-ins, so they are removed on load and by "delete my data", never read.
export const LEGACY_KEYS: readonly string[] = [
  'luchoai_player_profile',
  'luchoai_wellbeing_checkins',
  'luchoai_game_scores',
];

/** Every key that holds the coach's own data. A new key is player data unless listed above. */
export const PLAYER_DATA_KEYS: readonly StorageKey[] = Object.values(STORAGE_KEYS).filter(
  (key) => !KEPT_ON_DELETE.includes(key),
);

export function getApiKey(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STORAGE_KEYS.API_KEY);
}

export function setApiKey(key: string): void {
  localStorage.setItem(STORAGE_KEYS.API_KEY, key);
}

export function clearApiKey(): void {
  localStorage.removeItem(STORAGE_KEYS.API_KEY);
}

export function getProviderConfig(): AIProviderConfig | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEYS.PROVIDER_CONFIG);
  if (raw) {
    try {
      return JSON.parse(raw) as AIProviderConfig;
    } catch {
      return null;
    }
  }
  // Backwards compat: migrate old anthropic-only key
  const legacyKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
  if (legacyKey) {
    return { provider: 'anthropic', model: 'claude-opus-4-8', apiKey: legacyKey };
  }
  return null;
}

export function setProviderConfig(config: AIProviderConfig): void {
  localStorage.setItem(STORAGE_KEYS.PROVIDER_CONFIG, JSON.stringify(config));
  if (config.provider === 'anthropic') {
    localStorage.setItem(STORAGE_KEYS.API_KEY, config.apiKey);
  }
}

export function clearProviderConfig(): void {
  localStorage.removeItem(STORAGE_KEYS.PROVIDER_CONFIG);
  localStorage.removeItem(STORAGE_KEYS.API_KEY);
}

function cleanEntries(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim().slice(0, TEAM_MAX_ENTRY_LENGTH))
    .filter(Boolean)
    .slice(0, TEAM_MAX_GOALS);
}

function clampWhole(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, n));
}

// The stored profile can come from an older version or be edited by hand, so rebuild it from
// known-good fields instead of trusting its shape: a bad value must not blank the profile page.
function normalizeProfile(value: unknown): TeamProfile | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const p = value as Record<string, unknown>;
  return {
    teamName:
      typeof p.teamName === 'string' ? p.teamName.trim().slice(0, TEAM_MAX_NAME_LENGTH) : '',
    age: clampWhole(p.age, TEAM_MIN_AGE, TEAM_MAX_AGE, 10),
    squadSize: clampWhole(p.squadSize, TEAM_MIN_SQUAD, TEAM_MAX_SQUAD, 12),
    skillLevel: SKILL_LEVELS.find((lvl) => lvl === p.skillLevel) ?? 'beginner',
    // A coach who did not say is treated as new to it: a plan too simple costs less than one
    // that assumes knowledge they do not have.
    coachExperience: isCoachExperience(p.coachExperience) ? p.coachExperience : 'first-time',
    sessionMinutes: clampWhole(p.sessionMinutes, 20, 120, DEFAULT_SESSION_MINUTES),
    equipment: Array.isArray(p.equipment) ? p.equipment.filter(isEquipmentId) : [],
    goals: cleanEntries(p.goals),
  };
}

export function getTeamProfile(): TeamProfile | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEYS.TEAM_PROFILE);
  if (!raw) return null;
  try {
    return normalizeProfile(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function setTeamProfile(profile: TeamProfile): void {
  localStorage.setItem(STORAGE_KEYS.TEAM_PROFILE, JSON.stringify(normalizeProfile(profile)));
}

/** Removes what the single-player version saved. Safe to call on every load. */
export function removeLegacyData(): void {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_KEYS) localStorage.removeItem(key);
}

export const MAX_SAVED_PLANS = 5;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isDrill(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const d = value as Record<string, unknown>;
  return (
    typeof d.name === 'string' &&
    typeof d.duration === 'number' &&
    typeof d.description === 'string' &&
    isStringArray(d.coachingPoints)
  );
}

function isSession(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const s = value as Record<string, unknown>;
  return (
    typeof s.title === 'string' &&
    typeof s.duration === 'number' &&
    typeof s.focus === 'string' &&
    typeof s.notes === 'string' &&
    Array.isArray(s.drills) &&
    s.drills.every(isDrill)
  );
}

// Plans round-trip through JSON, so generatedAt comes back as a string and is revived here.
function reviveSavedPlan(value: unknown): SavedPlan | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || typeof v.savedAt !== 'string') return null;
  if (typeof v.plan !== 'object' || v.plan === null) return null;
  const p = v.plan as Record<string, unknown>;
  if (typeof p.weeklyGoal !== 'string' || !Array.isArray(p.sessions)) return null;
  if (!p.sessions.every(isSession)) return null;
  const generatedAt = new Date(p.generatedAt as string);
  if (Number.isNaN(generatedAt.getTime())) return null;
  return {
    id: v.id,
    savedAt: v.savedAt,
    plan: { ...(p as unknown as TrainingPlan), generatedAt },
  };
}

/** Saved plans, newest first. */
export function getSavedPlans(): SavedPlan[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEYS.SAVED_PLANS);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(reviveSavedPlan)
      .filter((saved): saved is SavedPlan => saved !== null)
      .slice(0, MAX_SAVED_PLANS);
  } catch {
    return [];
  }
}

export type SavePlanResult =
  | { ok: true; saved: SavedPlan; plans: SavedPlan[] }
  | { ok: false; reason: 'full' | 'storage'; plans: SavedPlan[] };

/** Never replaces a saved plan: at the limit the player has to remove one first. */
export function savePlan(plan: TrainingPlan): SavePlanResult {
  const plans = getSavedPlans();
  if (plans.length >= MAX_SAVED_PLANS) return { ok: false, reason: 'full', plans };
  const saved: SavedPlan = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: new Date().toISOString(),
    plan,
  };
  const updated = [saved, ...plans];
  try {
    localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, JSON.stringify(updated));
  } catch {
    return { ok: false, reason: 'storage', plans };
  }
  return { ok: true, saved, plans: updated };
}

export function removeSavedPlan(id: string): SavedPlan[] {
  const updated = getSavedPlans().filter((saved) => saved.id !== id);
  localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, JSON.stringify(updated));
  return updated;
}

/** Counted in the browser only, so it limits honest use rather than stopping a determined one. */
export function getFreeQuestionsLeft(): number {
  if (typeof window === 'undefined') return 0;
  const used = Number(localStorage.getItem(STORAGE_KEYS.FREE_QUESTIONS_USED));
  return Math.max(0, FREE_QUESTION_LIMIT - (Number.isFinite(used) ? used : 0));
}

export function spendFreeQuestion(): void {
  const used = FREE_QUESTION_LIMIT - getFreeQuestionsLeft();
  localStorage.setItem(STORAGE_KEYS.FREE_QUESTIONS_USED, String(used + 1));
}

export function getFreePlansLeft(): number {
  if (typeof window === 'undefined') return 0;
  const used = Number(localStorage.getItem(STORAGE_KEYS.FREE_PLANS_USED));
  return Math.max(0, FREE_PLAN_LIMIT - (Number.isFinite(used) ? used : 0));
}

export function spendFreePlan(): void {
  const used = FREE_PLAN_LIMIT - getFreePlansLeft();
  localStorage.setItem(STORAGE_KEYS.FREE_PLANS_USED, String(used + 1));
}

export function hasCoachData(): boolean {
  if (typeof window === 'undefined') return false;
  return PLAYER_DATA_KEYS.some((key) => localStorage.getItem(key) !== null);
}

/** Deletes everything LuchoAI saved in this browser, keeping the free-trial counts. */
export function clearCoachData(): void {
  for (const key of PLAYER_DATA_KEYS) localStorage.removeItem(key);
  removeLegacyData();
}
