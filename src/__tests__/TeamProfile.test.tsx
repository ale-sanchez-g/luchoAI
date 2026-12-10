import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import TeamProfileForm from '@/components/TeamProfile';
import { getTeamProfile } from '@/lib/storage';
import { TEAM } from './helpers/team';

function fill(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(new RegExp(label)), { target: { value } });
}

function save(): void {
  fireEvent.click(screen.getByRole('button', { name: /^(Save my team|Save changes)$/ }));
}

describe('TeamProfileForm', () => {
  beforeEach(() => localStorage.clear());

  it('is one page for the team and says no children are named', () => {
    render(<TeamProfileForm initialProfile={null} onSave={jest.fn()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Tell us about your team' })).toBeVisible();
    expect(screen.getByText(/never the names of any children/)).toBeVisible();
    expect(screen.queryByLabelText(/player'?s? name|child'?s? name/i)).toBeNull();
    expect(screen.queryByText(/position/i)).toBeNull();
  });

  it('asks for a sensible age and squad size before saving', () => {
    const onSave = jest.fn();
    render(<TeamProfileForm initialProfile={null} onSave={onSave} />);
    save();
    expect(screen.getByRole('alert')).toHaveTextContent('usual age of your players, from 5 to 18');
    fill('Usual age', '9');
    save();
    expect(screen.getByRole('alert')).toHaveTextContent('how many players you usually have');
    fill('Players', '99');
    save();
    expect(screen.getByRole('alert')).toBeVisible();
    expect(onSave).not.toHaveBeenCalled();
    expect(getTeamProfile()).toBeNull();
  });

  it('saves a team and shows what to do next', () => {
    const onSave = jest.fn();
    render(<TeamProfileForm initialProfile={null} onSave={onSave} />);
    fill('Team name', '  Tigers  ');
    fill('Usual age', '9');
    fill('Players', '12');
    fireEvent.click(screen.getByRole('radio', { name: /Some experience/ }));
    fireEvent.click(screen.getByRole('radio', { name: /A little experience/ }));
    fireEvent.click(screen.getByRole('radio', { name: '45 min' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Cones or markers' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Passing' }));
    fill('Something else', 'Keeping calm after a mistake');
    save();

    const expected = {
      teamName: 'Tigers',
      age: 9,
      squadSize: 12,
      skillLevel: 'intermediate',
      coachExperience: 'some',
      sessionMinutes: 45,
      equipment: ['cones'],
      goals: ['Passing', 'Keeping calm after a mistake'],
    };
    expect(onSave).toHaveBeenCalledWith(expected);
    expect(getTeamProfile()).toEqual(expected);
    const next = screen.getByRole('navigation', { name: 'Next steps' });
    expect(within(next).getByRole('link', { name: 'Make a training plan' })).toHaveAttribute(
      'href',
      '/training',
    );
    expect(within(next).getByRole('link', { name: /game ideas/ })).toHaveAttribute('href', '/games');
    expect(within(next).getByRole('link', { name: /Ask the coach/ })).toHaveAttribute(
      'href',
      '/coach',
    );
  });

  it('treats "not sure" as a beginner team and a first-time coach, never a silent pick', () => {
    render(<TeamProfileForm initialProfile={null} onSave={jest.fn()} />);
    expect(screen.queryAllByRole('radio', { checked: true })).toHaveLength(1);
    expect(screen.getByRole('radio', { name: '60 min' })).toBeChecked();
    fill('Usual age', '7');
    fill('Players', '10');
    save();
    expect(getTeamProfile()).toMatchObject({
      skillLevel: 'beginner',
      coachExperience: 'first-time',
      equipment: [],
      goals: [],
    });
  });

  it('stops at five goals', () => {
    render(<TeamProfileForm initialProfile={null} onSave={jest.fn()} />);
    for (const goal of ['Passing', 'First touch', 'Dribbling', 'Scoring goals', 'Defending']) {
      fireEvent.click(screen.getByRole('checkbox', { name: goal }));
    }
    expect(screen.getByRole('checkbox', { name: 'Goalkeeping' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Passing' })).toBeEnabled();
  });

  it('shows a saved team for editing and keeps its values', () => {
    render(<TeamProfileForm initialProfile={TEAM} onSave={jest.fn()} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Your team' })).toBeVisible();
    expect(screen.getByLabelText(/Team name/)).toHaveValue('Tigers');
    expect(screen.getByLabelText('Usual age')).toHaveValue('9');
    expect(screen.getByLabelText('Players')).toHaveValue('12');
    expect(screen.getByRole('checkbox', { name: 'Passing' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Bibs or two colours of shirt' })).toBeChecked();
    fill('Players', '14');
    save();
    expect(getTeamProfile()).toMatchObject({ squadSize: 14, teamName: 'Tigers' });
  });
});
