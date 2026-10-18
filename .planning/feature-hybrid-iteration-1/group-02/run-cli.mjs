import { spawnSync } from 'node:child_process';
import { deepStrictEqual, strictEqual } from 'node:assert';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const root = process.cwd();
const phase = process.argv[2];
if (!['baseline', 'ticket-02', 'final'].includes(phase)) throw new Error('Expected evidence phase');
const evidence = resolve('.planning/feature-hybrid-iteration-1/group-02');
const temporaryRoot = mkdtempSync(join(tmpdir(), 'nutrition-group-02-'));
const header = 'Data;Posiłek;Nazwa;Kalorie;Białko (g);Węglowodany (g);Tłuszcz (g);Błonnik (g)';
const valid = '20.01.2026;Śniadanie;Decimal meal;450,5;15,2;65,8;12,3;8,1';
const zero = '20.01.2026;Obiad;Zero meal;0;0;0;0;';
const cases = {
  valid: `${header}\n${valid}\n${zero}`,
  absent: `${header}\n13.01.2026;Obiad;Other week;500;30;50;20;10`,
  'missing-header':
    'Data;Posiłek;Nazwa;Białko (g);Węglowodany (g);Tłuszcz (g)\n20.01.2026;Obiad;Missing calories;30;50;20',
  malformed: `${header}\n20.01.2026;Obiad;Bad meal;450kcal;30;50;20;10`,
  'fully-rejected-selection': `${header}\n13.01.2026;Obiad;Other week;500;30;50;20;10\n20.01.2026;Obiad;Bad meal;BAD;30;50;20;10`,
  mixed: `${header}\n${valid}\n${zero}\n20.01.2026;Obiad;Bad meal;BAD;30;50;20;10`,
};
const implementation = Object.fromEntries(
  [
    'src/nutrition/import-cli.ts',
    'src/nutrition/fitatu-parser.ts',
    'src/nutrition/nutrition-repository.ts',
    'src/types/nutrition-types.ts',
  ].map((file) => [file, createHash('sha256').update(readFileSync(file)).digest('hex')])
);
const results = {
  phase,
  root,
  temporaryRoot,
  revision: spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim(),
  implementation,
  cases: [],
};
for (const [name, csv] of Object.entries(cases)) {
  const cwd = join(temporaryRoot, name);
  mkdirSync(join(cwd, 'data/nutrition/logs'), { recursive: true });
  const fixture = join(cwd, 'input.csv');
  writeFileSync(fixture, csv);
  const output = join(cwd, 'data/nutrition/logs/2026-01-19_nutrition.json');
  const seed = '{"source":"previous synthetic intake","totalMeals":7}\n';
  writeFileSync(output, seed);
  const args = [
    resolve('node_modules/tsx/dist/cli.mjs'),
    resolve('src/nutrition/import-cli.ts'),
    '--file',
    fixture,
    '--date',
    '2026-01-20',
  ];
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    timeout: 10_000,
    env: { ...process.env, NODE_ENV: 'development', VITEST: 'false' },
  });
  const after = existsSync(output) ? readFileSync(output, 'utf8') : null;
  results.cases.push({
    name,
    cwd,
    executable: process.execPath,
    args,
    fixtureCsv: csv,
    fixtureSha256: createHash('sha256').update(csv).digest('hex'),
    expected: ['valid', 'mixed'].includes(name)
      ? 'exit 0; two meals; calories 450.5; zero preserved'
      : 'exit 1; previous bytes preserved',
    status: result.status,
    error: result.error?.message,
    stdout: result.stdout,
    stderr: result.stderr,
    before: seed,
    after,
    isPreserved: after === seed,
    beforeSha256: createHash('sha256').update(seed).digest('hex'),
    afterSha256: after === null ? null : createHash('sha256').update(after).digest('hex'),
  });
}
writeFileSync(join(evidence, `${phase}-cli.json`), JSON.stringify(results, null, 2));
console.log(
  JSON.stringify(
    results.cases.map(({ name, status, isPreserved }) => ({ name, status, isPreserved })),
    null,
    2
  )
);
if (phase === 'final') {
  const expectedStored = JSON.parse(
    readFileSync('tests/fixtures/nutrition/validation/expected-valid.json', 'utf8')
  );
  for (const scenario of results.cases) {
    const isSuccess = ['valid', 'mixed'].includes(scenario.name);
    strictEqual(scenario.status, isSuccess ? 0 : 1, scenario.name);
    if (isSuccess) {
      const stored = JSON.parse(scenario.after);
      delete stored.importedAt;
      deepStrictEqual(stored, expectedStored, scenario.name);
    } else {
      strictEqual(scenario.after, scenario.before, scenario.name);
    }
  }
  console.log('All final CLI outcomes and persisted content verified.');
}
