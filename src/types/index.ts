import type { DrillSetup } from '@/lib/drill-setups';

export type AIProvider = 'anthropic' | 'openai' | 'gemini' | 'huggingface';

export interface AIProviderConfig {
  provider: AIProvider;
  model: string;
  apiKey: string;
  /** Uses the site's shared key for a few free questions; apiKey is empty. */
  free?: boolean;
}

export type CoachExperience = 'first-time' | 'some' | 'experienced';

export type EquipmentId = 'cones' | 'bibs' | 'ball-each' | 'small-goals' | 'big-goals';

/** The squad a volunteer coach runs. One team, never named players: no child data is stored. */
export interface TeamProfile {
  /** Optional label the coach picks, like "Tigers U9". */
  teamName: string;
  /** The usual age of the players. */
  age: number;
  squadSize: number;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  coachExperience: CoachExperience;
  /** How long one training session runs, in minutes. */
  sessionMinutes: number;
  equipment: EquipmentId[];
  /** What the coach wants the team to work on. */
  goals: string[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface Drill {
  name: string;
  duration: number;
  description: string;
  coachingPoints: string[];
  /** Which picture to show. Kept loose because it comes from the AI: check with isDrillSetup. */
  setup?: DrillSetup | string;
}

export interface TrainingSession {
  id: string;
  title: string;
  duration: number;
  focus: string;
  drills: Drill[];
  notes: string;
}

export interface TrainingPlan {
  weeklyGoal: string;
  sessions: TrainingSession[];
  generatedAt: Date;
}

export interface SavedPlan {
  id: string;
  savedAt: string;
  plan: TrainingPlan;
}

export type SkillLevel = TeamProfile['skillLevel'];

export type SkillArea =
  | 'first-touch'
  | 'passing'
  | 'dribbling'
  | 'taking-on'
  | 'defending-1v1'
  | 'finishing'
  | 'goalkeeping'
  | 'movement'
  | 'team-defending'
  | 'transitions'
  | 'vision'
  | 'creativity'
  | 'athleticism'
  | 'teamwork';

// players and ages are inclusive [min, max] pairs. A game with players [1, 4] works alone
// and with up to three friends.
export interface LibraryGame {
  id: string;
  name: string;
  skill: SkillArea;
  also?: SkillArea[];
  players: [number, number];
  ages: [number, number];
  level: SkillLevel;
  minutes: number;
  noTwists?: TwistKind[];
  setup: string;
  howToPlay: string;
  focus: string;
  easier: string;
  harder: string;
}

export type TwistKind =
  | 'pace'
  | 'streak'
  | 'space'
  | 'foot'
  | 'touches'
  | 'attention'
  | 'call'
  | 'talk'
  | 'players'
  | 'target'
  | 'scoring'
  | 'handicap'
  | 'roles'
  | 'rules'
  | 'mindset';

export interface GameTwist {
  id: string;
  name: string;
  kind: TwistKind;
  rule: string;
  skills: SkillArea[] | 'all';
  minPlayers: number;
  level: SkillLevel;
  minAge?: number;
  except?: string[];
}

export interface MatchMission {
  id: string;
  title: string;
  mission: string;
  why: string;
  afterMatch: string;
  skill: SkillArea;
  ages: [number, number];
}

export type PlaySlot = 'solo' | 'friend' | 'team' | 'wildcard';

export type PickReason = 'goal' | 'new';

export type FocusSource = 'goals' | 'rotation';

export interface WeeklyPick {
  slot: PlaySlot;
  game: LibraryGame;
  twist: GameTwist | null;
  reason: PickReason;
}

export interface WeeklyPlan {
  week: number;
  startsOn: Date;
  focus: SkillArea;
  focusSource: FocusSource;
  picks: WeeklyPick[];
  mission: MatchMission | null;
}
