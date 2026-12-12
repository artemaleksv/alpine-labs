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

test('multiple replicas are ranked by exact lag, preserving input order for ties', () => {
  const data = result(['FFFFFFFF/FFFFFFFF', '--replica', 'near=FFFFFFFF/FFFFFFFE', '--replica', 'far=0/0', '--replica', 'next=0/1', '--replica', 'tie=0/0'], 0);
  assert.equal(data.status, 'measured');
  assert.equal(data.maxBytes, null);
  assert.equal(data.exceededCount, 0);
  assert.deepEqual(data.replicas.map(({ name, lagBytes }) => [name, lagBytes]), [
    ['far', '18446744073709551615'], ['tie', '18446744073709551615'], ['next', '18446744073709551614'], ['near', '1'],
  ]);
});

test('multiple replicas use the inclusive threshold and aggregate exit status', () => {
  const args = ['1/0', '--replica', 'zrh=1/0', '--replica', 'fra=0/FFFFFFFE', '--replica', 'ams=0/FFFFFFFF'];
  const data = result([...args, '--max-bytes', '1'], 1);
  assert.equal(data.exceededCount, 1);
  assert.deepEqual(data.replicas.map(({ name, status }) => [name, status]), [
    ['fra', 'exceeded'], ['ams', 'within-limit'], ['zrh', 'within-limit'],
  ]);
  assert.equal(result([...args, '--max-bytes', '2'], 0).status, 'within-limit');
});

test('invalid replica sets fail atomically without partial measurements', () => {
  for (const options of [
    ['--replica'], ['--replica', '=0/0'], ['--replica', 'bad name=0/0'],
    ['--replica', 'a=1/0', '--replica', 'a=0/0'], ['--replica', 'a=1/1'],
    ['--replica', 'a=1/0', '--replica', 'b=bad'], ['--replica', 'a=0/0', '--max-bytes', '-1'],
    ['--replica', 'a=0/0', '--max-bytes', '1', '--replica', 'b=0/0'],
    ['--replica', 'a=0/0', '--max-bytes', '1', '--max-bytes', '2'],
  ]) {
    const child = run('1/0', ...options);
    assert.equal(child.status, 2);
    assert.equal(child.stdout, '');
    assert.match(child.stderr, /^wal-lag:/);
  }
});

 test('JSON stdin supports exact thresholds and rejects numeric byte limits', () => {
  const input = { primary: '1/0', replicas: [{name: 'fra', lsn: '0/FFFFFFFF'}], maxBytes: '0' };
  const runJson = (value) => spawnSync(process.execPath, [cli, '--json'], {input: JSON.stringify(value), encoding: 'utf8', timeout: 10000});
  const valid = runJson(input);
  assert.equal(valid.status, 1);
  assert.equal(JSON.parse(valid.stdout).replicas[0].lagBytes, '1');
  for (const invalid of [{...input, maxBytes: 0}, {...input, replicas: []}, {...input, replicas: [{name:'a=b', lsn:'0/0'}]}]) {
    const child = runJson(invalid);
    assert.equal(child.status, 2);
    assert.equal(child.stdout, '');
  }
});


test('accepts JSON stdin at the 1 MiB byte limit', () => {
  const sample = JSON.stringify({ primary: '1/0', replicas: [{ name: 'fra', lsn: '0/FFFFFFFF' }] });
  const limit = 1024 * 1024;
  const child = spawnSync(process.execPath, [cli, '--json'], {
    input: sample + ' '.repeat(limit - Buffer.byteLength(sample)), encoding: 'utf8', timeout: 10000,
  });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(JSON.parse(child.stdout).replicas[0].lagBytes, '1');
});

test('rejects JSON stdin larger than 1 MiB before parsing', () => {
  const sample = JSON.stringify({ primary: '1/0', replicas: [{ name: 'fra', lsn: '0/FFFFFFFF' }] });
  const limit = 1024 * 1024;
  for (const input of [
    sample + ' '.repeat(limit + 1 - Buffer.byteLength(sample)),
    sample + ' '.repeat(limit - Buffer.byteLength(sample)) + 'é',
  ]) {
    const child = spawnSync(process.execPath, [cli, '--json'], { input, encoding: 'utf8', timeout: 10000 });
    assert.equal(child.status, 2, child.stderr);
    assert.equal(child.stdout, '');
    assert.match(child.stderr, /1 MiB limit/);
  }
});

test('rejects malformed UTF-8 JSON without partial output', () => {
  const child = spawnSync(process.execPath, [cli, '--json'], {
    input: Buffer.from([0xff]), encoding: 'utf8', timeout: 10000,
  });
  assert.equal(child.status, 2);
  assert.equal(child.stdout, '');
  assert.match(child.stderr, /^wal-lag:/);
});
