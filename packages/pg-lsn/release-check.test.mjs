import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { shouldPublish } from '../replica-model/release-check.mjs';

const manifest = { name: '@artemaleksv/pg-lsn', version: '0.1.0' };

test('PG LSN skips existing releases and allows new versions', () => {
  const lookup = (name) => {
    assert.equal(name, manifest.name);
    return '["0.1.0"]';
  };
  assert.equal(shouldPublish(manifest, lookup, 'pg-lsn'), false);
  assert.equal(shouldPublish({ ...manifest, version: '0.2.0' }, lookup, 'pg-lsn'), true);
});

test('release targets cannot use the other package manifest or an unknown name', () => {
  const lookup = () => assert.fail('registry must not be queried');
  assert.throws(() => shouldPublish(manifest, lookup), /Invalid/);
  assert.throws(() => shouldPublish({ ...manifest, name: '@artemaleksv/replica-model' }, lookup, 'pg-lsn'), /Invalid/);
  assert.throws(() => shouldPublish(manifest, lookup, '../pg-lsn'), /Invalid/);
});

test('PG LSN registry errors fail closed', () => {
  assert.throws(() => shouldPublish(manifest, () => { throw new Error('offline'); }, 'pg-lsn'), /offline/);
  assert.throws(() => shouldPublish(manifest, () => '["latest"]', 'pg-lsn'), /invalid version list/);
});

test('PG LSN CLI reads its own manifest and queries the correct package', { skip: process.platform === 'win32' }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pg-lsn-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const replica = join(dir, 'replica-model');
  const pg = join(dir, 'pg-lsn');
  mkdirSync(replica);
  mkdirSync(pg);
  const script = join(replica, 'release-check.mjs');
  copyFileSync(new URL('../replica-model/release-check.mjs', import.meta.url), script);
  writeFileSync(join(pg, 'package.json'), JSON.stringify(manifest));
  writeFileSync(join(replica, 'package.json'), JSON.stringify({ name: '@artemaleksv/replica-model', version: '9.9.9' }));
  writeFileSync(join(dir, 'npm'), `#!/usr/bin/env node
const expected = ['view', '@artemaleksv/pg-lsn', 'versions', '--json', '--prefer-online', '--registry', 'https://npm.pkg.github.com'];
if (JSON.stringify(process.argv.slice(2)) !== JSON.stringify(expected)) process.exit(9);
process.stdout.write(process.env.MOCK_NPM_RESPONSE);
`, { mode: 0o700 });
  const invoke = (target, response) => spawnSync(process.execPath, [script, target], {
    encoding: 'utf8', timeout: 10000,
    env: { ...process.env, PATH: dir + delimiter + process.env.PATH, MOCK_NPM_RESPONSE: response },
  });
  for (const [response, expected] of [['["0.1.0"]', 'publish=false\n'], ['["0.0.9"]', 'publish=true\n']]) {
    const run = invoke('pg-lsn', response);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, expected);
  }
  const invalid = invoke('../pg-lsn', '["0.1.0"]');
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, '');
});
