import { mkdir, readFile, writeFile } from 'node:fs/promises';

const source = await readFile(
  new URL('../../replica-observatory/index.html', import.meta.url),
  'utf8',
);
const block = source.match(/<script id="replica-model">([\s\S]*?)<\/script>/)?.[1]?.trim();
const bridge = 'globalThis.ReplicaModel={create,step,setMode,nodes,modes,STEP};';
if (!block?.startsWith('(() => {') || !block.includes(bridge) || !block.endsWith('})();')) {
  throw new Error('Replica Observatory model block changed; update the package build.');
}
const embedded = block.replace(bridge, 'return {create,step,setMode,nodes,modes,STEP};');
const out = new URL('./dist/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('index.js', out), `const model = ${embedded}
export const createSimulation = model.create;
export const stepSimulation = model.step;
export const setScenario = model.setMode;
export const scenarios = Object.freeze([...model.modes]);
export const STEP_MS = model.STEP;
`, 'utf8');
