import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import WeeklyGames from '@/components/WeeklyGames';
import { getWeeklyPlan } from '@/lib/game-library';
import { safetyNotes } from '@/lib/game-library/safety';
import { getSkillArea } from '@/lib/game-library/skills';
import { TEAM } from './helpers/team';
import type { TeamProfile } from '@/types';

// Wednesday 14 October 2026, in the week that starts Monday 12 October.
const NOW = new Date(2026, 9, 14, 10, 0);

const PROFILE: TeamProfile = {
  ...TEAM,
  teamName: 'Tigers',
  age: 12,
  goals: ['Improve my first touch', 'Score more goals'],
};

function saveProfile(profile: TeamProfile): void {
  localStorage.setItem('luchoai_team_profile', JSON.stringify(profile));
}

describe('WeeklyGames', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.useFakeTimers().setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the focus and four games picked from the team goals', () => {
    saveProfile(PROFILE);
    render(<WeeklyGames />);
    const plan = getWeeklyPlan(NOW, PROFILE);

    expect(screen.getByRole('heading', { name: /This week.s game ideas/ })).toBeInTheDocument();
    const focusLabel = getSkillArea(plan.focus).label;
    expect(screen.getByText("This week's focus")).toBeInTheDocument();
    expect(screen.getAllByText(focusLabel, { exact: false }).length).toBeGreaterThan(0);
    expect(screen.getByText('Picked from the goals you set for Tigers.')).toBeInTheDocument();
    expect(plan.picks).toHaveLength(4);
    plan.picks.forEach((pick) => {
      expect(screen.getByRole('heading', { name: pick.game.name })).toBeInTheDocument();
    });
    ['Everyone with a ball', 'In pairs or threes', 'The whole group', 'Something new'].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  it('opens the first game and leaves the others closed', () => {
    saveProfile(PROFILE);
    const { container } = render(<WeeklyGames />);
    const cards = Array.from(container.querySelectorAll('details'));
    expect(cards).toHaveLength(4);
    expect(cards.map((c) => c.open)).toEqual([true, false, false, false]);
  });

  it('spells out how to play, how to make it easier and harder, and an optional twist', () => {
    saveProfile(PROFILE);
    const { container } = render(<WeeklyGames />);
    const plan = getWeeklyPlan(NOW, PROFILE);
    const first = plan.picks[0];
    const card = container.querySelector('details') as HTMLElement;

    expect(card).toHaveTextContent(first.game.setup);
    expect(card).toHaveTextContent(first.game.howToPlay);
    expect(card).toHaveTextContent(first.game.easier);
    expect(card).toHaveTextContent(first.game.harder);
    if (first.twist) {
      expect(card).toHaveTextContent(`Optional twist: ${first.twist.name}`);
      expect(card).toHaveTextContent(first.twist.rule);
      expect(card).toHaveTextContent('Skip it if it does not suit your group.');
    }
  });

  it('adds stay-safe reminders to the games that need them', () => {
    saveProfile(PROFILE);
    const { container } = render(<WeeklyGames />);
    const plan = getWeeklyPlan(NOW, PROFILE);
    const cards = Array.from(container.querySelectorAll('details'));

    plan.picks.forEach((pick, i) => {
      const notes = safetyNotes(pick.game);
      notes.forEach((note) => expect(cards[i]).toHaveTextContent(note));
      if (notes.length === 0) expect(cards[i]).not.toHaveTextContent('Stay safe');
    });
  });

  it('gives a match mission to try in a real game', () => {
    saveProfile(PROFILE);
    render(<WeeklyGames />);
    const { mission } = getWeeklyPlan(NOW, PROFILE);

    expect(mission).not.toBeNull();
    expect(screen.getByRole('heading', { name: /Take it to match day/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: mission!.title })).toBeInTheDocument();
    expect(screen.getByText(mission!.mission)).toBeInTheDocument();
    expect(screen.getByText(mission!.afterMatch, { exact: false })).toBeInTheDocument();
  });

  it('asks a new coach to add team goals, and links to the team page', () => {
    render(<WeeklyGames />);

    expect(screen.getByText('A different skill each week, so the team tries everything.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Team page' })).toHaveAttribute('href', '/profile');
    expect(getWeeklyPlan(NOW, null).picks).toHaveLength(4);
  });

  it('changes the games on Monday', () => {
    saveProfile(PROFILE);
    const thisWeek = getWeeklyPlan(NOW, PROFILE);
    const nextWeek = getWeeklyPlan(new Date(2026, 9, 19, 9, 0), PROFILE);
    expect(nextWeek.picks.map((p) => p.game.id)).not.toEqual(thisWeek.picks.map((p) => p.game.id));

    jest.setSystemTime(new Date(2026, 9, 19, 9, 0));
    render(<WeeklyGames />);
    nextWeek.picks.forEach((pick) => {
      expect(screen.getByRole('heading', { name: pick.game.name })).toBeInTheDocument();
    });
  });

  it('explains why heading is skipped when the coach asks for it', () => {
    saveProfile({ ...PROFILE, age: 16, goals: ['Better heading'] });
    render(<WeeklyGames />);

    expect(screen.getByRole('note')).toHaveTextContent(
      'Heading is best taught by a qualified coach',
    );
  });

  it('shows no heading note when the coach did not ask for it', () => {
    saveProfile(PROFILE);
    render(<WeeklyGames />);

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('reminds the coach to check the space, follow club rules and stop after a knock to the head', () => {
    saveProfile(PROFILE);
    render(<WeeklyGames />);

    const safety = screen.getByRole('group', { name: 'Keep it safe' });
    expect(safety).toHaveTextContent('away from roads, car parks, windows and water');
    expect(safety).toHaveTextContent("Follow your club's rules for adults and first aid");
    expect(safety).toHaveTextContent('A knock to the head');
    expect(safety).toHaveTextContent('sees a doctor before returning');
    expect(safety).not.toHaveTextContent('grown-up');
  });

  it('says the steps are written to the children and that the games are for ages 8 and up', () => {
    render(<WeeklyGames />);
    expect(screen.getByText(/written to the children, so read them out/)).toBeVisible();
    expect(screen.getByText(/written for ages 8 and up/)).toBeVisible();
  });

  it('no longer offers Game IQ', () => {
    render(<WeeklyGames />);
    expect(screen.queryByText(/Game IQ/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Play this round' })).toBeNull();
  });

  it('copes with a damaged saved profile', () => {
    localStorage.setItem('luchoai_team_profile', '{"teamName": 7, "age": "ten"}');
    render(<WeeklyGames />);

    expect(screen.getByRole('heading', { name: /This week.s game ideas/ })).toBeInTheDocument();
  });
});
