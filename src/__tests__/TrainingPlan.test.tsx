import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import TrainingPlanView from '@/components/TrainingPlan';
import { generateTrainingPlan } from '@/lib/claude';
import { TEAM } from './helpers/team';
import type { AIProviderConfig, TrainingPlan } from '@/types';

jest.mock('@/lib/claude', () => ({ generateTrainingPlan: jest.fn() }));
jest.mock('@/lib/context', () => ({ loadContextBatches: jest.fn(() => Promise.resolve([])) }));

const CONFIG: AIProviderConfig = { provider: 'anthropic', model: 'm', apiKey: 'sk-ant-test' };

const PLAN: TrainingPlan = {
  weeklyGoal: 'Pass and move as a team',
  generatedAt: new Date(2026, 10, 4),
  sessions: [1, 2, 3, 4].map((week) => ({
    id: `session-${week}`,
    title: `Passing, part ${week}`,
    duration: 60,
    focus: 'Passing in pairs',
    notes: 'Watch for children standing still.',
    drills: [
      { name: 'Game', duration: 10, description: 'Play.', coachingPoints: ['Have fun'] },
      { name: 'Weave', duration: 5, description: 'Go.', coachingPoints: [], setup: 'slalom' },
      { name: 'Odd', duration: 5, description: 'Go.', coachingPoints: [], setup: 'rondo' },
    ],
  })),
};

async function showPlan(): Promise<void> {
  (generateTrainingPlan as jest.Mock).mockResolvedValue(PLAN);
  render(<TrainingPlanView providerConfig={CONFIG} teamProfile={TEAM} />);
  fireEvent.click(screen.getByRole('button', { name: 'Make my plan' }));
  await screen.findByText('Pass and move as a team');
}

describe('TrainingPlanView', () => {
  beforeEach(() => localStorage.clear());

  it('asks for a team before it makes a plan', () => {
    render(<TrainingPlanView providerConfig={CONFIG} teamProfile={null} />);
    expect(screen.getByText(/Tell us about your team first/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Make my plan' })).toBeNull();
  });

  it('shows four sessions, one for each week', async () => {
    await showPlan();
    expect(generateTrainingPlan).toHaveBeenCalledWith(CONFIG, TEAM, []);
    for (const week of [1, 2, 3, 4]) expect(screen.getByText(`Week ${week}`)).toBeInTheDocument();
    expect(screen.getByText('Goal for the 4 weeks')).toBeInTheDocument();
  });

  it('no longer asks about favourite positions or explorer weeks', async () => {
    await showPlan();
    expect(screen.queryByText(/Explorer week/)).toBeNull();
    expect(screen.queryByText(/most fun/)).toBeNull();
  });
});

describe('TrainingPlanView drill pictures', () => {
  beforeEach(() => localStorage.clear());

  it('shows a picture only for drills with a setup the app can draw', async () => {
    await showPlan();
    expect(screen.getAllByRole('img', { name: /in and out of a line of cones/ })).toHaveLength(4);
    expect(screen.getAllByRole('figure')).toHaveLength(4);
  });
});
