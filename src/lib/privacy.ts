import type { AIProvider } from '@/types';
import type { IconName } from './icons';
import { FREE_PLAN_LIMIT, FREE_QUESTION_LIMIT } from './free-key';
import { MAX_SAVED_PLANS, STORAGE_KEYS } from './storage';
import type { StorageKey } from './storage';

/** Change this whenever what LuchoAI saves, or what it sends and where, changes. */
export const PRIVACY_UPDATED = { iso: '2026-12-10', label: '10 December 2026' };

export interface PrivacyPoint {
  title: string;
  text: string;
}

export interface SavedItem extends PrivacyPoint {
  icon: IconName;
  /** The storage keys this item covers. privacy.test.ts checks every key LuchoAI writes is here. */
  keys: readonly StorageKey[];
}

export interface CompanyPolicy {
  href: string;
  linkText: string;
  note?: string;
}

export const SHORT_VERSION: PrivacyPoint[] = [
  {
    title: 'No sign-up.',
    text: 'LuchoAI never asks for an email address, a password or a phone number.',
  },
  {
    title: 'Saved on this device.',
    text:
      'Your team profile and plans stay in this browser. LuchoAI has no server of its ' +
      'own to send them to, so the people who make it never see them.',
  },
  {
    title: 'Sent only to get an answer.',
    text:
      'When you ask a question or make a plan, your question and team profile go straight to ' +
      'the AI company you chose, so it can reply.',
  },
  {
    title: 'No children’s names.',
    text:
      'LuchoAI saves one team: its usual age, size and what you want to work on. It has no ' +
      'place for a child’s name, photo or any detail about an individual child.',
  },
  {
    title: 'No ads, no tracking.',
    text: 'LuchoAI has no adverts, no analytics and no cookies.',
  },
  {
    title: 'Delete it any time.',
    text: 'The button at the bottom of this page deletes everything LuchoAI saved here.',
  },
];

/** What LuchoAI keeps in this browser. Only builds with the free trial keep a count of it. */
export function savedItems(freeTrial: boolean): SavedItem[] {
  const items: SavedItem[] = [
    {
      icon: 'star',
      title: 'Your team profile',
      text:
        'An optional team name, the usual age and number of players, the team’s level, how ' +
        'much you have coached, session length, the kit you have and what you want to work ' +
        'on. LuchoAI uses it to fit advice and plans to your team.',
      keys: [STORAGE_KEYS.TEAM_PROFILE],
    },
    {
      icon: 'robot',
      title: 'Your AI company and key',
      text:
        'The AI company and model that were picked, and the AI key, so LuchoAI can ask that ' +
        'AI your questions.' +
        (freeTrial ? ' “Try it free” saves no key.' : ''),
      keys: [STORAGE_KEYS.PROVIDER_CONFIG, STORAGE_KEYS.API_KEY],
    },
    {
      icon: 'clipboard',
      title: 'Saved training plans',
      text: `Up to ${MAX_SAVED_PLANS} plans you chose to keep.`,
      keys: [STORAGE_KEYS.SAVED_PLANS],
    },
  ];
  if (freeTrial) {
    items.push({
      icon: 'stopwatch',
      title: 'Free tries used',
      text:
        `How many of the ${FREE_QUESTION_LIMIT} free questions and ${FREE_PLAN_LIMIT} free ` +
        'plans have been used here. It is just a number, kept so the free trial stays fair.',
      keys: [STORAGE_KEYS.FREE_QUESTIONS_USED, STORAGE_KEYS.FREE_PLANS_USED],
    });
  }
  return items;
}

export const NOT_SAVED: PrivacyPoint[] = [
  {
    title: 'Chats with the coach are not saved.',
    text: 'They disappear when you leave or reload the coach page.',
  },
  {
    title: 'Anyone using this browser can see what is saved.',
    text: 'On a shared computer, delete it when you finish.',
  },
];

