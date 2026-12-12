export const MAX_INCIDENTS = 24;

export function createIncidentLog(serverIds, maxEntries = MAX_INCIDENTS) {
  if (!Array.isArray(serverIds) || !serverIds.length || serverIds.some(id => typeof id !== 'string' || !id) || new Set(serverIds).size !== serverIds.length) throw new RangeError('Unique server IDs required');
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 1 || maxEntries > 512) throw new RangeError('Invalid incident limit');
  const ids = new Set(serverIds);
  let sequence = 0;
  let entries = [];
  const record = (id, online) => {
    if (!ids.has(id) || typeof online !== 'boolean') throw new RangeError('Invalid incident');
    const event = Object.freeze({sequence: ++sequence, id, type: online ? 'recovered' : 'offline'});
    entries = [...entries, event].slice(-maxEntries);
    return event;
  };
  const clear = () => {sequence = 0; entries = [];};
  const read = () => entries.slice();
  return {record, clear, read};
}

export function classifyCluster(nodes) {
  if (!Array.isArray(nodes) || !nodes.length) throw new RangeError('Nodes required');
  if (nodes.some(node => typeof node.id !== 'string' || typeof node.online !== 'boolean')) throw new RangeError('Invalid node');
  const online = nodes.filter(node => node.online).length;
  return {online, total: nodes.length, status: online === 0 ? 'unavailable' : online === nodes.length ? 'healthy' : 'degraded'};
}
