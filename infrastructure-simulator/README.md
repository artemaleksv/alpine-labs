# Infrastructure Simulator — Balancer

Dependency-free routing model for simulated server pools. Create a selector with `createBalancer(strategy)` and pass nodes with string `id`, nonnegative integer `connections`, integer `weight` (1–1000), and optional `online: false`. Returns a node ID or null when none are available. The caller maintains connection counts. Weighted routing uses consecutive slots, not smooth weighted round robin. Ties use input order. This is a simulation, not a production proxy.

Run `node --test infrastructure-simulator/index.test.mjs` from the repository root.

## Interactive dashboard

Open `infrastructure-simulator/index.html` through a local HTTP server (for example `python3 -m http.server` from the repository root). The browser dashboard simulates requests using the balancer model. Each successful route animates one sapphire packet from the load balancer to the selected server along the SVG network link. Routing state is updated immediately; the animation is decorative and is disabled when `prefers-reduced-motion` is enabled. A subsequent rerender cancels an in-flight animation. No external telemetry or requests are sent.

Run `node --test infrastructure-simulator/*.test.mjs` from the repository root to test the model and packet geometry.

## Traffic analytics

The dashboard records at most 48 simulated routing and completion actions in memory. Two accessible SVG charts show active connections and successful routes over the last ten recorded actions, with per-server cumulative route distribution. Counters update on routing, completion and reset; a routing-strategy change or offline toggle does not fabricate a request. These are action counts, not real requests per second or measured latency. Nothing is persisted or sent to a server.

Run `node --test infrastructure-simulator/*.test.mjs` from the repository root to test the routing model, packet geometry, and chart calculations. No build dependencies are required.

## Failure and recovery visualization

Take a server offline with its server-card button to simulate an outage; restore it with the same control. The topology dims offline links, renders dashed paths and displays a brief incident pulse (suppressed by the system reduced-motion preference). Cluster health indicates healthy, degraded, or unavailable, and a capped in-memory log retains the last 24 offline/recovered events. The log uses simulation sequence numbers rather than invented timestamps. The balancer excludes offline nodes from **new** routing requests. Existing simulated connections are retained until explicitly completed; this demo does not claim that in-flight traffic has been retried or migrated. Reset clears incidents and restores every server.

Run `node --test infrastructure-simulator/*.test.mjs` from the repository root. Incident model tests are in `incidents.test.mjs`.


### Per-server metrics
Each server card reports availability, active connections, cumulative routed and completed requests, share of routed requests, and configured routing weight. Completed requests equal routed minus active in this simulator. These are local action counts, not bandwidth, CPU utilization or measured latency.

## Deterministic chaos experiment

The `chaos.mjs` module runs an isolated, reproducible server-outage simulation. The browser dashboard exposes this experiment in a separate panel. It does not modify the routing simulation, operating-system services, production servers, or network traffic. It has no external dependencies, timers, or network access.

From the repository root, run:

```bash
node --input-type=module -e "import {simulateOutages} from './infrastructure-simulator/chaos.mjs'; const result = simulateOutages(['ZRH','FRA','AMS'], {seed:42, steps:100, failureProbability:0.1, recoverySteps:3}); console.log({availability:result.availability, availableSteps:result.availableSteps, events:result.samples.flatMap(s => s.events).length});"
```

`simulateOutages(serverIds, options)` accepts 1–256 unique, nonempty string IDs and these options:

| Option | Default | Valid range | Meaning |
| --- | --- | --- | --- |
| `seed` | `1` | Integer 0–4294967295 | Seed of the deterministic pseudo-random generator. |
| `steps` | `100` | Integer 1–10000 | Number of discrete simulation steps. |
| `failureProbability` | `0.1` | Number 0–1 | Per-step failure chance for each currently online server. |
| `recoverySteps` | `3` | Integer 1–10000 | Number of steps until a failed server returns. |

The returned `samples` array contains `{step, online, events}` for every step. Each event has an `id` and a type of `offline` or `recovered`. `availableSteps` counts steps when **at least one server** is online; `availability` is that count divided by `steps`. This is **simulated cluster availability**, not a real service-level indicator. Recovery happens at the configured step; a recovered server is not immediately sampled for another failure on that same step. Failures whose recovery falls beyond the simulation horizon remain unresolved in the output.

Run `node --test infrastructure-simulator/chaos.test.mjs` to verify deterministic behavior, boundary validation, availability accounting, and recovery semantics. To test all infrastructure modules, run `node --test infrastructure-simulator/*.test.mjs`.

### Browser experiment

Open the dashboard through the local HTTP server, set the seed, step count (1–500), failure chance (0–100%), and recovery steps (1–500), then select Run experiment. The panel reports cluster availability, a discrete online-node chart, and the latest 24 events. Repeat the same inputs to reproduce the result. The experiment uses a separate three-node pool (ZRH, FRA, AMS).


The infrastructure pull-request workflow runs the Node.js tests plus a Chromium smoke test at desktop and iPhone 13 emulated viewports. The browser test checks repeated experiments, forced failures, zero failures, bounded inputs and event history, routing-state isolation, horizontal overflow, and JavaScript errors. It uses Playwright solely as test tooling and does not deploy or contact any live service. To run locally with Node.js 24 and Google Chrome installed:

```sh
test_dir="$(mktemp -d)"
npm install --prefix "$test_dir" --no-save --no-package-lock --ignore-scripts playwright@1.62.1
NODE_PATH="$test_dir/node_modules" node infrastructure-simulator/browser-check.cjs
```
