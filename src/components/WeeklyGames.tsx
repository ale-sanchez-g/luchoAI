'use client';

import { useStoredState } from '@/lib/use-stored-state';
import Link from 'next/link';
import type {
  PickReason,
  TeamProfile,
  PlaySlot,
  WeeklyPick,
  WeeklyPlan,
} from '@/types';
import { getLibraryStats, getWeeklyPlan } from '@/lib/game-library';
import { profileMentionsHeading, safetyNotes } from '@/lib/game-library/safety';
import { getSkillArea } from '@/lib/game-library/skills';
import { getTeamProfile } from '@/lib/storage';
import Icon from './Icon';

const CARD = 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm';
const CHIP = 'rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700';

const SLOT_LABEL: Record<PlaySlot, string> = {
  solo: 'Everyone with a ball',
  friend: 'In pairs or threes',
  team: 'The whole group',
  wildcard: 'Something new',
};

const REASON_LABEL: Record<PickReason, string> = {
  goal: 'Matches your team goals',
  new: 'Try something new',
};

function formatPlayers([min, max]: [number, number]): string {
  if (max === 1) return 'Each player alone';
  if (min === 1) return `Alone, or groups of up to ${max}`;
  return min === max ? `Groups of ${min}` : `Groups of ${min}-${max}`;
}

function formatWeek(start: Date): string {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
  return `${day.format(start)} to ${day.format(end)}`;
}

function DetailRow({ term, text }: { term: string; text: string }) {
  return (
    <div>
      <dt className="font-semibold text-gray-800">{term}</dt>
      <dd className="text-gray-600">{text}</dd>
    </div>
  );
}

interface GameCardProps {
  pick: WeeklyPick;
  defaultOpen: boolean;
  reasonLabels: Record<PickReason, string>;
}

function GameCard({ pick, defaultOpen, reasonLabels }: GameCardProps) {
  const { game, twist } = pick;
  const skill = getSkillArea(game.skill);
  const notes = safetyNotes(game);
  return (
    <details open={defaultOpen} className={`${CARD} group`}>
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className="block text-xs font-semibold uppercase tracking-wide text-pitch-green">
          {SLOT_LABEL[pick.slot]}
        </span>
        <span className="mt-1 flex items-start justify-between gap-3">
          <h3 className="font-bold text-gray-800">{game.name}</h3>
          <span
            aria-hidden="true"
            className="text-gray-500 transition-transform group-open:rotate-180"
          >
            ▾
          </span>
        </span>
        <span className="mt-2 flex flex-wrap gap-1.5">
          <span className={CHIP}>
            <Icon name={skill.icon} className="mr-1 -my-1" /> {skill.label}
          </span>
          <span className={CHIP}>{formatPlayers(game.players)}</span>
          <span className={CHIP}>{game.minutes} min</span>
          <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-pitch-dark">
            {reasonLabels[pick.reason]}
          </span>
        </span>
      </summary>
      <dl className="mt-3 space-y-2 text-sm">
        <DetailRow term="Set up" text={game.setup} />
        <DetailRow term="How to play" text={game.howToPlay} />
        <DetailRow term="Focus" text={game.focus} />
        {twist && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <dt className="font-semibold text-amber-900">Optional twist: {twist.name}</dt>
            <dd className="text-amber-900">{twist.rule}</dd>
            <dd className="mt-1 text-xs text-amber-800">
              Skip it if it does not suit your group.
            </dd>
          </div>
        )}
        <DetailRow term="Make it easier" text={game.easier} />
        <DetailRow term="Make it harder" text={game.harder} />
        {notes.length > 0 && (
          <div className="rounded-xl bg-blue-50 p-3 text-blue-900">
            <dt className="font-semibold">Stay safe</dt>
            {notes.map((note) => (
              <dd key={note}>{note}</dd>
            ))}
          </div>
        )}
      </dl>
    </details>
  );
}

function focusNote(plan: WeeklyPlan, profile: TeamProfile | null): string {
  if (plan.focusSource === 'goals') {
    return profile?.teamName
      ? `Picked from the goals you set for ${profile.teamName}.`
      : 'Picked from your team goals.';
  }
  return 'A different skill each week, so the team tries everything.';
}

