'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { CoachExperience, EquipmentId, SkillLevel, TeamProfile } from '@/types';
import { setTeamProfile } from '@/lib/storage';
import {
  COACH_EXPERIENCES,
  COACH_EXPERIENCE_LABELS,
  EQUIPMENT_IDS,
  EQUIPMENT_LABELS,
  GOAL_CHIPS,
  SESSION_LENGTHS,
  SKILL_LEVELS,
  SKILL_LEVEL_LABELS,
  TEAM_MAX_AGE,
  TEAM_MAX_GOALS,
  TEAM_MAX_NAME_LENGTH,
  TEAM_MAX_SQUAD,
  TEAM_MIN_AGE,
  TEAM_MIN_SQUAD,
  DEFAULT_SESSION_MINUTES,
} from '@/lib/team-profile';
import ErrorMessage from './ErrorMessage';
import Icon from './Icon';

interface TeamProfileFormProps {
  initialProfile: TeamProfile | null;
  onSave: (profile: TeamProfile) => void;
}

interface Draft {
  teamName: string;
  age: string;
  squadSize: string;
  skillLevel: SkillLevel | null;
  coachExperience: CoachExperience | null;
  sessionMinutes: number;
  equipment: EquipmentId[];
  goals: string[];
  otherGoal: string;
}

const TITLE = 'text-2xl font-bold text-gray-900';
const LABEL = 'block text-base font-semibold text-gray-900';
const HINT = 'mt-1 text-sm text-gray-600';
const INPUT =
  'mt-2 w-full rounded-xl border-2 border-gray-300 px-4 py-3 text-base text-gray-900 ' +
  'focus:border-pitch-green focus:outline-none focus:ring-2 focus:ring-pitch-green';
const CHIP =
  'inline-flex min-h-11 cursor-pointer items-center rounded-full border-2 px-4 py-2 text-sm ' +
  'font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pitch-green';
const CHIP_ON = 'border-pitch-green bg-pitch-green text-white';
const CHIP_OFF = 'border-gray-300 bg-white text-gray-800';
const CARD =
  'flex min-h-14 w-full cursor-pointer flex-col rounded-xl border-2 px-4 py-3 text-left ' +
  'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pitch-green';
const CARD_ON = 'border-pitch-green bg-pitch-green/10';
const CARD_OFF = 'border-gray-300 bg-white';
const BUTTON_PRIMARY =
  'rounded-xl bg-pitch-green px-6 py-3 text-base font-semibold text-white ' +
  'transition-colors hover:bg-pitch-dark';

function draftFrom(profile: TeamProfile | null): Draft {
  return {
    teamName: profile?.teamName ?? '',
    age: profile ? String(profile.age) : '',
    squadSize: profile ? String(profile.squadSize) : '',
    skillLevel: profile?.skillLevel ?? null,
    coachExperience: profile?.coachExperience ?? null,
    sessionMinutes: profile?.sessionMinutes ?? DEFAULT_SESSION_MINUTES,
    equipment: profile?.equipment ?? [],
    goals: profile?.goals ?? [],
    otherGoal: '',
  };
}

