# Replica Model

Run the Replica Observatory's deterministic simulation in Node.js without loading the browser dashboard. It models writes and asynchronous replay across three replicas. No database connection or runtime dependency is required.

## Install

Add the scoped registry to your project's `.npmrc`:

```ini
@artemaleksv:registry=https://npm.pkg.github.com
```

Authenticate with a token permitted to read the package, then run:

```sh
npm install @artemaleksv/replica-model
```

## Simulate an outage

```js
import { createSimulation, setScenario, stepSimulation } from '@artemaleksv/replica-model';

const simulation = createSimulation(81);
setScenario(simulation, 'outage');

for (let tick = 0; tick < 24; tick++) {
  stepSimulation(simulation);
}

console.log(simulation.replicas.map(({ id, lag }) => ({ id, lagMs: lag })));
```

`stepSimulation` advances the state by `STEP_MS` (500 ms) and mutates it in place. `setScenario` accepts `steady`, `surge`, `jitter`, or `outage`. The same seed and scenario changes reproduce the same run.

The browser dashboard remains the model's source of truth; the package build extracts it without requiring a DOM.

## Development tests

From the repository root, run:

```sh
npm --prefix packages/replica-model test
```

This builds the package and tests its public exports, state parity with the browser model across four seeds, outage recovery, and independent simulation state. No external dependencies or database are needed.

## Publishing

The release workflow checks the authenticated GitHub Packages version list before publishing the tested tarball. Existing versions are skipped, including on manual reruns. Registry lookup errors stop the workflow rather than allowing a publish. This guard assumes the package already exists; a new registry package requires a separate initial release.

To test the release decision without contacting the registry:

```sh
node --test packages/replica-model/release-check.test.mjs
```
