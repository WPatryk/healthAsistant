import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { strictEqual, deepStrictEqual } from 'node:assert';

const phase = process.argv[2];
if (!['baseline', 'ticket-03', 'final'].includes(phase)) throw new Error('Expected evidence phase');
const root = process.cwd();
const evidence = resolve('.planning/feature-hybrid-iteration-1/group-03');
const temporaryRoot = mkdtempSync(join(tmpdir(), 'coach-group-03-'));
cpSync(resolve('src'), join(temporaryRoot, 'src'), { recursive: true });
cpSync(resolve('package.json'), join(temporaryRoot, 'package.json'));
symlinkSync(resolve('node_modules'), join(temporaryRoot, 'node_modules'), 'junction');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const dates = [
  '2026-10-19',
  '2026-10-20',
  '2026-10-21',
  '2026-10-22',
  '2026-10-23',
  '2026-10-24',
  '2026-10-25',
];
const card =
  '<div class="activity workout bike"><h6 class="newActivityUItitle">Long Bike</h6><div class="keyStats"><div class="duration"><span class="value">1h 30min</span></div><div class="distance"><span class="value">40km</span></div><div class="tss"><span class="value">70</span></div></div><div class="userPreferredFields"><span class="description">Keep it easy</span><span class="coachComments">Steady cadence</span><span class="totalTimePlanned">1h 30min</span><span class="distancePlanned">40km</span><span class="tssPlanned">70</span></div></div>';
const cases = ['valid', 'rest', 'missing', 'unreadable', 'wrong-week'];
const pages = Object.fromEntries(
  cases.map((name) => [
    name,
    '<!doctype html><html><head><style>.dayContainer{min-height:40px}.calendars{min-height:300px}</style></head><body><div class="calendars">' +
      dates
        .map((date, index) => {
          if (name === 'missing' && index === 2) return '';
          const actualDate = name === 'wrong-week' ? date.replace('2026-10', '2026-11') : date;
          return `<div class="dayContainer" data-date="${actualDate}">${name === 'unreadable' && index === 2 ? '' : `<div class="activities">${name !== 'rest' && index === 0 ? card : ''}</div>`}</div>`;
        })
        .join('') +
      '</div></body></html>',
  ])
);
let scenario;
const requests = [];
const server = createServer((request, response) => {
  requests.push({ scenario, method: request.method, url: request.url });
  response.writeHead(200, { 'Content-Type': 'text/html' });
  response.end(pages[scenario]);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const address = `http://127.0.0.1:${server.address().port}`;
const output = join(temporaryRoot, 'data/training/plans/trainer-plan-2026-10-19.json');
mkdirSync(join(temporaryRoot, 'data/training/plans'), { recursive: true });
const seed =
  '{"source":"previous synthetic plan","workouts":[{"date":"2026-10-19","description":"Keep me"}]}\n';
const results = {
  phase,
  root,
  temporaryRoot,
  revision: spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim(),
  implementation: Object.fromEntries(
    [
      'src/scrapers/pages/CalendarPage.ts',
      'src/scrapers/trainingpeaks-scraper.ts',
      'src/utils/date-helpers.ts',
      'src/intervals/sync/import-and-sync.ts',
    ].map((file) => [file, hash(readFileSync(file))])
  ),
  cases: [],
};
try {
  for (scenario of cases) {
    writeFileSync(output, seed);
    writeFileSync(join(evidence, `fixture-${scenario}.html`), pages[scenario]);
    const isFailure = !['valid', 'rest'].includes(scenario);
    const entry = isFailure
      ? 'src/intervals/sync/import-and-sync.ts'
      : 'src/scrapers/trainingpeaks-scraper.ts';
    const args = [
      resolve('node_modules/tsx/dist/cli.mjs'),
      join(temporaryRoot, entry),
      ...(isFailure ? ['--date', dates[0]] : [dates[0]]),
    ];
    const result = await new Promise((done, reject) => {
      const child = spawn(process.execPath, args, {
        cwd: temporaryRoot,
        env: {
          ...process.env,
          TRAININGPEAKS_USERNAME: 'fixture-user',
          TRAININGPEAKS_PASSWORD: 'fixture-password',
          TRAININGPEAKS_BASE_URL: address,
          TRAININGPEAKS_CALENDAR_URL: address + '/calendar',
          NODE_ENV: 'development',
        },
        windowsHide: true,
      });
      let stdout = '',
        stderr = '';
      child.stdout.on('data', (data) => {
        stdout += data;
      });
      child.stderr.on('data', (data) => {
        stderr += data;
      });
      child.on('error', reject);
      child.on('close', (status) => done({ status, stdout, stderr }));
    });
    const after = readFileSync(output, 'utf8');
    results.cases.push({
      name: scenario,
      cwd: temporaryRoot,
      executable: process.execPath,
      args,
      fixtureSha256: hash(pages[scenario]),
      expected: isFailure
        ? 'exit 1; old bytes preserved; sync step never starts'
        : scenario === 'rest'
          ? 'exit 0; zero workouts'
          : 'exit 0; exactly one Bike workout; 90 minutes after ticket 16',
      ...result,
      before: seed,
      after,
      beforeSha256: hash(seed),
      afterSha256: hash(after),
      isPreserved: after === seed,
    });
    console.log(
      scenario,
      result.status,
      'preserved:',
      after === seed,
      'workouts:',
      JSON.parse(after).workouts.length
    );
  }
} finally {
  server.close();
  results.requests = requests;
  writeFileSync(join(evidence, `${phase}-cli.json`), JSON.stringify(results, null, 2));
}
if (phase !== 'baseline') {
  for (const result of results.cases) {
    if (['valid', 'rest'].includes(result.name)) {
      strictEqual(result.status, 0);
      const plan = JSON.parse(result.after);
      strictEqual(plan.workouts.length, result.name === 'rest' ? 0 : 1);
      if (result.name === 'valid') {
        strictEqual(plan.workouts[0].discipline, 'Bike');
        strictEqual(plan.workouts[0].description, 'Long Bike\nKeep it easy');
        if (phase === 'final') strictEqual(plan.workouts[0].duration_minutes, 90);
      }
    } else {
      strictEqual(result.status, 1);
      strictEqual(result.isPreserved, true);
      strictEqual(result.stdout.includes('Step 2: Syncing'), false);
    }
  }
  deepStrictEqual(
    requests.filter(({ method }) => method !== 'GET'),
    []
  );
}
