import {
  getApiKey,
  setApiKey,
  clearApiKey,
  getTeamProfile,
  setTeamProfile,
  getProviderConfig,
  setProviderConfig,
  clearProviderConfig,
  removeLegacyData,
  getSavedPlans,
  savePlan,
  removeSavedPlan,
  MAX_SAVED_PLANS,
  STORAGE_KEYS,
  PLAYER_DATA_KEYS,
  hasCoachData,
  clearCoachData,
  spendFreeQuestion,
  spendFreePlan,
  getFreeQuestionsLeft,
  getFreePlansLeft,
} from '@/lib/storage';
import { FREE_PLAN_LIMIT, FREE_QUESTION_LIMIT } from '@/lib/free-key';
import { TEAM } from './helpers/team';
import type { TeamProfile, AIProviderConfig, TrainingPlan } from '@/types';

const SAMPLE_PROFILE: TeamProfile = {
  ...TEAM,
  teamName: 'Lions',
  age: 14,
  skillLevel: 'intermediate',
  coachExperience: 'some',
  goals: ['Improve passing range'],
};

const SAMPLE_CONFIG: AIProviderConfig = {
  provider: 'anthropic',
  model: 'claude-opus-4-8',
  apiKey: 'sk-ant-test-key',
};

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('apiKey (legacy)', () => {
    it('returns null when no key is stored', () => {
      expect(getApiKey()).toBeNull();
    });

    it('stores and retrieves the api key', () => {
      setApiKey('sk-ant-test-key');
      expect(getApiKey()).toBe('sk-ant-test-key');
    });

    it('clears the api key', () => {
      setApiKey('sk-ant-test-key');
      clearApiKey();
      expect(getApiKey()).toBeNull();
    });
  });

  describe('providerConfig', () => {
    it('returns null when nothing is stored', () => {
      expect(getProviderConfig()).toBeNull();
    });

    it('stores and retrieves provider config', () => {
      setProviderConfig(SAMPLE_CONFIG);
      expect(getProviderConfig()).toEqual(SAMPLE_CONFIG);
    });

    it('falls back to legacy api key as anthropic config', () => {
      setApiKey('sk-ant-test-key');
      const config = getProviderConfig();
      expect(config).not.toBeNull();
      expect(config!.provider).toBe('anthropic');
      expect(config!.apiKey).toBe('sk-ant-test-key');
    });

    it('clears provider config', () => {
      setProviderConfig(SAMPLE_CONFIG);
      clearProviderConfig();
      expect(getProviderConfig()).toBeNull();
    });

    it('returns null when stored value is invalid JSON', () => {
      localStorage.setItem('luchoai_provider_config', 'not-json');
      expect(getProviderConfig()).toBeNull();
    });

    it('stores openai provider config', () => {
      const openaiConfig: AIProviderConfig = {
        provider: 'openai',
        model: 'gpt-4o',
        apiKey: 'sk-test-openai-key',
      };
      setProviderConfig(openaiConfig);
      expect(getProviderConfig()).toEqual(openaiConfig);
    });
  });

  describe('teamProfile', () => {
    it('returns null when no profile is stored', () => {
      expect(getTeamProfile()).toBeNull();
    });

    it('stores and retrieves the team profile', () => {
      setTeamProfile(SAMPLE_PROFILE);
      expect(getTeamProfile()).toEqual(SAMPLE_PROFILE);
    });

    it('returns null when stored value is invalid JSON', () => {
      localStorage.setItem('luchoai_team_profile', 'not-json');
      expect(getTeamProfile()).toBeNull();
    });

    it('returns null when the stored value is not an object', () => {
      for (const raw of ['null', '[]', '"abc"', '7']) {
        localStorage.setItem('luchoai_team_profile', raw);
        expect(getTeamProfile()).toBeNull();
      }
    });

    it('repairs a stored profile with a bad shape instead of passing it on', () => {
      localStorage.setItem(
        'luchoai_team_profile',
        JSON.stringify({
          teamName: 7,
          age: 40,
          squadSize: 'lots',
          skillLevel: 'elite',
          coachExperience: 'guru',
          sessionMinutes: 5000,
          equipment: ['cones', 'jetpack', 7],
          goals: [null, ' x '],
        }),
      );
      expect(getTeamProfile()).toEqual({
        teamName: '',
        age: 18,
        squadSize: 12,
        skillLevel: 'beginner',
        coachExperience: 'first-time',
        sessionMinutes: 120,
        equipment: ['cones'],
        goals: ['x'],
      });
    });

    it('trims, drops blanks and caps what it saves', () => {
      setTeamProfile({
        ...SAMPLE_PROFILE,
        teamName: '  Lions  ',
        goals: ['  a  ', '   ', 'b', 'c', 'd', 'e', 'f', 'g'],
      });
      const saved = getTeamProfile();
      expect(saved?.teamName).toBe('Lions');
      expect(saved?.goals).toEqual(['a', 'b', 'c', 'd', 'e']);
    });

    it('keeps a team size and age inside the range the app plans for', () => {
      setTeamProfile({ ...SAMPLE_PROFILE, age: 2, squadSize: 99 });
      expect(getTeamProfile()).toMatchObject({ age: 5, squadSize: 30 });
    });
  });

  describe('data from the single-player version', () => {
    const LEGACY = ['luchoai_player_profile', 'luchoai_wellbeing_checkins', 'luchoai_game_scores'];

    it('is never read as a team profile', () => {
      localStorage.setItem('luchoai_player_profile', JSON.stringify({ name: 'Sam', age: 10 }));
      expect(getTeamProfile()).toBeNull();
    });

    it('is removed, including a child’s wellbeing check-ins', () => {
      for (const key of LEGACY) localStorage.setItem(key, '[]');
      setTeamProfile(SAMPLE_PROFILE);
      removeLegacyData();
      for (const key of LEGACY) expect(localStorage.getItem(key)).toBeNull();
      expect(getTeamProfile()).toEqual(SAMPLE_PROFILE);
    });
  });

  describe('saved training plans', () => {
    function plan(goal = 'Better first touch'): TrainingPlan {
      return {
        weeklyGoal: goal,
        generatedAt: new Date('2026-10-13T10:00:00Z'),
        sessions: [
          {
            id: 's1',
            title: 'Session 1',
            duration: 30,
            focus: 'Touch',
            notes: '',
            drills: [
              { name: 'Wall passes', duration: 10, description: 'Pass', coachingPoints: ['Head up'] },
            ],
          },
        ],
      };
    }

    it('returns an empty list when nothing is stored', () => {
      expect(getSavedPlans()).toEqual([]);
    });

    it('saves a plan and brings the date back as a Date', () => {
      const result = savePlan(plan());
      expect(result.ok).toBe(true);
      const [stored] = getSavedPlans();
      expect(stored.plan).toEqual(plan());
      expect(stored.plan.generatedAt).toBeInstanceOf(Date);
    });

    it('lists the newest plan first', () => {
      savePlan(plan('first'));
      savePlan(plan('second'));
      expect(getSavedPlans().map((s) => s.plan.weeklyGoal)).toEqual(['second', 'first']);
    });

    it('refuses a sixth plan and keeps the five already saved', () => {
      for (let i = 0; i < MAX_SAVED_PLANS; i += 1) savePlan(plan(`plan ${i}`));
      const result = savePlan(plan('one too many'));
      expect(result.ok).toBe(false);
      expect(result.ok === false && result.reason).toBe('full');
      expect(getSavedPlans()).toHaveLength(MAX_SAVED_PLANS);
      expect(getSavedPlans().some((s) => s.plan.weeklyGoal === 'one too many')).toBe(false);
    });

    it('removes one plan and then has room for another', () => {
      for (let i = 0; i < MAX_SAVED_PLANS; i += 1) savePlan(plan(`plan ${i}`));
      const [first] = getSavedPlans();
      const remaining = removeSavedPlan(first.id);
      expect(remaining).toHaveLength(MAX_SAVED_PLANS - 1);
      expect(remaining.some((s) => s.id === first.id)).toBe(false);
      expect(savePlan(plan('fits now')).ok).toBe(true);
    });

    it('reports a storage failure instead of throwing', () => {
      const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      const result = savePlan(plan());
      spy.mockRestore();
      expect(result.ok).toBe(false);
      expect(result.ok === false && result.reason).toBe('storage');
    });

    it('ignores invalid JSON and malformed entries', () => {
      localStorage.setItem('luchoai_saved_plans', 'not-json');
      expect(getSavedPlans()).toEqual([]);
      savePlan(plan());
      const good = JSON.parse(localStorage.getItem('luchoai_saved_plans') as string);
      localStorage.setItem(
        'luchoai_saved_plans',
        JSON.stringify([null, { id: 'x' }, { ...good[0], plan: { weeklyGoal: 1 } }, good[0]]),
      );
      expect(getSavedPlans()).toHaveLength(1);
    });
  });

  describe('deleting coach data', () => {
    it('treats every key as coach data except the free-trial counts', () => {
      const freeCounts: string[] = [STORAGE_KEYS.FREE_QUESTIONS_USED, STORAGE_KEYS.FREE_PLANS_USED];
      expect([...PLAYER_DATA_KEYS].sort()).toEqual(
        Object.values(STORAGE_KEYS)
          .filter((key) => !freeCounts.includes(key))
          .sort(),
      );
    });

    it('knows when nothing is saved, even with free tries used', () => {
      expect(hasCoachData()).toBe(false);
      spendFreeQuestion();
      spendFreePlan();
      expect(hasCoachData()).toBe(false);
      setTeamProfile(SAMPLE_PROFILE);
      expect(hasCoachData()).toBe(true);
    });

    it('deletes everything, old data included, and keeps the free-trial counts', () => {
      setProviderConfig(SAMPLE_CONFIG);
      setTeamProfile(SAMPLE_PROFILE);
      localStorage.setItem('luchoai_wellbeing_checkins', '[]');
      localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, '[]');
      spendFreeQuestion();
      spendFreePlan();

      clearCoachData();

      for (const key of PLAYER_DATA_KEYS) expect(localStorage.getItem(key)).toBeNull();
      expect(localStorage.getItem('luchoai_wellbeing_checkins')).toBeNull();
      expect(hasCoachData()).toBe(false);
      expect(getProviderConfig()).toBeNull();
      expect(getTeamProfile()).toBeNull();
      expect(getFreeQuestionsLeft()).toBe(FREE_QUESTION_LIMIT - 1);
      expect(getFreePlansLeft()).toBe(FREE_PLAN_LIMIT - 1);
    });
  });
});
