import Link from 'next/link';
import Header from '@/components/Header';
import HowItWorksVideo from '@/components/HowItWorksVideo';
import Icon from '@/components/Icon';
import { FREE_PLAN_LIMIT, FREE_QUESTION_LIMIT, getFreeKey } from '@/lib/free-key';
import type { IconName } from '@/lib/icons';
import { MAX_SAVED_PLANS } from '@/lib/storage';

interface Step {
  icon: IconName;
  title: string;
  text: string;
}

interface Area {
  href: string;
  icon: IconName;
  title: string;
  text: string;
  needsKey: boolean;
  linkText: string;
}

interface Point {
  title: string;
  text: string;
}

interface Question {
  question: string;
  answer: string;
  link?: { href: string; text: string };
}

const PRIVACY_LINK = { href: '/privacy', text: 'Read the privacy page' };

const KEY_COMPANIES = 'Claude, OpenAI, Gemini or Hugging Face';

// The free trial only exists in builds made with the deploy's free key, so the page only
// promises it when this build has one.
function firstStep(freeTrial: boolean): Step {
  return {
    icon: 'robot',
    title: 'Switch on your AI assistant',
    text: freeTrial
      ? `Tap “Try it free” for ${FREE_QUESTION_LIMIT} questions and ${FREE_PLAN_LIMIT} ` +
        `session plans. To keep going, paste in an AI key from ${KEY_COMPANIES}.`
      : `Pick an AI company (${KEY_COMPANIES}) and paste in its AI key. ` +
        'It stays on this device.',
  };
}

const STEPS_AFTER_KEY: Step[] = [
  {
    icon: 'star',
    title: 'Tell us about your team',
    text:
      'How many players, how old, how long you have and what kit you have. No children’s ' +
      'names. Not sure? Skip it and we plan for a beginner team.',
  },
  {
    icon: 'clipboard',
    title: 'Get a plan you can run',
    text:
      'Four sessions, one for each week, built for your squad size with a picture of how to ' +
      'set up every drill and what to say.',
  },
  {
    icon: 'chat',
    title: 'Ask when you are stuck',
    text:
      'Ask about a drill, a noisy group, fair playing time or match day. Browse new game ' +
      'ideas every Monday, with no AI key needed.',
  },
];

const AREAS: Area[] = [
  {
    href: '/training',
    icon: 'clipboard',
    title: 'Session plans',
    text:
      'A 4-week block made for your players’ age, your squad size, session length and kit. ' +
      `Every drill says how to organise the group. Save up to ${MAX_SAVED_PLANS} plans.`,
    needsKey: true,
    linkText: 'Make a plan',
  },
  {
    href: '/coach',
    icon: 'speaking',
    title: 'Ask the coach',
    text:
      'Ask what to run on Saturday, how to handle a child who will not join in, or how to ' +
      'share playing time fairly. It only talks football coaching.',
    needsKey: true,
    linkText: 'Ask a question',
  },
  {
    href: '/games',
    icon: 'ball',
    title: 'Game ideas',
    text:
      'Four new games every Monday for everyone with a ball, pairs, the whole group and ' +
      'something new, plus a match-day mission for the children to try.',
    needsKey: false,
    linkText: "See this week's games",
  },
  {
    href: '/profile',
    icon: 'star',
    title: 'Your team',
    text:
      'One short form. Plans and answers fit your squad and how much you have coached, and ' +
      'the game ideas follow what you want to work on.',
    needsKey: false,
    linkText: 'Set up your team',
  },
];

const COACH_POINTS: Point[] = [
  {
    title: 'No sign-up.',
    text:
      'There are no accounts. Your team and plans are saved in this browser, on this device.',
  },
  {
    title: 'No children’s details.',
    text:
      'LuchoAI has no place for a child’s name, photo or health details, so there is nothing ' +
      'about an individual child to protect or lose.',
  },
  {
    title: 'It sticks to coaching.',
    text:
      'It is set up to turn down code, homework and other topics. If you raise a worry ' +
      'about a child, it points you to your club’s welfare officer and safeguarding steps.',
  },
  {
    title: 'You stay in charge of the AI.',
    text:
      'Your key is only sent to the AI company you picked. AI companies can charge for use, ' +
      'so check their prices and set a spending limit.',
  },
  {
    title: 'Games that include everyone.',
    text: 'No heading, nobody is knocked out, and exercise is never a punishment.',
  },
  {
    title: 'An AI can get things wrong.',
    text:
      'LuchoAI is not a qualified coach, a first-aider or a safeguarding service. Check ' +
      'anything important with your club or federation, and follow their rules.',
  },
];

