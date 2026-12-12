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

## Compare multiple replicas

```sh
node tools/wal-lag/index.mjs 1/0 --replica zrh=1/0 --replica fra=0/FFFFFFFE --replica ams=0/FFFFFFFF --max-bytes 1
```

Repeat `--replica name=lsn` for each sample. Names must be unique (case-sensitive), 1–64 ASCII letters, digits, dots, underscores or hyphens, starting with a letter or digit. Put the optional shared `--max-bytes` threshold last.

The JSON object contains the primary position, shared threshold, overall status, `exceededCount`, and a `replicas` array with each name, replay position, decimal byte lag and status. Results are ordered by descending exact byte lag; ties retain input order. Exit code 1 means at least one replica exceeded the threshold. With no threshold, status is `measured` and `exceededCount` is zero. Invalid samples reject the entire measurement with exit code 2, not partial results. The original single-replica output format is unchanged.

## Tests

```sh
node --test tools/wal-lag/index.test.mjs
```

Tests cover the 64-bit range, WAL word boundaries, threshold exit codes and invalid input.

## JSON input

Pipe a JSON object into `node tools/wal-lag/index.mjs --json`. Supply a primary LSN, a nonempty array of replica objects and optionally a decimal-string threshold.

```sh
printf '%s' '{"primary":"1/0","replicas":[{"name":"fra","lsn":"0/FFFFFFFF"}],"maxBytes":"1"}' | node tools/wal-lag/index.mjs --json
```

Output and exit codes match the multiple-replica mode. Numeric thresholds are rejected to avoid precision loss. The JSON input stream is capped at **1 MiB (1,048,576 UTF-8 bytes)**; larger payloads and malformed UTF-8 fail with exit code 2 and no JSON output. The limit is enforced while reading stdin, before parsing.