function wholeNumber(text: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const n = Number(text);
  return n >= min && n <= max ? n : null;
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

interface FieldsetProps {
  legend: string;
  hint?: string;
  children: ReactNode;
}

function Fieldset({ legend, hint, children }: FieldsetProps) {
  return (
    <fieldset className="border-t border-gray-200 pt-6">
      <legend className={LABEL}>{legend}</legend>
      {hint && <p className={HINT}>{hint}</p>}
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

export default function TeamProfileForm({ initialProfile, onSave }: TeamProfileFormProps) {
  const isNew = initialProfile === null;
  const [draft, setDraft] = useState<Draft>(() => draftFrom(initialProfile));
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);

  function update(patch: Partial<Draft>): void {
    setDraft((d) => ({ ...d, ...patch }));
    setSaved(false);
    setError('');
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    const age = wholeNumber(draft.age, TEAM_MIN_AGE, TEAM_MAX_AGE);
    const squadSize = wholeNumber(draft.squadSize, TEAM_MIN_SQUAD, TEAM_MAX_SQUAD);
    if (age === null) {
      setError(`Enter the usual age of your players, from ${TEAM_MIN_AGE} to ${TEAM_MAX_AGE}.`);
      return;
    }
    if (squadSize === null) {
      setError(`Enter how many players you usually have, from ${TEAM_MIN_SQUAD} to ${TEAM_MAX_SQUAD}.`);
      return;
    }
    // "Not sure" is a real answer: the plan assumes a beginner team and a first-time coach,
    // the safest and simplest, rather than a silent pick that reads later as the coach's choice.
    const extra = draft.otherGoal.trim();
    const goals = [...draft.goals, ...(extra ? [extra] : [])].slice(0, TEAM_MAX_GOALS);
    const profile: TeamProfile = {
      teamName: draft.teamName.trim(),
      age,
      squadSize,
      skillLevel: draft.skillLevel ?? 'beginner',
      coachExperience: draft.coachExperience ?? 'first-time',
      sessionMinutes: draft.sessionMinutes,
      equipment: draft.equipment,
      goals,
    };
    setTeamProfile(profile);
    onSave(profile);
    setDraft((d) => ({ ...d, goals, otherGoal: '' }));
    setSaved(true);
    setError('');
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-lg space-y-6">
      <div className="space-y-2">
        <h1 className={TITLE}>{isNew ? 'Tell us about your team' : 'Your team'}</h1>
        <p className="text-sm text-gray-600 sm:text-base">
          LuchoAI plans every session around your squad, your time and the kit you have. Not sure
          about an answer? Leave it, and we will plan for a beginner team and a first-time coach.
        </p>
        <p className="text-sm text-gray-600">
          Only the team is saved here, never the names of any children. It stays in this browser.
        </p>
      </div>

      <div>
        <label htmlFor="team-name" className={LABEL}>
          Team name <span className="font-normal text-gray-600">(optional)</span>
        </label>
        <input
          id="team-name"
          type="text"
          value={draft.teamName}
          maxLength={TEAM_MAX_NAME_LENGTH}
          onChange={(e) => update({ teamName: e.target.value })}
          placeholder="Under 9 Tigers"
          className={INPUT}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="team-age" className={LABEL}>
            Usual age
          </label>
          <input
            id="team-age"
            type="text"
            inputMode="numeric"
            value={draft.age}
            onChange={(e) => update({ age: e.target.value })}
            placeholder="9"
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="team-squad" className={LABEL}>
            Players
          </label>
          <input
            id="team-squad"
            type="text"
            inputMode="numeric"
            value={draft.squadSize}
            onChange={(e) => update({ squadSize: e.target.value })}
            placeholder="12"
            className={INPUT}
          />
        </div>
      </div>

      <Fieldset legend="How experienced is the team?">
        <div className="space-y-2">
          {SKILL_LEVELS.map((level) => (
            <label
              key={level}
              className={`${CARD} ${draft.skillLevel === level ? CARD_ON : CARD_OFF}`}
            >
              <input
                type="radio"
                name="skill-level"
                checked={draft.skillLevel === level}
                onChange={() => update({ skillLevel: level })}
                className="sr-only"
              />
              <span className="font-semibold text-gray-900">{SKILL_LEVEL_LABELS[level].title}</span>
              <span className="text-sm text-gray-600">{SKILL_LEVEL_LABELS[level].text}</span>
            </label>
          ))}
        </div>
      </Fieldset>

      <Fieldset legend="How much have you coached?">
        <div className="space-y-2">
          {COACH_EXPERIENCES.map((level) => (
            <label
              key={level}
              className={`${CARD} ${draft.coachExperience === level ? CARD_ON : CARD_OFF}`}
            >
              <input
                type="radio"
                name="coach-experience"
                checked={draft.coachExperience === level}
                onChange={() => update({ coachExperience: level })}
                className="sr-only"
              />
              <span className="font-semibold text-gray-900">
                {COACH_EXPERIENCE_LABELS[level].title}
              </span>
              <span className="text-sm text-gray-600">{COACH_EXPERIENCE_LABELS[level].text}</span>
            </label>
          ))}
        </div>
      </Fieldset>

      <Fieldset legend="How long is a training session?">
        <div className="flex flex-wrap gap-2">
          {SESSION_LENGTHS.map((minutes) => (
            <label
              key={minutes}
              className={`${CHIP} ${draft.sessionMinutes === minutes ? CHIP_ON : CHIP_OFF}`}
            >
              <input
                type="radio"
                name="session-minutes"
                checked={draft.sessionMinutes === minutes}
                onChange={() => update({ sessionMinutes: minutes })}
                className="sr-only"
              />
              {minutes} min
            </label>
          ))}
        </div>
      </Fieldset>

      <Fieldset
        legend="What kit do you have?"
        hint="Tick everything you can bring. With none ticked we plan with a few balls and things like bottles for markers."
      >
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_IDS.map((id) => {
            const on = draft.equipment.includes(id);
            return (
              <label key={id} className={`${CHIP} ${on ? CHIP_ON : CHIP_OFF}`}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => update({ equipment: toggle(draft.equipment, id) })}
                  className="sr-only"
                />
                {EQUIPMENT_LABELS[id]}
              </label>
            );
          })}
        </div>
      </Fieldset>

      <Fieldset
        legend="What should the team work on?"
        hint={`Pick up to ${TEAM_MAX_GOALS}. These steer the training plans and the weekly game ideas.`}
      >
        <div className="flex flex-wrap gap-2">
          {GOAL_CHIPS.map((goal) => {
            const on = draft.goals.includes(goal);
            const full = !on && draft.goals.length >= TEAM_MAX_GOALS;
            return (
              <label
                key={goal}
                className={`${CHIP} ${on ? CHIP_ON : CHIP_OFF} ${full ? 'opacity-50' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={on}
                  disabled={full}
                  onChange={() => update({ goals: toggle(draft.goals, goal) })}
                  className="sr-only"
                />
                {goal}
              </label>
            );
          })}
        </div>
        <label htmlFor="team-other-goal" className="mt-4 block text-sm font-semibold text-gray-900">
          Something else? <span className="font-normal text-gray-600">(optional)</span>
        </label>
        <input
          id="team-other-goal"
          type="text"
          value={draft.otherGoal}
          maxLength={100}
          onChange={(e) => update({ otherGoal: e.target.value })}
          placeholder="Keeping calm after a mistake"
          className={INPUT}
        />
      </Fieldset>

      <div className="space-y-3 border-t border-gray-200 pt-6">
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div ref={statusRef} tabIndex={-1} role="status" className="outline-none">
          {saved && (
            <div className="space-y-3 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="flex items-center gap-2 font-semibold text-green-900">
                <Icon name="check-circle" size={32} /> Team saved. What next?
              </p>
              <nav aria-label="Next steps" className="flex flex-col gap-2 text-base">
                <Link href="/training" className="font-semibold text-pitch-dark underline">
                  Make a training plan
                </Link>
                <Link href="/games" className="font-semibold text-pitch-dark underline">
                  See this week&apos;s game ideas
                </Link>
                <Link href="/coach" className="font-semibold text-pitch-dark underline">
                  Ask the coach a question
                </Link>
              </nav>
            </div>
          )}
        </div>
        <button type="submit" className={`${BUTTON_PRIMARY} w-full`}>
          {isNew ? 'Save my team' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
