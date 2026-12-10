import assert from 'node:assert/strict';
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
