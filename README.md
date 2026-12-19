# Alpine Labs

Small, runnable experiments in PostgreSQL replication, distributed systems, and developer tooling.

[**Try the demo →**](https://artemaleksv.github.io/alpine-labs/replica-observatory/)

## See replication lag build and recover

![A simulated Amsterdam replica stops replaying during a link outage, then catches up after the link is restored. Zurich and Frankfurt stay near their usual lag.](https://github.com/artemaleksv/alpine-labs/raw/refs/heads/main/assets/replica-outage.svg)

**[Replica Observatory](replica-observatory/README.md)** is an offline dashboard with one primary and three replicas. Switch to **Link outage**, watch Amsterdam fall behind, then switch back to **Steady** and watch it catch up. No database, accounts, dependencies, or network requests.

**Try it in under a minute:** [download the single HTML file](https://github.com/artemaleksv/alpine-labs/raw/refs/heads/main/replica-observatory/index.html) (save the file if the browser shows its source), then open it locally. Or clone this repository and open `replica-observatory/index.html`.

## Interactive experiments

| Experiment | Purpose |
| --- | --- |
| [Replica Observatory](replica-observatory/) | Explore replication lag and recovery in an offline simulation. |
| [WAL Inspector](wal-inspector/) | Compare PostgreSQL LSNs with exact 64-bit arithmetic, inspect logical WAL segments, and export JSON. |
| [Infrastructure Simulator](infrastructure-simulator/) | Explore routing, traffic analytics, server outages, and reproducible chaos experiments. |

To run the workspace locally, start a static HTTP server from the repository root:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ in a browser. The HTTP server is needed for browser ES modules; no application backend or database is required.

See the [infrastructure simulator documentation](infrastructure-simulator/README.md) for experiment parameters and browser regression checks.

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
node --test wal-inspector/segments.test.mjs
node --test infrastructure-simulator/*.test.mjs
```

Alpine Labs is a personal engineering workspace, separate from the Montreux Alpine production site.
