import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const registry = 'https://npm.pkg.github.com';
const versionPattern = /^(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const isVersion = (value) => typeof value === 'string' && value === value.trim() && versionPattern.test(value);

export function shouldPublish(manifest, lookup = (name) => execFileSync(
  'npm', ['view', name, 'versions', '--json', '--prefer-online', '--registry', registry],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
)) {
  const { name, version } = manifest;
  if (name !== '@artemaleksv/replica-model' || !isVersion(version)) {
    throw new Error('Invalid Replica Model manifest');
  }
  const result = JSON.parse(lookup(name));
  const versions = typeof result === 'string' ? [result] : result;
  if (!Array.isArray(versions) || versions.length === 0 ||
      versions.some((value) => !isVersion(value))) {
    throw new Error('Registry returned an invalid version list');
  }
  return !versions.includes(version);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
  console.log(`publish=${shouldPublish(manifest)}`);
}
