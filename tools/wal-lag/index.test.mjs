import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const cli = fileURLToPath(new URL('./index.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', timeout: 10000 });

function result(args, status) {
  const child = run(...args);
  assert.equal(child.status, status, child.stderr);
  assert.equal(child.stderr, '');
  return JSON.parse(child.stdout);
}

test('reports exact bytes across the WAL word boundary', () => {
  assert.deepEqual(result(['1/0', '0/ffffffff'], 0), {
    primary: '1/0', replay: '0/FFFFFFFF', lagBytes: '1', maxBytes: null, status: 'measured',
  });
});

test('preserves the entire unsigned 64-bit range', () => {
  assert.equal(result(['FFFFFFFF/FFFFFFFF', '0/0'], 0).lagBytes, '18446744073709551615');
});

test('threshold is inclusive and uses a distinct alert exit code', () => {
  assert.equal(result(['1/0', '0/FFFFFFFF', '--max-bytes', '1'], 0).status, 'within-limit');
  assert.equal(result(['1/0', '0/FFFFFFFF', '--max-bytes', '0'], 1).status, 'exceeded');
  assert.equal(result(['1/0', '1/0', '--max-bytes', '0'], 0).lagBytes, '0');
});

test('rejects invalid samples and reversed positions without JSON output', () => {
  for (const args of [['0/0', '1/0'], ['bad', '0/0'], ['1/0'], ['1/0', '0/0', '--other', '1'], ['1/0', '0/0', '--max-bytes', '-1'], ['1/0', '0/0', '--max-bytes', '1.5'], ['1/0', '0/0', '--max-bytes', '1\n'], ['1/0', '0/0', '--max-bytes', '18446744073709551616']]) {
    const child = run(...args);
    assert.equal(child.status, 2);
    assert.equal(child.stdout, '');
    assert.match(child.stderr, /^wal-lag:/);
  }
});

test('help is successful and does not emit a measurement', () => {
  const child = run('--help');
  assert.equal(child.status, 0);
  assert.match(child.stdout, /^Usage:/);
  assert.equal(child.stderr, '');
});
