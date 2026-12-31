import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import variant from '@jitl/quickjs-singlefile-browser-release-sync';
import { evaluate } from './evaluate.mjs';
self.onmessage = async ({ data }) => {
  try {
    const engine = await newQuickJSWASMModuleFromVariant(variant);
    self.postMessage(evaluate(engine, data.code, data.cases));
  } catch {
    self.postMessage({ rows: [], error: 'The runner stopped. Check memory usage and try again.' });
  }
};
