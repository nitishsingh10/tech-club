import { parentPort, workerData } from 'node:worker_threads';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-wasmfile-release-sync';
import { evaluate } from '../src/dojo/evaluate.mjs';

const checks = {
  lanterns: [
    [[2, 9, 1], 12],
    [[13, 0, 12, 8, 16], 49],
    [[0], 0],
  ],
  mirror: [
    ['Do jo D', true],
    ['aba baa', false],
    ['  ', true],
  ],
  streak: [
    [[0, 1, 1, 1, 1, 0, 1], 4],
    [[1, 1, 1], 3],
    [[0, 0, 1], 1],
  ],
  runes: [
    ['aabbc', 4],
    ['ccxda', 2],
    ['zz', -1],
  ],
  gates: [
    ['}{', false],
    ['[[({})]]', true],
    ['((}}', false],
  ],
  climb: [
    [2, 2],
    [22, 28657],
    [35, 14930352],
  ],
};
const { id, code, cases } = workerData;
const engine = await newQuickJSWASMModuleFromVariant(variant);
const report = evaluate(engine, code, [...cases, ...checks[id]]);
parentPort.postMessage(!report.error && report.rows.every((item) => item.pass));
