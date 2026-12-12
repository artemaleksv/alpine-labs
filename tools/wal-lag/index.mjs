import { parseLsn, formatLsn, diffLsn } from '../../packages/pg-lsn/index.js';

const usage = 'Usage: node tools/wal-lag/index.mjs --json\n       node tools/wal-lag/index.mjs <primary-lsn> <replay-lsn> [--max-bytes <integer>]\n       node tools/wal-lag/index.mjs <primary-lsn> --replica <name=lsn> [--replica <name=lsn> ...] [--max-bytes <integer>]';
import { readSync } from 'node:fs';
const args = process.argv.slice(2);

const MAX_JSON_INPUT_BYTES = 1024 * 1024;

function readBoundedJson() {
  const chunks = [];
  const buffer = Buffer.allocUnsafe(64 * 1024);
  let total = 0;
  while (true) {
    const count = readSync(0, buffer, 0, Math.min(buffer.length, MAX_JSON_INPUT_BYTES + 1 - total), null);
    if (count === 0) break;
    total += count;
    if (total > MAX_JSON_INPUT_BYTES) throw new Error('JSON input exceeds the 1 MiB limit.');
    chunks.push(Buffer.from(buffer.subarray(0, count)));
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, total));
}

function jsonArgs() {
  const input = JSON.parse(readBoundedJson());
  if (!input || typeof input !== 'object' || Array.isArray(input) || typeof input.primary !== 'string' || !Array.isArray(input.replicas) || input.replicas.length === 0) throw new Error('Expected primary and a nonempty replicas array.');
  const options = [input.primary];
  for (const sample of input.replicas) {
    if (!sample || typeof sample.name !== 'string' || typeof sample.lsn !== 'string' || sample.name.includes('=')) throw new Error('Expected replica name and lsn strings.');
    options.push('--replica', `${sample.name}=${sample.lsn}`);
  }
  if (input.maxBytes !== undefined) {
    if (typeof input.maxBytes !== 'string') throw new Error('maxBytes must be a decimal string.');
    options.push('--max-bytes', input.maxBytes);
  }
  return options;
}

function parseLimit(text) {
  if (!/^[0-9]{1,20}(?![\s\S])/.test(text) || BigInt(text) > (1n << 64n) - 1n) {
    throw new Error('--max-bytes must be an unsigned 64-bit decimal integer.');
  }
  return BigInt(text);
}

function measure(primary, replayText, limit) {
  const replay = parseLsn(replayText);
  const lag = diffLsn(primary, replay);
  if (lag < 0n) throw new Error('Replay position is ahead of the primary; check the samples and WAL stream.');
  return {
    replay: formatLsn(replay),
    lagBytes: lag.toString(),
    status: limit === null ? 'measured' : lag > limit ? 'exceeded' : 'within-limit',
  };
}

function single([primaryText, replayText, flag, limitText], count) {
  if (count !== 2 && (count !== 4 || flag !== '--max-bytes')) throw new Error(usage);
  const primary = parseLsn(primaryText);
  const limit = count === 4 ? parseLimit(limitText) : null;
  const { replay, lagBytes, status } = measure(primary, replayText, limit);
  return { primary: formatLsn(primary), replay, lagBytes, maxBytes: limit?.toString() ?? null, status };
}

function multiple([primaryText, ...options]) {
  const primary = parseLsn(primaryText);
  const samples = new Map();
  let limit = null;
  for (let i = 0; i < options.length; i += 2) {
    const [flag, value] = options.slice(i, i + 2);
    if (value === undefined) throw new Error(usage);
    if (flag === '--max-bytes' && limit === null && i === options.length - 2) {
      limit = parseLimit(value);
    } else if (flag === '--replica') {
      const match = /^([A-Za-z0-9][A-Za-z0-9_.-]{0,63})=(.+)(?![\s\S])/.exec(value);
      if (!match) throw new Error('Expected --replica name=lsn (name: 1–64 ASCII letters, digits, dots, underscores or hyphens; starts with a letter or digit).');
      const [, name, lsn] = match;
      if (samples.has(name)) throw new Error('Duplicate replica name.');
      samples.set(name, lsn);
    } else {
      throw new Error(usage);
    }
  }
  const replicas = Array.from(samples, ([name, lsn]) => ({ name, ...measure(primary, lsn, limit) }));
  replicas.sort((a, b) => {
    const left = BigInt(a.lagBytes), right = BigInt(b.lagBytes);
    return left > right ? -1 : left < right ? 1 : 0;
  });
  const exceededCount = replicas.filter((replica) => replica.status === 'exceeded').length;
  return {
    primary: formatLsn(primary),
    maxBytes: limit?.toString() ?? null,
    status: limit === null ? 'measured' : exceededCount ? 'exceeded' : 'within-limit',
    exceededCount,
    replicas,
  };
}

if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  try {
    const result = args.length === 1 && args[0] === '--json' ? multiple(jsonArgs()) : args[1] === '--replica' ? multiple(args) : single(args, args.length);
    console.log(JSON.stringify(result));
    process.exitCode = result.status === 'exceeded' ? 1 : 0;
  } catch (error) {
    console.error(`wal-lag: ${error.message}`);
    process.exitCode = 2;
  }
}
