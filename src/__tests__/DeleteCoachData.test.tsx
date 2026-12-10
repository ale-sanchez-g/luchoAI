import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import DeleteCoachData from '@/components/DeleteCoachData';
import { TEAM } from './helpers/team';
import {
  PLAYER_DATA_KEYS,
  STORAGE_KEYS,
  savePlan,
  setTeamProfile,
  setProviderConfig,
  spendFreeQuestion,
} from '@/lib/storage';

function seedCoach(): void {
  setProviderConfig({ provider: 'openai', model: 'gpt-4o', apiKey: 'sk-test-key' });
  setTeamProfile(TEAM);
  savePlan({ weeklyGoal: 'Sharper first touch', sessions: [], generatedAt: new Date() });
  localStorage.setItem('luchoai_wellbeing_checkins', '[]');
  spendFreeQuestion();
}

function savedLines(): string[] {
  return screen.getAllByRole('listitem').map((item) => item.textContent ?? '');
}

describe('DeleteCoachData', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('lists what is saved on this device once the page has loaded', () => {
    seedCoach();
    render(<DeleteCoachData freeTrial />);
    expect(savedLines()).toEqual([
      'A team profile',
      'An AI key for OpenAI (GPT)',
      '1 saved training plan',
    ]);
  });

  it('asks first, then deletes everything, old data too, but keeps the free tries count', () => {
    seedCoach();
    render(<DeleteCoachData freeTrial />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete my LuchoAI data' }));
    expect(screen.getByText(/Delete everything\? This can’t be undone/)).toBeInTheDocument();
    // Focus lands on the safe choice, not the one that deletes.
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(localStorage.getItem(STORAGE_KEYS.TEAM_PROFILE)).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));

    const done = screen.getByRole('status');
    expect(done).toHaveTextContent('Everything LuchoAI saved on this device');
    expect(done).toHaveFocus();
    for (const key of PLAYER_DATA_KEYS) expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem('luchoai_wellbeing_checkins')).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.FREE_QUESTIONS_USED)).toBe('1');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps everything on Cancel and gives focus back to the delete button', () => {
    seedCoach();
    render(<DeleteCoachData freeTrial />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete my LuchoAI data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('button', { name: 'Delete my LuchoAI data' })).toHaveFocus();
    expect(savedLines()).toHaveLength(3);
    expect(localStorage.getItem(STORAGE_KEYS.TEAM_PROFILE)).not.toBeNull();
  });

  it('says nothing is saved, with no button, when only the free tries count is here', () => {
    spendFreeQuestion();
    render(<DeleteCoachData freeTrial />);
    expect(screen.getByText('Nothing is saved on this device right now.')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the free trial as having no key', () => {
    setProviderConfig({ provider: 'gemini', model: 'gemini-3.6-flash', apiKey: '', free: true });
    render(<DeleteCoachData freeTrial />);
    expect(savedLines()).toEqual(['Free questions with Google Gemini (no key saved)']);
  });

  it('still offers to delete saved data it cannot read', () => {
    localStorage.setItem(STORAGE_KEYS.TEAM_PROFILE, 'not json');
    render(<DeleteCoachData freeTrial={false} />);
    expect(savedLines()).toEqual(['Some LuchoAI settings']);
    fireEvent.click(screen.getByRole('button', { name: 'Delete my LuchoAI data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));
    expect(localStorage.getItem(STORAGE_KEYS.TEAM_PROFILE)).toBeNull();
  });

  it('only mentions the free tries count in builds that have the free trial', () => {
    const { unmount } = render(<DeleteCoachData freeTrial={false} />);
    expect(screen.queryByText(/free tries/)).not.toBeInTheDocument();
    unmount();
    render(<DeleteCoachData freeTrial />);
    expect(screen.getByText(/count of free tries used stays/)).toBeInTheDocument();
  });

  it('explains what to do when the browser blocks deleting', () => {
    seedCoach();
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<DeleteCoachData freeTrial />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete my LuchoAI data' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/browser settings/);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete my LuchoAI data' })).toHaveFocus();
  });
});
