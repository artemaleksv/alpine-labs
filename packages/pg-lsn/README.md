# PG LSN

Work with [PostgreSQL WAL positions](https://www.postgresql.org/docs/current/datatype-pg-lsn.html) in Node.js without converting them to `Number`. The package does not connect to a database and has no runtime dependencies.

## Install

Map `@artemaleksv` to `https://npm.pkg.github.com` in your npm configuration, authenticate with an account allowed to read the package, and run `npm install @artemaleksv/pg-lsn`.

```js
import { compareLsn, diffLsn, formatLsn, parseLsn } from '@artemaleksv/pg-lsn';

const primary = parseLsn('200000/1');
const replica = parseLsn('200000/0');

compareLsn(primary, replica); // 1
diffLsn(primary, replica);    // 1n
formatLsn(primary);           // '200000/1'
```

`diffLsn(left, right)` returns a signed byte difference. Compare positions from the same WAL stream; this package does not track PostgreSQL timelines or calculate elapsed replication time. Convert a returned bigint to a decimal string before including it in JSON.

## Publishing

The release workflow reuses the Replica Model release guard with the explicit `pg-lsn` target. It skips versions already listed in the authenticated registry and stops on lookup errors. The package must already exist in the registry.

Run the release guard tests without network access:

```sh
node --test packages/replica-model/release-check.test.mjs packages/pg-lsn/release-check.test.mjs
```

## TypeScript contract

The CI compiles a strict NodeNext consumer against the installed tarball, checking exact exported types and rejected inputs. TypeScript is a test-only tool, not a runtime dependency. To run the check from the repository root with TypeScript 5.8.3 on your PATH:

```sh
out=$(mktemp -d)
bash packages/pg-lsn/check-package.sh "$out"
bash packages/pg-lsn/check-types.sh "$out"/*.tgz
```
