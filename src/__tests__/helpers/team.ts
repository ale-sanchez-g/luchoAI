import type { TeamProfile } from '@/types';

/** A typical volunteer-coached team, for tests that need a saved profile. */
export const TEAM: TeamProfile = {
  teamName: 'Tigers',
  age: 9,
  squadSize: 12,
  skillLevel: 'beginner',
  coachExperience: 'first-time',
  sessionMinutes: 60,
  equipment: ['cones', 'bibs'],
  goals: ['Passing'],
};
