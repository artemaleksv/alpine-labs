import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { shouldPublish } from './release-check.mjs';

const manifest = { name: '@artemaleksv/replica-model', version: '0.1.0' };

test('skips an already published version in a list or scalar response', () => {
  for (const response of ['["0.1.0", "0.2.0"]', '"0.1.0"']) {
    assert.equal(shouldPublish(manifest, (name) => {
      assert.equal(name, manifest.name);
      return response;
    }), false);
  }
});

test('permits an unpublished version of an existing package', () => {
  assert.equal(shouldPublish({ ...manifest, version: '0.2.0' }, () => '["0.1.0"]'), true);
});

test('registry errors propagate instead of permitting publication', () => {
  assert.throws(() => shouldPublish(manifest, () => { throw new Error('registry unavailable'); }), /registry unavailable/);
});

test('rejects malformed or empty registry responses', () => {
  for (const response of ['', 'null', '{}', '[]', '[1]', '[""]']) {
    assert.throws(() => shouldPublish(manifest, () => response));
  }
});

test('rejects unexpected package names before querying the registry', () => {
  assert.throws(() => shouldPublish({ ...manifest, name: 'other' }, () => assert.fail('unexpected lookup')), /Invalid/);
});

test('rejects invalid version strings before deciding to publish', () => {
  for (const version of ['latest', '0.01.0', '1.0.0-01', '1.0.0\n', ' 1.0.0', 'v1.0.0']) {
    assert.throws(() => shouldPublish({ ...manifest, version }, () => assert.fail('unexpected lookup')), /Invalid/);
    assert.throws(() => shouldPublish(manifest, () => JSON.stringify([version])), /invalid version list/);
  }
  assert.equal(shouldPublish({ ...manifest, version: '1.0.0-rc.1' }, () => '["1.0.0-rc.1"]'), false);
});

test('CLI emits only a valid release output and fails closed on npm errors', { skip: process.platform === 'win32' }, (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'replica-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'release-check.mjs');
  copyFileSync(new URL('./release-check.mjs', import.meta.url), script);
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest));
  const npm = `#!/usr/bin/env node
const expected = ['view', '@artemaleksv/replica-model', 'versions', '--json', '--prefer-online', '--registry', 'https://npm.pkg.github.com'];
if (JSON.stringify(process.argv.slice(2)) !== JSON.stringify(expected)) process.exit(9);
if (process.env.MOCK_NPM_FAIL === '1') process.exit(1);
process.stdout.write(process.env.MOCK_NPM_RESPONSE);
`;
  writeFileSync(join(dir, 'npm'), npm, { mode: 0o700 });
  const invoke = (response, fail = false) => spawnSync(process.execPath, [script], {
    encoding: 'utf8', timeout: 10000,
    env: { ...process.env, PATH: dir + delimiter + process.env.PATH,
      MOCK_NPM_RESPONSE: response, MOCK_NPM_FAIL: fail ? '1' : '0' },
  });
  for (const [response, expected] of [['["0.1.0"]', 'publish=false\n'], ['["0.0.9"]', 'publish=true\n']]) {
    const run = invoke(response);
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, expected);
  }
  for (const run of [invoke('["latest"]'), invoke('', true)]) {
    assert.equal(run.status, 1);
    assert.equal(run.stdout, '');
  }
});
