// Deterministic, isolated outage experiment; no timers or network access.
export function simulateOutages(ids, {seed = 1, steps = 100, failureProbability = 0.1, recoverySteps = 3} = {}) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 256 || ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) throw new RangeError('Invalid server IDs');
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isInteger(steps) || steps < 1 || steps > 10000 || !Number.isFinite(failureProbability) || failureProbability < 0 || failureProbability > 1 || !Number.isInteger(recoverySteps) || recoverySteps < 1 || recoverySteps > 10000) throw new RangeError('Invalid experiment configuration');
  let state = seed;
  const random = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  const offline = new Map();
  const samples = [];
  let availableSteps = 0;
  for (let step = 1; step <= steps; step++) {
    const events = [];
    for (const id of ids) {
      if (offline.has(id)) {
        if (offline.get(id) === step) { offline.delete(id); events.push({id, type: 'recovered'}); }
      } else if (random() < failureProbability) {
        offline.set(id, step + recoverySteps);
        events.push({id, type: 'offline'});
      }
    }
    const online = ids.length - offline.size;
    if (online > 0) availableSteps++;
    samples.push({step, online, events});
  }
  return {samples, availableSteps, availability: availableSteps / steps};
}
