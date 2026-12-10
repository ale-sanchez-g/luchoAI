// Walks the first-run flow of a volunteer coach in a real browser, with the AI mocked:
// home page, AI key, team form, a 4-week plan for the squad, a coach question, game ideas,
// reload persistence and "delete everything". Takes screenshots into e2e/screenshots/.
// Needs a build with an empty base path: NODE_ENV=production NEXT_PUBLIC_BASE_PATH= npm run build
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT = path.resolve('out');
const SHOTS = path.resolve('e2e/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff2': 'font/woff2', '.md': 'text/markdown' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = [url, `${url}.html`, path.join(url, 'index.html')]
    .map((c) => path.join(OUT, c))
    .find((f) => f.startsWith(OUT) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!file) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

const VIEWPORTS = [[320, 568], [375, 667], [1280, 800]];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
let failed = false;
function check(ok, message) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`);
  if (!ok) failed = true;
}

const PLAN = {
  weeklyGoal: 'Help every child pass and move with confidence',
  sessions: [1, 2, 3, 4].map((week) => ({
    id: `session-${week}`,
    title: `Passing in pairs, part ${week}`,
    duration: 60,
    focus: 'Passing',
    notes: 'Watch for children standing still and swap partners.',
    drills: [
      {
        name: 'Gates',
        duration: 15,
        description: 'Six pairs, each with two cones as a gate. Pass through the gate.',
        coachingPoints: ['Say: soft foot, aim for the gate'],
        setup: 'gates',
      },
    ],
  })),
};

function anthropicReply(text) {
  return {
    status: 200,
    headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
    body: JSON.stringify({
      id: 'msg_e2e', type: 'message', role: 'assistant', model: 'claude-opus-4-8',
      content: [{ type: 'text', text }], stop_reason: 'end_turn', stop_sequence: null,
      usage: { input_tokens: 1, output_tokens: 1 },
    }),
  };
}

for (const [width, height] of VIEWPORTS) {
  const tag = `${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const outside = [];
  await context.route(/^https:\/\/(?!localhost)/, (route) => {
    const url = route.request().url();
    if (url.startsWith('https://api.anthropic.com/')) return route.fallback();
    outside.push(url);
    return route.abort();
  });
  const page = await context.newPage();
  const sent = [];
  await page.route('https://api.anthropic.com/**', (route) => {
    const body = route.request().postData() ?? '';
    sent.push(body);
    const wantsPlan = body.includes('4-session training block');
    return route.fulfill(anthropicReply(wantsPlan ? JSON.stringify(PLAN) : 'Start with pairs: everyone has a ball.'));
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const noHScroll = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

  // Home: speaks to the coach, no child-facing features left.
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1, name: /what to run at training/ }).waitFor();
  const homeText = await page.locator('main').innerText();
  check(!/Game IQ|Wellbeing|helpline|aged 8 to 18/.test(homeText), `${tag} home has no child-facing copy`);
  check(await noHScroll(), `${tag} home has no horizontal scroll`);
  await page.screenshot({ path: `${SHOTS}/team-home-${tag}.png`, fullPage: true });

  // The removed pages are gone.
  const gone = await fetch(`${base}/wellbeing/`);
  check(gone.status === 404, `${tag} /wellbeing/ no longer exists`);

  // AI key.
  await page.goto(`${base}/profile/`, { waitUntil: 'networkidle' });
  await page.getByLabel('AI key').fill('sk-ant-e2e-key');
  await page.getByRole('button', { name: /Start training/ }).click();

  // Team form: empty, error, then saved.
  await page.getByRole('heading', { level: 1, name: 'Tell us about your team' }).waitFor();
  await page.getByRole('button', { name: 'Save my team' }).click();
  check(await page.getByRole('alert').filter({ hasText: 'usual age' }).isVisible(), `${tag} an empty team form shows an error`);
  await page.screenshot({ path: `${SHOTS}/team-form-error-${tag}.png`, fullPage: true });
  await page.getByLabel(/Team name/).fill('Tigers');
  await page.getByLabel('Usual age').fill('9');
  await page.getByLabel('Players').fill('12');
  await page.getByText('Cones or markers').click();
  await page.getByText('Passing', { exact: true }).click();
  await page.getByRole('button', { name: 'Save my team' }).click();
  await page.getByRole('navigation', { name: 'Next steps' }).waitFor();
  check(await noHScroll(), `${tag} team form has no horizontal scroll`);
  await page.screenshot({ path: `${SHOTS}/team-saved-${tag}.png`, fullPage: true });

  // Plan for the squad.
  await page.goto(`${base}/training/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Make my plan' }).click();
  await page.getByText('Week 4').waitFor();
  const planRequest = sent.find((b) => b.includes('4-session training block')) ?? '';
  check(/12 players/.test(planRequest) && /cones or markers/i.test(planRequest),
    `${tag} the plan request carries squad size and kit`);
  check(!/Tigers/.test(planRequest) || /Team: Tigers/.test(planRequest), `${tag} team name only as a team label`);
  check(await noHScroll(), `${tag} plan has no horizontal scroll`);
  await page.screenshot({ path: `${SHOTS}/team-plan-${tag}.png`, fullPage: true });

  // Coach chat.
  await page.goto(`${base}/coach/`, { waitUntil: 'networkidle' });
  await page.getByText(/Tigers · 12 players, about 9/).waitFor();
  await page.getByRole('textbox', { name: 'Message to your coach' })
    .fill('What should I run for ten seven-year-olds?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByText('Start with pairs').waitFor();
  await page.screenshot({ path: `${SHOTS}/team-coach-${tag}.png` });

  // Game ideas follow the team's goals, and there is no Game IQ tab.
  await page.goto(`${base}/games/`, { waitUntil: 'networkidle' });
  await page.getByText('Picked from the goals you set for Tigers.').waitFor();
  check((await page.getByRole('tab').count()) === 0, `${tag} no Game IQ tabs`);
  check(await noHScroll(), `${tag} game ideas have no horizontal scroll`);
  await page.screenshot({ path: `${SHOTS}/team-games-${tag}.png`, fullPage: true });

  // Reload keeps the team; delete clears it.
  await page.goto(`${base}/profile/`, { waitUntil: 'networkidle' });
  await page.reload({ waitUntil: 'networkidle' });
  check((await page.getByLabel('Players').inputValue()) === '12', `${tag} the team survives a reload`);
  await page.goto(`${base}/privacy/`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Delete my LuchoAI data' }).click();
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await page.getByRole('status').filter({ hasText: 'has been deleted' }).waitFor();
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('luchoai_')));
  check(left.every((k) => k.startsWith('luchoai_free_')), `${tag} delete leaves only free-trial counts (${left})`);

  check(outside.length === 0, `${tag} nothing contacted another site ${outside.join(', ')}`);
  check(errors.length === 0, `${tag} no page errors ${errors.join('; ')}`);
  await context.close();
}
await browser.close();
server.close();
if (failed) process.exit(1);
console.log('All team flow checks passed');
