# Replica Observatory

An offline, dependency-free simulator for asynchronous database replication. Built as the first Alpine Labs experiment.

Open `index.html` in a browser. No install, server, internet connection, or database required.

## Run an experiment

1. Start in **Steady** and watch all three replicas settle.
2. Select **Write surge** to exceed replica capacity, **Network jitter** to add variable delivery delay, or **Link outage** to isolate Amsterdam.
3. Switch back to **Steady** and watch replay queues drain. Use **Pause** to hold the simulation, then **Advance 5 s** to compare snapshots without resuming the clock. **Reset** replays from the same seed.

Use **Replay Amsterdam outage** for a repeatable example. It shows 10 seconds of steady traffic, 10 seconds of outage, and 25 seconds of recovery, then pauses at T+00:45. The replay works offline; add `?replay=amsterdam-outage` to the demo URL to open it directly.

## Model

The primary accepts writes in 500 ms batches. Each replica receives a copy with an independent delivery delay and replays commits in order, subject to its throughput limit. A link outage stops Amsterdam's replay without stopping primary writes. This is a simplified model; it does not emulate a particular database, networking stack, replication protocol, failover, or data loss.

- **Lag:** simulated age of the oldest unapplied write, not network round-trip latency.
- **Pending replay:** total outstanding writes across the replicas; a write pending on more than one replica is counted once per replica.
- **Primary rate:** writes generated per second, calculated from the latest half-second.
- **Peak lag:** maximum measured since reset.

## Test

Run `node --test model.test.cjs` from this directory. The tests execute the embedded model and exercise the pause, advance, reset, and replay controls.


### Historical sample inspection
Use the lag chart slider to inspect retained samples at 500 ms resolution. The cursor follows the latest sample by default; selecting a sample pins its simulation time until it leaves the rolling window, when the nearest retained sample is displayed. Follow latest restores live inspection. Reset and replay clear the selection. This does not rewind the simulation or change current topology and KPIs.