function questions(freeTrial: boolean): Question[] {
  return [
    {
      question: 'Who is LuchoAI for?',
      answer:
        'Parents and other volunteers who coach a youth football team and are not sure what ' +
        'to run at training. You do not need to have played. It suits teams from about 5 to ' +
        '18, and the game ideas are written for ages 8 and up.',
    },
    {
      question: 'What is an AI key?',
      answer:
        'A code, a bit like a password, from an AI company such as Anthropic (Claude), ' +
        'OpenAI, Google (Gemini) or Hugging Face. It lets LuchoAI ask that AI for coaching ' +
        'tips. You make one on the company’s website and paste it in once.',
    },
    {
      question: 'Does it cost anything?',
      answer:
        'LuchoAI is free, and so are the game ideas. The coach and session plans use your AI ' +
        'key, and the AI company may charge for that.' +
        (freeTrial
          ? ` You can try ${FREE_QUESTION_LIMIT} questions and ${FREE_PLAN_LIMIT} session ` +
            'plans for free first.'
          : ''),
    },
    {
      question: 'Where is my information saved?',
      answer:
        'Your team and plans are saved only in this browser, on this device, and clearing ' +
        'your browser data deletes them. When you chat or make a plan, your question and ' +
        'team profile go to the AI company you picked so it can answer.',
      link: PRIVACY_LINK,
    },
    {
      question: 'Does it replace coaching courses and club rules?',
      answer:
        'No. It is a helper for planning and ideas. Follow your club or federation on ' +
        'safeguarding, first aid, concussion and any coaching badge you need to coach.',
    },
  ];
}

const GOLD_BUTTON =
  'rounded-full bg-gold px-8 py-3.5 text-center text-lg font-bold text-gray-900 shadow-lg ' +
  'transition-colors hover:bg-yellow-400';
const OUTLINE_BUTTON =
  'rounded-full border-2 border-white/70 px-6 py-3 text-center text-lg font-semibold ' +
  'text-white transition-colors hover:bg-white/10';
const SECTION = 'mx-auto max-w-4xl px-4 py-12 sm:py-16';
const SECTION_TITLE = 'text-3xl font-black text-pitch-dark sm:text-4xl';

// Faint pitch markings behind the hero. At 5% white, the small white text that crosses them still
// reads at 4.5:1 on the light end of the gradient (WCAG 1.4.3); at 10% it did not.
function PitchLines() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="white"
      strokeWidth="3"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-5"
    >
      <rect x="40" y="40" width="1120" height="620" rx="6" />
      <line x1="600" y1="40" x2="600" y2="660" />
      <circle cx="600" cy="350" r="95" />
      <circle cx="600" cy="350" r="6" fill="white" />
      <rect x="40" y="190" width="170" height="320" />
      <rect x="40" y="275" width="60" height="150" />
      <rect x="990" y="190" width="170" height="320" />
      <rect x="1100" y="275" width="60" height="150" />
    </svg>
  );
}

