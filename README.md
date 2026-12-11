# Alpine Labs

Small, runnable experiments in PostgreSQL replication, distributed systems, and developer tooling.

[**Try the demo →**](https://artemaleksv.github.io/alpine-labs/replica-observatory/)

## See replication lag build and recover

![A simulated Amsterdam replica stops replaying during a link outage, then catches up after the link is restored. Zurich and Frankfurt stay near their usual lag.](https://github.com/artemaleksv/alpine-labs/raw/refs/heads/main/assets/replica-outage.svg)

**[Replica Observatory](replica-observatory/README.md)** is an offline dashboard with one primary and three replicas. Switch to **Link outage**, watch Amsterdam fall behind, then switch back to **Steady** and watch it catch up. No database, accounts, dependencies, or network requests.

**Try it in under a minute:** [download the single HTML file](https://github.com/artemaleksv/alpine-labs/raw/refs/heads/main/replica-observatory/index.html) (save the file if the browser shows its source), then open it locally. Or clone this repository and open `replica-observatory/index.html`.

## Packages

| Package | What it does |
| --- | --- |
| [`@artemaleksv/replica-model`](https://github.com/artemaleksv/alpine-labs/pkgs/npm/replica-model) | Run the same deterministic simulation from Node.js. |
| [`@artemaleksv/pg-lsn`](https://github.com/artemaleksv/alpine-labs/pkgs/npm/pg-lsn) | Parse, compare, and subtract PostgreSQL WAL positions without losing 64-bit precision. |

## Developer tools

**[WAL Lag](tools/wal-lag/README.md)** is a local command-line tool for exact PostgreSQL replication byte lag measurements and threshold checks.

## Run the tests

```sh
node --test replica-observatory/model.test.cjs
npm --prefix packages/pg-lsn test
node --test tools/wal-lag/index.test.mjs
```

Alpine Labs is a personal engineering workspace, separate from the Montreux Alpine production site.
