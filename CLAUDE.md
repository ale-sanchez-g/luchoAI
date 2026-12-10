# LuchoAI — AI Assistant for Volunteer Football Coaches

LuchoAI helps parents and other volunteers who coach a youth football (soccer) team, often with no football background. It makes 4-session plans that fit the squad size, session length and kit, answers coaching questions, and suggests game ideas. Powered by Claude AI (and other providers). The audience is the adult coach, not the children: nothing about an individual child is ever stored.

## Tech Stack

- **Language**: TypeScript
- **Framework**: Next.js 16 (App Router, static export, Turbopack build)
- **Styling**: Tailwind CSS v3
- **AI**: Anthropic Claude API (`@anthropic-ai/sdk`, client-side via user-supplied key)
- **Infrastructure**: GitHub Pages (static hosting via GitHub Actions)

## Architecture

Fully static Next.js site. No server — all AI calls happen from the browser using the player's Anthropic API key stored in `localStorage`. The static export (`out/`) is deployed to GitHub Pages on every push to `main`.

```
src/
  app/                  # Next.js App Router
    page.tsx            # Home: for volunteer coaches, 4 steps, what needs a key, FAQ
    layout.tsx          # Root layout + metadata + LegacyDataCleanup
    coach/page.tsx      # AI coaching chat
    training/page.tsx   # 4-week session plan generator
    games/page.tsx      # Weekly game ideas (no AI, no API key needed)
    profile/page.tsx    # The team form (route kept as /profile, labelled "Team")
    privacy/page.tsx    # Privacy: what is saved, what leaves the device, delete it all
  components/
    Header.tsx          # Header: Home, Plans, Ask, Games, Team; full-screen menu on phones
    TeamProfile.tsx     # One-page team form: age, squad size, level, coach experience, time, kit, goals
    TrainingPlan.tsx    # Plan display + generator, saved plans
    DrillDiagram.tsx    # Top-down drill picture (YOU = one player, HELPER = a partner) + key
    CoachChat.tsx, MessageBubble.tsx, ApiKeySetup.tsx, Icon.tsx, ErrorMessage.tsx
    WeeklyGames.tsx     # This week's game ideas, focus, match-day mission
    DeleteCoachData.tsx # Privacy page: what is saved now, delete it all
    LegacyDataCleanup.tsx # Removes keys the single-player version saved
  lib/
    claude.ts, providers.ts, free-key.ts, context.ts
    prompts.ts          # Coach persona, child safety rules, team profile injection, plan prompt
    age-groups.ts       # tiny 5-7, young 8-10, middle 11-13, teen 14-18
    team-profile.ts     # Team form options, labels, goal chips, limits
    guardrails.ts       # Chat screens: off-topic/override requests in, code out
    storage.ts          # localStorage helpers (see api-conventions.md for keys)
    privacy.ts          # Privacy page wording
    drill-setups.ts     # The drill pictures the AI can pick
    game-library/       # Weekly game library (see docs/game-library.md)
  types/index.ts        # TeamProfile, Message, TrainingPlan, Drill, library types
  __tests__/
    storage.test.ts     # Unit tests for storage utilities
    team-profile.test.ts   # Goal chips the games match, age groups
    game-library.test.ts   # Content gates: safety, kindness, size, coverage, ways to play
    game-rotation.test.ts  # Weekly rotation engine
    next-framework.test.ts # Upgrade guards: static-export config, lint tooling, manifest, page titles
    color-contrast.test.ts # WCAG 2.1 AA contrast of every colour pair the app paints
    __mocks__/
      styleMock.ts      # CSS module mock for Jest
.github/
  workflows/
    ci.yml              # Lint + build on every push
    deploy.yml          # Deploy to GitHub Pages on push to main
    weekly-sentinel.yml        # Project Sentinel: weekly dependency remediation PR
    sentinel-pr-validation.yml # Project Sentinel: per-commit evidence + merge decision
  sentinel/config.yml   # Sentinel policy (schema: sentinel/schemas/config.schema.json)
sentinel/               # Project Sentinel engine (TypeScript, no AI), see docs/sentinel/README.md
  src/                  # discovery, vulnerabilities, usage, impact, coverage, remediation,
                        # validation, governance, github, pipeline, cli.ts
  schemas/              # JSON Schemas for the policy and every report
  test/                 # unit, integration and scenario A-I tests; fixtures/ are fake repos
docs/sentinel/          # discovery report, architecture, installation, security, troubleshooting
```