export default function HomePage() {
  const freeTrial = getFreeKey() !== null;
  const steps = [firstStep(freeTrial), ...STEPS_AFTER_KEY];

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main>
        <section className="relative overflow-hidden bg-gradient-to-br from-pitch-dark to-pitch-green text-white">
          <PitchLines />
          <div className="relative mx-auto grid max-w-4xl items-center gap-10 px-4 py-10 sm:py-14 lg:grid-cols-[1fr_auto] lg:gap-12">
            <div>
              <p className="inline-block rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
                For parents who coach their child’s team
              </p>
              <h1 className="mt-4 text-[1.75rem] font-black leading-tight min-[360px]:text-[2rem] sm:text-5xl">
                Never wonder what to run at training again
              </h1>
              <p className="mt-4 max-w-xl text-lg text-green-50">
                LuchoAI makes a session plan that fits your squad, your time and your kit. It
                shows you how to set up each drill, answers coaching questions and gives you new
                game ideas every week.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/profile" className={GOLD_BUTTON}>
                  Get started
                </Link>
                <a href="#how-it-works" className={OUTLINE_BUTTON}>
                  How it works
                </a>
              </div>
              <p className="mt-4 text-sm text-green-50">
                No sign-up. No AI key yet?{' '}
                <Link href="/games" className="font-semibold text-white underline">
                  Game ideas
                </Link>{' '}
                work without one.
              </p>
            </div>
            <HowItWorksVideo />
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-14 bg-white">
          <div className={SECTION}>
            <h2 id="how-heading" className={SECTION_TITLE}>
              How it works
            </h2>
            <p className="mt-2 text-gray-600">
              Four steps from your first visit to your first session on the pitch.
            </p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {steps.map((step, i) => (
                <li key={step.title} className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-lg font-black text-gray-900"
                    >
                      {i + 1}
                    </span>
                    <Icon name={step.icon} size={44} />
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-gray-900">{step.title}</h3>
                  <p className="mt-1 text-sm text-gray-700">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="inside-heading">
          <div className={SECTION}>
            <h2 id="inside-heading" className={SECTION_TITLE}>
              What you can do
            </h2>
            <p className="mt-2 text-gray-600">
              Everything is in the menu at the top of every page.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {AREAS.map((area) => (
                <li
                  key={area.href}
                  className="relative flex flex-col rounded-2xl border-2 border-gray-200 bg-white p-5 transition-colors hover:border-pitch-green"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Icon name={area.icon} size={48} />
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        area.needsKey
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-green-100 text-green-900'
                      }`}
                    >
                      {area.needsKey ? 'Uses your AI key' : 'No AI key needed'}
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-bold text-gray-900">{area.title}</h3>
                  <p className="mt-1 flex-1 text-sm text-gray-700">{area.text}</p>
                  {/* The link covers the whole card, so the card is one big tap target. */}
                  <Link
                    href={area.href}
                    className="mt-4 font-semibold text-pitch-green after:absolute after:inset-0 after:rounded-2xl"
                  >
                    {area.linkText} <span aria-hidden="true">&rarr;</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="coach-points-heading" className="bg-pitch-dark text-white">
          <div className={`${SECTION} lg:grid lg:grid-cols-[2fr_3fr] lg:gap-12`}>
            <div>
              <Icon name="shield" size={56} />
              <h2 id="coach-points-heading" className="mt-3 text-3xl font-black sm:text-4xl">
                Looking after your players
              </h2>
              <p className="mt-2 text-green-100">
                You look after other people’s children, so LuchoAI keeps things simple and
                private.
              </p>
              <Link
                href={PRIVACY_LINK.href}
                className="mt-4 inline-block font-semibold text-yellow-300 underline hover:text-yellow-200"
              >
                {PRIVACY_LINK.text} <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
            <ul className="mt-8 space-y-4 lg:mt-0">
              {COACH_POINTS.map((point) => (
                <li key={point.title} className="flex items-start gap-3">
                  <Icon name="check-circle" size={32} />
                  <p className="text-green-50">
                    <strong className="text-white">{point.title}</strong> {point.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="questions-heading" className="bg-white">
          <div className={SECTION}>
            <h2 id="questions-heading" className={SECTION_TITLE}>
              Questions
            </h2>
            <div className="mt-6 space-y-3">
              {questions(freeTrial).map((q) => (
                <details
                  key={q.question}
                  className="group rounded-2xl border border-gray-200 bg-gray-50 open:bg-white"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-base font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
                    {q.question}
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none text-pitch-green transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-4 pb-4 text-gray-700">{q.answer}</p>
                  {q.link && (
                    <Link
                      href={q.link.href}
                      className="mx-4 mb-4 inline-block font-semibold text-pitch-green underline hover:text-pitch-dark"
                    >
                      {q.link.text} <span aria-hidden="true">&rarr;</span>
                    </Link>
                  )}
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-gradient-to-br from-pitch-green to-pitch-dark text-white">
          <div className={`${SECTION} text-center`}>
            <Icon name="trophy" size={56} />
            <h2 className="mt-3 text-3xl font-black sm:text-4xl">Ready for Saturday?</h2>
            <p className="mt-2 text-green-50">
              Set up your team in a couple of minutes.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/profile" className={GOLD_BUTTON}>
                Get started
              </Link>
              <Link href="/games" className={OUTLINE_BUTTON}>
                See this week&apos;s game ideas
              </Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-gray-600">
          <p>LuchoAI: help for volunteers who coach youth football.</p>
          <Link
            href={PRIVACY_LINK.href}
            className="font-semibold text-pitch-green underline hover:text-pitch-dark"
          >
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  );
}
