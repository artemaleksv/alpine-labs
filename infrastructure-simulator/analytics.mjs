export const MAX_SAMPLES = 48;

export function createTrafficMetrics(serverIds, maxSamples = MAX_SAMPLES) {
  if (!Array.isArray(serverIds) || !serverIds.length || serverIds.some(id => typeof id !== 'string' || !id)) throw new RangeError('Server IDs required');
  if (new Set(serverIds).size !== serverIds.length) throw new RangeError('Server IDs must be unique');
  if (!Number.isSafeInteger(maxSamples) || maxSamples < 2 || maxSamples > 512) throw new RangeError('Invalid sample limit');
  let routed = 0;
  let completed = 0;
  let events = 0;
  const counts = new Map(serverIds.map(id => [id, 0]));
  let history = [];
  const snapshot = (nodes, nextRouted, nextCompleted, nextEvents) => {
    if (!Array.isArray(nodes) || nodes.length !== serverIds.length) throw new RangeError('Invalid nodes');
    const unique = new Set();
    let active = 0;
    for (const node of nodes) {
      if (!node || !counts.has(node.id) || unique.has(node.id) || !Number.isSafeInteger(node.connections) || node.connections < 0) throw new RangeError('Invalid node');
      unique.add(node.id);
      active += node.connections;
      if (!Number.isSafeInteger(active)) throw new RangeError('Active count exceeds safe integer range');
    }
    return Object.freeze({step: nextEvents, active, routed: nextRouted, completed: nextCompleted});
  };
  const commit = (nodes, nextRouted, nextCompleted, nextEvents, nextCounts) => {
    const sample = snapshot(nodes, nextRouted, nextCompleted, nextEvents);
    routed = nextRouted;
    completed = nextCompleted;
    events = nextEvents;
    if (nextCounts) {
      for (const [id, value] of nextCounts) counts.set(id, value);
    }
    history = [...history, sample].slice(-maxSamples);
    return sample;
  };
  const route = (id, nodes) => {
    if (!counts.has(id)) throw new RangeError('Unknown server');
    if (!Number.isSafeInteger(routed + 1) || !Number.isSafeInteger(events + 1) || !Number.isSafeInteger(counts.get(id) + 1)) throw new RangeError('Counter exceeds safe integer range');
    return commit(nodes, routed + 1, completed, events + 1, [[id, counts.get(id) + 1]]);
  };
  const complete = (count, nodes) => {
    if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid completion count');
    if (!Number.isSafeInteger(completed + count) || !Number.isSafeInteger(events + 1)) throw new RangeError('Counter exceeds safe integer range');
    return commit(nodes, routed, completed + count, events + 1);
  };
  const reset = (nodes) => {
    const sample = snapshot(nodes, 0, 0, 0);
    routed = 0;
    completed = 0;
    events = 0;
    for (const id of serverIds) counts.set(id, 0);
    history = [sample];
    return sample;
  };
  const read = () => ({routed, completed, distribution: serverIds.map(id => ({id, value: counts.get(id)})), history: history.slice()});
  return {route, complete, reset, read};
}

export function linePoints(values, width = 600, height = 160, padding = 12) {
  if (!Array.isArray(values) || values.some(value => !Number.isFinite(value) || value < 0)) throw new RangeError('Invalid chart values');
  if (![width, height, padding].every(Number.isFinite) || width <= padding * 2 || height <= padding * 2 || padding < 0) throw new RangeError('Invalid chart dimensions');
  if (!values.length) return [];
  const highest = Math.max(1, ...values);
  const usableW = width - 2 * padding;
  const usableH = height - 2 * padding;
  return values.map((value, index) => ({
    x: padding + (values.length === 1 ? usableW : index * usableW / (values.length - 1)),
    y: height - padding - value / highest * usableH
  }));
}

export function smoothPath(points) {
  if (!points.length) return '';
  let path = 'M' + points[0].x.toFixed(2) + ' ' + points[0].y.toFixed(2);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1], point = points[i];
    const midX = (prev.x + point.x) / 2;
    path += ' C' + midX.toFixed(2) + ' ' + prev.y.toFixed(2) + ',' + midX.toFixed(2) + ' ' + point.y.toFixed(2) + ',' + point.x.toFixed(2) + ' ' + point.y.toFixed(2);
  }
  return path;
}

export function areaPath(points, floor = 160) {
  if (!points.length) return '';
  const last = points[points.length - 1], first = points[0];
  return smoothPath(points) + ' L' + last.x.toFixed(2) + ' ' + floor.toFixed(2) + ' L' + first.x.toFixed(2) + ' ' + floor.toFixed(2) + ' Z';
}

export function rollingRoutes(history, windowSize = 10) {
  if (!Number.isSafeInteger(windowSize) || windowSize < 1) throw new RangeError('Invalid window');
  if (!Array.isArray(history) || history.some(sample => !Number.isSafeInteger(sample.routed) || sample.routed < 0)) throw new RangeError('Invalid history');
  return history.map((sample, index) => Math.max(0, sample.routed - history[Math.max(0,index-windowSize)].routed));
}