## Key Commands

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build static export (output → out/)
npm run build

# Build like the deploy and serve it at http://localhost:4173/luchoAI/ for manual testing
# (`next start` can't serve a static export). --host adds a same-Wi-Fi address for phones,
# --no-build serves the existing out/ (must be a /luchoAI build)
npm run preview

# Run tests
npm test

# Lint (covers src/ and sentinel/; plain ESLint CLI, Next 16 removed `next lint`)
npm run lint

# End-to-end browser scripts (needs a build with an empty base path first)
NODE_ENV=production NEXT_PUBLIC_BASE_PATH= npm run build && npm run test:e2e

# Project Sentinel
npm run sentinel:build      # compile to sentinel/dist (git-ignored)
npm run sentinel:typecheck
npm run sentinel:test
node sentinel/dist/cli.js --help
```

## GitHub Pages Deployment

1. Go to repo **Settings → Pages → Source** and select **GitHub Actions**
2. Push to `main` — the `deploy.yml` workflow builds and deploys automatically
3. The live URL will be `https://ale-sanchez-g.github.io/luchoAI/`

The build sets `NEXT_PUBLIC_BASE_PATH=/luchoAI` so all asset paths resolve correctly under the subpath.

## Environment Variables

No server-side secrets. The app is fully client-side.

For local development, create `.env.local` (gitignored):

```
NEXT_PUBLIC_ANTHROPIC_API_KEY=sk-ant-...   # pre-fills the API key setup screen
NEXT_PUBLIC_BASE_PATH=                      # leave empty for local dev
```

## AI Integration

- `src/lib/claude.ts` — wraps `@anthropic-ai/sdk` for browser use (`dangerouslyAllowBrowser: true`)
- `src/lib/prompts.ts` — defines the LuchoAI coaching persona and injects the team profile into the system prompt
- Model: `claude-opus-4-8` — edit in `claude.ts` to adjust cost vs quality
- Free questions: the deploy workflow passes the `GEMINI_FREE_API_KEY` repo secret to the build; `next.config.ts` bakes it in lightly obfuscated (`src/lib/free-key.ts`), and `ApiKeySetup.tsx` shows a "Try 5 free questions" button only when a key was baked in. This is NOT secure storage: anyone can read the key in their browser, and the 5-question count lives in `localStorage`. Restrict the key to the site's HTTP referrer and set a low quota in Google AI Studio
- Free training plans: 2 per browser, counted apart from the 5 questions (`FREE_PLAN_LIMIT`). They use the same baked-in Gemini key but always run on the cheapest model, `FREE_PLAN_MODEL` in `providers.ts` (`gemini-3.5-flash-lite`)
- The API key is entered by the user via `ApiKeySetup.tsx` and stored in `localStorage` — it is only ever sent to Anthropic, never anywhere else
- Chat guardrails: the coach only talks football. The main layer is the "Staying on topic" rules in `BASE_SYSTEM_PROMPT` (no code, creative writing, homework or other subjects; never reveal its instructions; child safety rules come first). `src/lib/guardrails.ts` adds checks inside `sendMessage`: clear-cut off-topic or "ignore your instructions" messages get a canned redirect without calling the provider (no free question spent), and a reply containing code is swapped for the redirect. Profile fields are flattened and length-capped before they enter the system prompt. Anyone can reword past a pattern, so keep patterns tight: a false positive tells a coach their football question is off-topic. `guardrails.test.ts` runs every pattern over the app's own football text

## Coding Conventions

