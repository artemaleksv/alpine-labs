# Infrastructure Simulator — Balancer

Dependency-free routing model for simulated server pools. Create a selector with `createBalancer(strategy)` and pass nodes with string `id`, nonnegative integer `connections`, integer `weight` (1–1000), and optional `online: false`. Returns a node ID or null when none are available. The caller maintains connection counts. Weighted routing uses consecutive slots, not smooth weighted round robin. Ties use input order. This is a simulation, not a production proxy.

Run `node --test infrastructure-simulator/index.test.mjs` from the repository root.
