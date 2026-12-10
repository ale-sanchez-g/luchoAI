import { skillsFromText } from '@/lib/game-library/skills';
import { getAgeGroup } from '@/lib/age-groups';
import { GOAL_CHIPS, SKILL_LEVELS, SKILL_LEVEL_LABELS } from '@/lib/team-profile';

describe('team profile choices', () => {
  // "Passing" must bring up passing games: a chip no skill area matches would promise something
  // the weekly game ideas can't deliver.
  it.each(GOAL_CHIPS)('the goal chip “%s” is matched by a skill area', (chip) => {
    expect(skillsFromText(chip).length).toBeGreaterThan(0);
  });

  it('describes every level in plain words a first-time coach understands', () => {
    for (const level of SKILL_LEVELS) {
      expect(SKILL_LEVEL_LABELS[level].title.length).toBeGreaterThan(0);
      expect(SKILL_LEVEL_LABELS[level].text).not.toMatch(/\b(advanced|intermediate)\b/i);
    }
  });
});

describe('age groups', () => {
  it.each([
    [5, 'tiny'],
    [7, 'tiny'],
    [8, 'young'],
    [10, 'young'],
    [11, 'middle'],
    [13, 'middle'],
    [14, 'teen'],
    [18, 'teen'],
  ])('puts a team aged %i in the %s group', (age, group) => {
    expect(getAgeGroup(age)).toBe(group);
  });

  it('treats an age it cannot read as 11-13', () => {
    expect(getAgeGroup('x')).toBe('middle');
    expect(getAgeGroup(undefined)).toBe('middle');
  });
});