export const SENT: PrivacyPoint[] = [
  {
    title: 'When you ask the coach a question:',
    text: 'your question, the recent messages in the chat and your team profile.',
  },
  {
    title: 'When you make a training plan:',
    text: 'your team profile.',
  },
];

// The fields buildSystemPrompt and buildTrainingPlanPrompt put in front of the AI.
export const PROFILE_SENT =
  'Your team profile here means the team name if you gave one, the usual age and number of ' +
  'players, the team’s level, your coaching experience, session length, kit and goals.';

export const NEVER_SENT = 'your saved plans.';

/**
 * Where each AI company explains what it does with what it receives. Keyed by provider, so adding
 * a provider fails to compile until the privacy page says where its questions go.
 */
export const AI_COMPANY_POLICIES: Record<AIProvider, CompanyPolicy> = {
  anthropic: {
    href: 'https://www.anthropic.com/legal/privacy',
    linkText: 'Anthropic privacy policy',
  },
  openai: {
    href: 'https://openai.com/policies/privacy-policy/',
    linkText: 'OpenAI privacy policy',
  },
  gemini: {
    href: 'https://ai.google.dev/gemini-api/terms',
    linkText: 'Gemini API terms',
  },
  huggingface: {
    href: 'https://huggingface.co/docs/inference-providers/security',
    linkText: 'Hugging Face data security',
    note:
      'Hugging Face passes each question to a partner company that runs the AI model, and ' +
      'that company’s rules apply too.',
  },
};

export const FREE_TRIAL_NOTE =
  '“Try it free” uses Google Gemini with LuchoAI’s own key, so free questions and plans go ' +
  'to Google.';

export const COMPANY_RULES =
  'Each company has its own rules about how long it keeps what it receives, whether its staff ' +
  'can read it and whether it uses it to improve its AI. With your own key, the rules of the ' +
  'account that key came from apply, so check that company’s privacy policy and account ' +
  'settings.';

export const GITHUB_PRIVACY_URL =
  'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

export const PROJECT_ISSUES_URL = 'https://github.com/ale-sanchez-g/luchoAI/issues';

export const CONTROLS: PrivacyPoint[] = [
  {
    title: 'See it.',
    text:
      'Your team profile is on the Team page and your saved plans are on the Training page.',
  },
  {
    title: 'Change it.',
    text: 'Edit your team on the Team page at any time.',
  },
  {
    title: 'Delete some of it.',
    text:
      'Remove a saved plan on the Training page, or tap “Switch” on the coach page to ' +
      'remove the AI key.',
  },
  {
    title: 'Delete all of it.',
    text:
      'Use the button at the bottom of this page, or clear this website’s data in your ' +
      'browser settings.',
  },
  {
    title: 'What an AI company already has.',
    text:
      'LuchoAI can’t delete it, because LuchoAI never had it. If you used your own key, ask ' +
      'that company through the account the key came from.',
  },
];

export function parentPoints(freeTrial: boolean): PrivacyPoint[] {
  return [
    {
      title: 'Making an AI key.',
      text:
        'It comes from an account with an AI company. The account holder chooses which ' +
        'company gets the questions and can set a spending limit.',
    },
    ...(freeTrial
      ? [
          {
            title: '“Try it free” needs no account.',
            text:
              `It sends up to ${FREE_QUESTION_LIMIT} questions and ${FREE_PLAN_LIMIT} plans to ` +
              'Google with LuchoAI’s own key. To choose the company yourself, add your own key ' +
              'instead.',
          },
        ]
      : []),
    {
      title: 'Keep children’s details out of the chat.',
      text:
        'Do not type a child’s name, health details or family situation into the coach. ' +
        'Describe the situation without names, such as “a nine-year-old who goes quiet after ' +
        'mistakes”.',
    },
    {
      title: 'LuchoAI is not a safeguarding service.',
      text:
        'Nobody at LuchoAI reads your chats and LuchoAI alerts no one. If you are worried ' +
        'about a child, follow your club’s safeguarding procedure and speak to its welfare ' +
        'officer.',
    },
  ];
}
