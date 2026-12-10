import fs from 'fs';
import path from 'path';
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import HomePage from '@/app/page';
import { encodeFreeKey } from '@/lib/free-key';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

const STEP_TITLES = [
  'Switch on your AI assistant',
  'Tell us about your team',
  'Get a plan you can run',
  'Ask when you are stuck',
];

function stepsList(): HTMLElement {
  const section = screen.getByRole('region', { name: 'How it works' });
  return within(section).getByRole('list');
}

describe('HomePage', () => {
  const savedKey = process.env.NEXT_PUBLIC_FREE_KEY_ENC;
  afterEach(() => {
    if (savedKey === undefined) delete process.env.NEXT_PUBLIC_FREE_KEY_ENC;
    else process.env.NEXT_PUBLIC_FREE_KEY_ENC = savedKey;
  });

  it('says what LuchoAI is and who it is for', () => {
    render(<HomePage />);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Never wonder what to run at training again',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('For parents who coach their child’s team')).toBeInTheDocument();
    expect(screen.queryByText(/aged 8 to 18/)).toBeNull();
  });

  it('has the menu, so every page is one tap away', () => {
    render(<HomePage />);
    const nav = within(screen.getByRole('banner')).getByRole('navigation');
    expect(within(nav).getByRole('link', { name: 'Plans' })).toHaveAttribute(
      'href',
      '/training',
    );
  });

  it('starts new coaches at set-up and links to the steps', () => {
    render(<HomePage />);
    const starts = screen.getAllByRole('link', { name: 'Get started' });
    expect(starts).toHaveLength(2);
    for (const link of starts) expect(link).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('link', { name: 'How it works' })).toHaveAttribute(
      'href',
      '#how-it-works',
    );
  });

  it('explains how it works in four steps, in order', () => {
    render(<HomePage />);
    const titles = within(stepsList())
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toEqual(STEP_TITLES);
  });

  it('only promises the free trial when this build has the free key', () => {
    delete process.env.NEXT_PUBLIC_FREE_KEY_ENC;
    const { unmount } = render(<HomePage />);
    expect(screen.queryByText(/Try it free/)).not.toBeInTheDocument();
    expect(within(stepsList()).getByText(/Pick an AI company/)).toBeInTheDocument();
    unmount();

    process.env.NEXT_PUBLIC_FREE_KEY_ENC = encodeFreeKey('AIza-test-key-for-the-home-page');
    render(<HomePage />);
    expect(
      within(stepsList()).getByText(/Tap “Try it free” for 5 questions and 2 session plans/),
    ).toBeInTheDocument();
    expect(screen.getByText(/try 5 questions and 2 session plans for free/)).toBeInTheDocument();
  });

  it('says which parts need an AI key and links to each one', () => {
    render(<HomePage />);
    const section = screen.getByRole('region', { name: 'What you can do' });
    const cards = within(section).getAllByRole('listitem');
    const summary = cards.map((card) => ({
      title: within(card).getByRole('heading', { level: 3 }).textContent,
      tag: within(card).getByText(/AI key/).textContent,
      href: within(card).getByRole('link').getAttribute('href'),
    }));
    expect(summary).toEqual([
      { title: 'Session plans', tag: 'Uses your AI key', href: '/training' },
      { title: 'Ask the coach', tag: 'Uses your AI key', href: '/coach' },
      { title: 'Game ideas', tag: 'No AI key needed', href: '/games' },
      { title: 'Your team', tag: 'No AI key needed', href: '/profile' },
    ]);
  });

  it('tells coaches where data lives and that no child’s details are kept', () => {
    render(<HomePage />);
    const section = screen.getByRole('region', { name: 'Looking after your players' });
    expect(within(section).getByText(/saved in this browser, on this device/)).toBeInTheDocument();
    expect(within(section).getByText(/No children’s details/)).toBeInTheDocument();
    expect(within(section).getByText(/welfare officer/)).toBeInTheDocument();
    expect(within(section).getByText(/set a spending limit/)).toBeInTheDocument();
  });

  it('links to the privacy page for coaches, in the answers and in the footer', () => {
    render(<HomePage />);
    const grownUps = screen.getByRole('region', { name: 'Looking after your players' });
    const questions = screen.getByRole('region', { name: 'Questions' });
    for (const section of [grownUps, questions]) {
      expect(within(section).getByRole('link', { name: /Read the privacy page/ })).toHaveAttribute(
        'href',
        '/privacy',
      );
    }
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });

  it('is honest that questions and the team profile go to the AI company', () => {
    render(<HomePage />);
    const section = screen.getByRole('region', { name: 'Questions' });
    expect(
      within(section).getByText(/your question and team profile go to the AI company you picked/),
    ).toBeInTheDocument();
  });

  it('answers the common questions', () => {
    render(<HomePage />);
    const section = screen.getByRole('region', { name: 'Questions' });
    // Each summary ends with a decorative "+" that turns into a cross when open.
    const questions = Array.from(section.querySelectorAll('summary'), (s) =>
      s.textContent?.replace(/\+$/, ''),
    );
    expect(questions).toEqual([
      'Who is LuchoAI for?',
      'What is an AI key?',
      'Does it cost anything?',
      'Where is my information saved?',
      'Does it replace coaching courses and club rules?',
    ]);
  });

  it('uses only decorative icons at 28px or larger', () => {
    const { container } = render(<HomePage />);
    const icons = Array.from(container.querySelectorAll('img'));
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon).toHaveAttribute('alt', '');
      expect(Number(icon.getAttribute('width'))).toBeGreaterThanOrEqual(28);
    }
  });

  it('does not talk to children or mention the removed features', () => {
    const { container } = render(<HomePage />);
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/Game IQ|Wellbeing|helpline|player profile/);
  });

  it('has a tour video whose narration opens each step with the same title as the page', () => {
    const { container } = render(<HomePage />);
    expect(container.querySelector('button, video')).not.toBeNull();
    const lines: { text: string }[] = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../scripts/tour-voice/lines.json'), 'utf8'),
    );
    const videoSteps = lines.flatMap(({ text }) => {
      const step = text.match(/^Step (\d): (.+)\.$/);
      return step ? [`${step[1]}. ${step[2]}`] : [];
    });
    expect(videoSteps).toEqual(STEP_TITLES.map((title, i) => `${i + 1}. ${title}`));
  });
});