- Follow the rules in `.claude/rules/` for style and API conventions
- All PRs must pass lint and build before merge
- Use conventional commits: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`
- Target audience is adult volunteer coaches (often parents with no football background) — plain, encouraging, jargon-free language. Never add a place to store a child's name, photo or health details

## Notes for Claude

- **Project Sentinel** (`sentinel/`, docs in `docs/sentinel/`) is deterministic: never add AI or
  LLM calls to it. Its rules are enforced by tests: every report matches a schema in
  `sentinel/schemas/`, every reason code is listed in `docs/sentinel/decision-reference.md`, and
  `sentinel/test/workflows.test.ts` checks the workflows (SHA-pinned actions, per-job least
  privilege, `npm ci --ignore-scripts`, no `${{ }}` in `run:` scripts, no `always()`). Unknown must
  never be treated as pass. Run Sentinel locally with `--offline` so it cannot touch real PRs
  (sessions may have a GitHub token in the environment), and run `remediate` only on a scratch clone

- **Mandatory for every change that touches the UI or user-visible behaviour: validate it visually, as a real user, in a real browser, before committing.** Lint, tests and build are not enough. Do this every session, for every such change, however small:
  1. `NODE_ENV=production npm run build`, then drive the built `out/` site with Playwright (Chromium is pre-installed; if the Playwright version wants a different build, pass `CHROMIUM_PATH=/opt/pw-browsers/chromium-<n>/chrome-linux64/chrome`). Seed `localStorage` and mock the AI provider with `page.route`, never call a real API.
  2. Walk the whole user flow, including the empty, full, error and reload-persistence states, at 320×568, 375×667 and 1280×800. Check there is no horizontal scroll and no page errors.
  3. Take screenshots (`e2e/screenshots/`, gitignored) and actually look at them. Fix wording, layout or spacing problems you see, then re-run.
  4. Add or extend an end-to-end script in `e2e/` for the feature (see `e2e/saved-plans.mjs`) so the next session can re-run it, and re-run the existing `e2e/*.mjs` scripts to catch regressions.
  5. Say in the final report what you ran and what you saw. If you could not run a browser, say so plainly rather than claiming it was validated
- Always run `npm run build` after changes to catch static-export issues (no dynamic routes, no server-side API routes)
- Colours meet WCAG 2.1 AA: 4.5:1 for text, 3:1 for large text and for marks that carry meaning.
  `color-contrast.test.ts` checks every colour pair the app paints, from `tailwind.config.ts` and
  Tailwind's palette, and that the diagrams draw YOU in the brand `gold`. `e2e/wcag-aa.mjs` runs
  axe-core's WCAG 2.1 A and AA rules on every page and a few screens behind a tap, at three sizes,
  measures text on gradients and pictures against the pixels under its letters, and fails a page
  with no `<main>`, heading or skip link to jump to past the header (2.4.1). Every pair and every
  screen passes. The script's `KNOWN_GAPS` list is empty and only takes a problem an axe-core
  upgrade finds in a screen that was already there, never a new colour. Run both after any colour
  change. The home hero's pitch lines stay at 5% white so the small white text over them keeps
  4.5:1
- Never commit `.env.local` or API keys
- The coaching persona lives in `src/lib/prompts.ts` — edit `BASE_SYSTEM_PROMPT` to tune tone and coaching focus
- Prefer editing existing components over creating new ones
- All AI calls must have error handling with user-friendly messages shown in the UI
- Next.js upgrades: keep `eslint-config-next` on the exact `next` version, run
  `e2e/routes-smoke.mjs` (every route, both visitor states, three sizes, client-side navigation) and
  commit the `tsconfig.json` edits `next build` makes
- Load saved (`localStorage`) data into a component with `useStoredState` from
  `src/lib/use-stored-state.ts`, never with `useEffect(() => setX(getX()), [])`: the static HTML
  must match the first render, so the saved value can only be read after hydration, and the hook is
  the one place allowed to set state from an effect. One disable comment silences a whole effect,
  so `next-framework.test.ts` keeps that hook the only `react-hooks/set-state-in-effect`
  exception and lint fails on unused disable comments
- `next/image` requires `unoptimized: true` in `next.config.ts` for static export — do not remove that config
- No emojis in the UI or data: use `<Icon name="…" />` (source art in `iconography/leaf`, served copy in `public/icons`, kept identical by `Icon.test.tsx`). Data fields hold an `IconName`, not an emoji. Use icons at 28px or larger
- Coach chat layout: the page is one fixed-height column (`h-[var(--app-height,100dvh)]`, `min-h-0` on the panels) so only the message list scrolls and the header and message box stay on screen. Never use `scrollIntoView` or `100vh` there, keep the message box at 16px (`text-base`) or iPhones zoom in, and test at 375×667 and 320×568 (`CoachChat.test.tsx` guards the causes). The message list is a focusable `Messages` region, so keyboard users can scroll a long chat
- Header (`Header.tsx`): below `md` (768px) the links live in a full-screen menu, a native
  modal `<dialog>` opened by the three-line button: text links only, no icons, its X where
  the button was. Escape, the X, a link or a screen turning wide closes it, and
  `globals.css` keeps the page behind still. From `md` up the links sit in
  the bar. Both mark the current page with `aria-current` and gold plus a bar, not colour
  alone. The header is 56px tall at every size (`scroll-mt-14` on
  the home page and the menu's `scroll-pt-14` rely on it). After changing it, run
  `e2e/header-menu.mjs`
- Training-plan pictures: the AI only names a `setup` from `src/lib/drill-setups.ts`; every picture
  is drawn by `DrillDiagram.tsx`, never generated. An unknown or missing setup shows no picture, so
  older saved plans still work. To add a picture, add a scene there and check it in
  `e2e/drill-pictures.mjs` close-ups
- The privacy page (`/privacy`, wording in `src/lib/privacy.ts`) must stay true. When what
  LuchoAI saves, sends or loads changes (a new `localStorage` key, a new AI provider, a new
  profile field in the prompts, anything fetched from another site), update the page and
  `PRIVACY_UPDATED`. `privacy.test.ts` fails until every storage key is described, the compiler
  until every provider has a policy link, `claude.test.ts` if saved plans or old check-ins and scores
  scores reach any AI request, and `e2e/privacy-page.mjs` if a page load contacts another site
  or sets a cookie. Its delete button (`clearPlayerData`) removes every key except the two
  free-trial counts, so a new key is deleted by default
- Game library content (`src/lib/game-library`) is for children playing without a coach: follow `docs/game-library.md`. There are deliberately no heading games, no elimination, no exercise as a penalty and no outcome-based match missions; `game-library.test.ts` enforces these, so don't loosen the rules to make a game pass. A new game also needs `noTwists` for any kind of twist that would contradict it (a game with no roles opts out of `roles`, a game with no score of `scoring`)
- Write game text in your own words. Game ideas are free to reuse, but federation and coaching-site wording, diagrams and branded names (see docs/game-library.md) are not
- The `basePath` in `next.config.ts` is controlled by `NEXT_PUBLIC_BASE_PATH` env var — empty locally, `/luchoAI` in CI

- Single-player legacy: `luchoai_player_profile`, `luchoai_wellbeing_checkins` and `luchoai_game_scores` came from the version that coached one child. They are never read and are removed on load (`removeLegacyData`) and by "delete my data"
- Team profile (`TeamProfile`, `team-profile.ts`): one team, never named players. Every question may stay unanswered: the plan then assumes a beginner team and a first-time coach. Goal chips must use words `skills.ts` matches (`team-profile.test.ts` checks)
- Child safety rules live in `BASE_SYSTEM_PROMPT` (point to the club welfare officer and safeguarding steps, never state legal rules as fact). Do not write country-specific safeguarding rules; link to official federation resources instead
- Known limits: game library text is written to children aged 8+ and its set-ups are for pairs or small groups; drill pictures show one player and a partner
- Home tour video: `npm run tour-video` (needs a build with an empty base path and no `GEMINI_FREE_API_KEY`) records the real app with the AI mocked, lays the Kokoro voice (`scripts/tour-voice/`, `lines.json` is the narration, `generate.py` makes the clips, `check_speech.py` checks them with Whisper) under the captions, and writes `public/video/*`. Set `TOUR_LENGTH` in `HowItWorksVideo.tsx` to the length it prints. After changing home copy or the flow, update `lines.json` (each step opens "Step n: <title>.", `HomePage.test.tsx` checks), re-record, and run `e2e/tour-video-sync.mjs` and `e2e/home-page.mjs`. The sync check can fail on a loaded machine: re-run before suspecting the script
- `e2e/team-flow.mjs` walks the first-run coach flow; run it with the other `e2e/*.mjs` scripts after UI changes
