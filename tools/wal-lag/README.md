# WAL Lag

A dependency-free Node.js CLI for measuring the byte distance between two PostgreSQL WAL positions. It reuses the repository's PG LSN library and requires Node.js 20 or newer. It runs locally without a database connection or credentials.

## Usage

From the repository root:

```sh
node tools/wal-lag/index.mjs 1/0 0/FFFFFFFF --max-bytes 1
```

```json
{"primary":"1/0","replay":"0/FFFFFFFF","lagBytes":"1","maxBytes":"1","status":"within-limit"}
```

The optional threshold is an unsigned decimal integer of up to 20 digits and at most 2^64 - 1. JSON byte counts are decimal strings so consumers do not lose precision. The threshold is inclusive.

Exit codes: 0 for a successful measurement within the threshold (or no threshold); 1 for a valid measurement exceeding the threshold; 2 for invalid inputs, with a diagnostic on stderr and no JSON on stdout.

Use positions from the same WAL stream and comparable samples. The CLI cannot verify timelines or sample freshness. A replay position ahead of the primary is rejected rather than silently treated as zero lag. This measures bytes, not elapsed time, and is not a live monitoring service.

## Tests

```sh
node --test tools/wal-lag/index.test.mjs
```

Tests cover the 64-bit range, WAL word boundaries, threshold exit codes and invalid input.
