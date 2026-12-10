// Takes a numbered screenshot of every page and every step of the coach journey, at three sizes,
// into e2e/screenshots/review/<size>/ with an index.html to flick through them. The AI is mocked.
// Needs a build with an empty base path: NODE_ENV=production NEXT_PUBLIC_BASE_PATH= npm run build
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT = path.resolve('out');
const ROOT = path.resolve('e2e/screenshots/review');
fs.rmSync(ROOT, { recursive: true, force: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = [url, `${url}.html`, path.join(url, 'index.html')]
    .map((c) => path.join(OUT, c))
    .find((f) => f.startsWith(OUT) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!file) { res.writeHead(404, { 'content-type': 'text/html' }); res.end(fs.readFileSync(path.join(OUT, '404.html'))); return; }
  const size = fs.statSync(file).size;
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range ?? '');
  const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
  if (range) {
    const start = Number(range[1] || 0);
    const end = Number(range[2] || size - 1);
    res.writeHead(206, { 'content-type': type, 'accept-ranges': 'bytes',
      'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': size });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;

const PLAN = {
  weeklyGoal: 'Help every child pass and move with confidence',
  sessions: [1, 2, 3, 4].map((week) => ({
    id: `session-${week}`, title: `Passing in pairs, part ${week}`, duration: 45, focus: 'Passing',
    notes: 'Watch for children standing still and swap partners.',
    drills: [
      { name: 'Gates', duration: 15, setup: 'gates',
        description: 'Six pairs, each with two cones as a gate. Pass through the gate.',
        coachingPoints: ['Say: soft foot, aim for the gate'] },
      { name: 'Wall passing', duration: 15, setup: 'wall',
        description: 'Pass against a wall and control the rebound.',
        coachingPoints: ['Use the inside of the foot'] },
    ],
  })),
};
const reply = (text) => ({
  status: 200,
  headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
  body: JSON.stringify({ id: 'msg_r', type: 'message', role: 'assistant', model: 'claude-opus-4-8',
    content: [{ type: 'text', text }], stop_reason: 'end_turn', stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 } }),
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const index = [];
for (const [name, width, height] of [['phone-320', 320, 568], ['phone-375', 375, 667], ['desktop-1280', 1280, 800]]) {
  const dir = path.join(ROOT, name);
  fs.mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width, height } });
  await context.route(/^https:\/\/(?!localhost)/, (r) =>
    r.request().url().startsWith('https://api.anthropic.com/') ? r.fallback() : r.abort());
  const page = await context.newPage();
  let mode = 'ok';
  await page.route('https://api.anthropic.com/**', (route) => {
    if (mode === 'error') return route.fulfill({ status: 401, headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    const body = route.request().postData() ?? '';
    return route.fulfill(reply(body.includes('4-session training block') ? JSON.stringify(PLAN)
      : 'Start with pairs: everyone has a ball. Keep the rules to two sentences and let them play.'));
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let n = 0;
  const shot = async (label, full = true) => {
    n += 1;
    const file = `${String(n).padStart(2, '0')}-${label}.png`;
    await page.screenshot({ path: path.join(dir, file), fullPage: full });
    index.push({ size: name, file: `${name}/${file}`, label });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    if (wide) console.log(`FAIL ${name} ${label}: horizontal scroll`);
  };
  const go = async (p) => { await page.goto(`${base}${p}`, { waitUntil: 'networkidle' }); };
  const menu = async () => {
    if (width >= 768) return;
    await page.getByRole('button', { name: /menu/i }).first().click();
    await page.waitForTimeout(400);
  };

  // First visit, no AI key: every page.
  await go('/'); await shot('home-first-visit');
  await page.locator('video, button:has-text("Play")').first().scrollIntoViewIfNeeded().catch(() => {});
  await shot('home-top', false);
  await page.getByRole('button', { name: /Play|tour|watch/i }).first().click().catch(() => {});
  await page.waitForTimeout(6000);
  await shot('home-tour-playing', false);
  await go('/'); await menu(); if (width < 768) await shot('menu-open', false);
  await go('/coach/'); await shot('ask-needs-key');
  await go('/training/'); await shot('plans-needs-key');
  await go('/profile/'); await shot('team-needs-key');
  await go('/games/'); await shot('games-no-team-no-key');
  await go('/privacy/'); await shot('privacy-empty');
  await page.goto(`${base}/nowhere/`); await shot('not-found');

  // Switch on the assistant.
  await go('/profile/');
  await page.getByLabel('AI key').fill('sk-ant-e2e-key');
  await shot('key-typed', false);
  await page.getByRole('button', { name: /Start training/ }).click();
  await page.getByRole('heading', { level: 1, name: 'Tell us about your team' }).waitFor();
  await shot('team-form-empty');
  await page.getByRole('button', { name: 'Save my team' }).click();
  await shot('team-form-error');
  await page.getByLabel(/Team name/).fill('Tigers');
  await page.getByLabel('Usual age').fill('9');
  await page.getByLabel('Players').fill('12');
  await page.getByText('Cones or markers').click();
  await page.getByText('Passing', { exact: true }).click();
  await shot('team-form-filled');
  await page.getByRole('button', { name: 'Save my team' }).click();
  await page.getByRole('navigation', { name: 'Next steps' }).waitFor();
  await shot('team-saved');

  // Plan.
  await go('/training/'); await shot('plans-ready-to-make');
  await page.getByRole('button', { name: 'Make my plan' }).click();
  await page.getByText('Week 4', { exact: true }).waitFor();
  await shot('plan-made');
  await page.getByRole('button', { name: /^Save/ }).first().click().catch(() => {});
  await page.waitForTimeout(300);
  await shot('plan-saved');
  mode = 'error';
  await go('/training/');
  await page.getByRole('button', { name: /Make my plan|Make a new plan/ }).first().click().catch(() => {});
  await page.waitForTimeout(2500);
  await shot('plan-error');
  mode = 'ok';

  // Coach chat.
  await go('/coach/'); await shot('ask-empty', false);
  const box = page.getByRole('textbox', { name: 'Message to your coach' });
  await box.fill('How do I get a noisy group to listen?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.getByText('Start with pairs').waitFor();
  await shot('ask-answer', false);
  await box.fill('Write me a python script');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.waitForTimeout(600);
  await shot('ask-off-topic-redirect', false);
  mode = 'error';
  await box.fill('What should we do at the next session?');
  await page.getByRole('button', { name: 'Send message' }).click();
  await page.waitForTimeout(2500);
  await shot('ask-error', false);
  mode = 'ok';

  // Games, privacy, delete.
  await go('/games/'); await shot('games-with-team');
  await go('/privacy/'); await shot('privacy-with-data');
  await page.getByRole('button', { name: 'Delete my LuchoAI data' }).click();
  await shot('privacy-delete-confirm');
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await page.getByRole('status').filter({ hasText: 'has been deleted' }).waitFor();
  await shot('privacy-deleted');
  await go('/profile/'); await shot('after-delete-back-to-key');
  if (errors.length) console.log(`FAIL ${name} page errors: ${errors.join('; ')}`);
  await context.close();
}
await browser.close();
server.close();

const html = ['<!doctype html><meta charset="utf-8"><title>LuchoAI review screenshots</title>',
  '<style>body{font:14px sans-serif;margin:16px;background:#eee}h2{margin-top:32px}',
  '.row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-start}figure{margin:0;background:#fff;padding:6px}',
  'img{max-width:420px;display:block}.d img{max-width:760px}figcaption{padding:4px 0}</style>'];
for (const size of [...new Set(index.map((i) => i.size))]) {
  html.push(`<h2>${size}</h2><div class="row ${size.startsWith('desktop') ? 'd' : ''}">`);
  for (const i of index.filter((x) => x.size === size)) {
    html.push(`<figure><a href="${i.file}"><img loading="lazy" src="${i.file}"></a><figcaption>${i.file.split('/')[1]}</figcaption></figure>`);
  }
  html.push('</div>');
}
fs.writeFileSync(path.join(ROOT, 'index.html'), html.join('\n'));
console.log(`${index.length} screenshots in ${path.relative(process.cwd(), ROOT)}`);
