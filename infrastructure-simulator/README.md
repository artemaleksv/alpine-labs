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
