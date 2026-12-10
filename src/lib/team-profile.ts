import type { CoachExperience, EquipmentId, SkillLevel } from '@/types';

export const TEAM_MIN_AGE = 5;
export const TEAM_MAX_AGE = 18;
export const TEAM_MIN_SQUAD = 2;
export const TEAM_MAX_SQUAD = 30;
export const TEAM_MAX_NAME_LENGTH = 50;
export const TEAM_MAX_ENTRY_LENGTH = 500;
export const TEAM_MAX_GOALS = 5;

export const SESSION_LENGTHS: number[] = [30, 45, 60, 75, 90];
export const DEFAULT_SESSION_MINUTES = 60;

export const SKILL_LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];

export const SKILL_LEVEL_LABELS: Record<SkillLevel, { title: string; text: string }> = {
  beginner: { title: 'Just starting', text: 'Most of the team is new to football' },
  intermediate: { title: 'Some experience', text: 'They have played for a season or two' },
  advanced: { title: 'Experienced', text: 'They play regularly and know the basics well' },
};

export const COACH_EXPERIENCES: CoachExperience[] = ['first-time', 'some', 'experienced'];

export const COACH_EXPERIENCE_LABELS: Record<CoachExperience, { title: string; text: string }> = {
  'first-time': { title: 'First time', text: 'Explain things simply, step by step' },
  some: { title: 'A little experience', text: 'I have coached or played a bit' },
  experienced: { title: 'Experienced', text: 'Skip the basics, give me ideas' },
};

export const EQUIPMENT_IDS: EquipmentId[] = [
  'cones',
  'bibs',
  'ball-each',
  'small-goals',
  'big-goals',
];

export const EQUIPMENT_LABELS: Record<EquipmentId, string> = {
  cones: 'Cones or markers',
  bibs: 'Bibs or two colours of shirt',
  'ball-each': 'A ball for every player',
  'small-goals': 'Small goals',
  'big-goals': 'Full-size goals',
};

// Each chip is worded so game-library/skills.ts matches it; team-profile.test.ts holds them to it.
export const GOAL_CHIPS: string[] = [
  'Passing',
  'First touch',
  'Dribbling',
  'Scoring goals',
  'Defending',
  'Teamwork and talking',
  'Goalkeeping',
  'Fitness and agility',
];

export function isCoachExperience(value: unknown): value is CoachExperience {
  return COACH_EXPERIENCES.some((x) => x === value);
}

export function isEquipmentId(value: unknown): value is EquipmentId {
  return EQUIPMENT_IDS.some((x) => x === value);
}

/** The squad in a few words for the coach chat and plan prompts. */
export function describeSquad(squadSize: number, age: number): string {
  return `${squadSize} players, around ${age} years old`;
}
