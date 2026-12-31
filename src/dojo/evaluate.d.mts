import type { QuickJSWASMModule } from 'quickjs-emscripten-core';
import type { Example } from './challenges';
export interface Evaluation {
  rows: { pass: boolean; output: string }[];
  error?: string;
}
export function evaluate(engine: QuickJSWASMModule, code: string, cases: Example[]): Evaluation;