export default function WeeklyGames() {
  // The week and the team's goals only exist in the browser, so the first render is empty.
  const [loaded] = useStoredState<{ plan: WeeklyPlan; profile: TeamProfile | null } | null>(
    () => {
      const profile = getTeamProfile();
      return { plan: getWeeklyPlan(new Date(), profile), profile };
    },
    null,
  );

  if (!loaded) {
    return (
      <p role="status" className="text-sm text-gray-500">
        Loading this week&apos;s games…
      </p>
    );
  }

  const { plan, profile } = loaded;
  const focus = getSkillArea(plan.focus);
  const stats = getLibraryStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">This week&apos;s game ideas</h1>
        <p className="mt-1 text-sm text-gray-600">
          {formatWeek(plan.startsOn)} · A new set every Monday
        </p>
        <p className="mt-2 text-sm text-gray-600">
          Use them as warm-ups, as a main activity or for the last ten minutes. The steps are
          written to the children, so read them out. A set-up is for one pair or group:
          repeat it across the squad. They are written for ages 8 and up.
        </p>
      </div>

      <div className="rounded-2xl bg-pitch-dark p-4 text-white">
        <p className="text-xs font-semibold uppercase tracking-wide text-green-200">
          This week&apos;s focus
        </p>
        <p className="mt-1 text-xl font-bold">
          <Icon name={focus.icon} className="mr-1 -my-1" /> {focus.label}
        </p>
        <p className="mt-1 text-sm text-green-100">{focusNote(plan, profile)}</p>
        {plan.focusSource !== 'goals' && (
          <p className="mt-2 text-sm text-green-100">
            Add your team goals on the{' '}
            <Link href="/profile" className="font-semibold text-yellow-300 underline">
              Team page
            </Link>{' '}
            and the games will be picked to match.
          </p>
        )}
      </div>

      {profileMentionsHeading(profile) && (
        <p
          role="note"
          className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
        >
          These games skip heading. Heading is best taught by a qualified coach, within your
          federation&apos;s limits for the players&apos; age. The games build the touch and
          timing it needs.
        </p>
      )}

      <section aria-labelledby="week-games-heading" className="space-y-3">
        <h2 id="week-games-heading" className="font-bold text-gray-800">
          <Icon name="ball" className="mr-1 -my-1" /> Run these this week
        </h2>
        {plan.picks.map((pick, i) => (
          <GameCard
            key={pick.game.id}
            pick={pick}
            defaultOpen={i === 0}
            reasonLabels={REASON_LABEL}
          />
        ))}
        <div
          aria-label="Keep it safe"
          className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
          role="group"
        >
          <p className="font-semibold">Keep it safe</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>
              Check the space first: away from roads, car parks, windows and water, with no
              holes or hard objects.
            </li>
            <li>Follow your club&apos;s rules for adults and first aid. Bring a first-aid kit.</li>
            <li>Plan water breaks, and shade on hot days.</li>
            <li>Stop anyone who is hurt. Do not guess what is wrong.</li>
            <li>
              A knock to the head, or a child who is dizzy, sick or confused, stops playing
              straight away and sees a doctor before returning.
            </li>
            <li>Rest is part of training: do not push a tired or upset child to continue.</li>
          </ul>
        </div>
      </section>

      {plan.mission && (
        <section aria-labelledby="mission-heading" className={`${CARD} border-pitch-green`}>
          <h2 id="mission-heading" className="font-bold text-gray-800">
            <Icon name="stadium" className="mr-1 -my-1" /> Take it to match day
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            One small thing for the children to try in a real game. They control it, win or lose.
          </p>
          <h3 className="mt-3 font-semibold text-pitch-dark">{plan.mission.title}</h3>
          <p className="text-sm text-gray-700">{plan.mission.mission}</p>
          <p className="mt-2 text-sm text-gray-600">
            <span className="font-semibold text-gray-800">Why it helps:</span> {plan.mission.why}
          </p>
          <p className="mt-2 text-sm text-gray-600">
            <span className="font-semibold text-gray-800">After the match:</span>{' '}
            {plan.mission.afterMatch}
          </p>
        </section>
      )}

      <p className="text-xs text-gray-500">
        {stats.games} games so far, and each one comes back with a different twist. More are on
        the way.
      </p>
    </div>
  );
}
