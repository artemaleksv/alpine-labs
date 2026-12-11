import { parseLsn, formatLsn, diffLsn } from '../../packages/pg-lsn/index.js';

const usage = 'Usage: node tools/wal-lag/index.mjs <primary-lsn> <replay-lsn> [--max-bytes <integer>]';
const args = process.argv.slice(2);

function measure([primaryText, replayText, flag, limitText], count) {
  if (count !== 2 && (count !== 4 || flag !== '--max-bytes')) {
    throw new Error(usage);
  }
  const primary = parseLsn(primaryText);
  const replay = parseLsn(replayText);
  const lag = diffLsn(primary, replay);
  if (lag < 0n) throw new Error('Replay position is ahead of the primary; check the samples and WAL stream.');
  let limit = null;
  if (count === 4) {
    if (!/^[0-9]{1,20}(?![\s\S])/.test(limitText) || BigInt(limitText) > (1n << 64n) - 1n) {
      throw new Error('--max-bytes must be an unsigned 64-bit decimal integer.');
    }
    limit = BigInt(limitText);
  }
  const exceeded = limit !== null && lag > limit;
  return {
    primary: formatLsn(primary),
    replay: formatLsn(replay),
    lagBytes: lag.toString(),
    maxBytes: limit?.toString() ?? null,
    status: limit === null ? 'measured' : exceeded ? 'exceeded' : 'within-limit',
  };
}

if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  try {
    const result = measure(args, args.length);
    console.log(JSON.stringify(result));
    process.exitCode = result.status === 'exceeded' ? 1 : 0;
  } catch (error) {
    console.error(`wal-lag: ${error.message}`);
    process.exitCode = 2;
  }
}
