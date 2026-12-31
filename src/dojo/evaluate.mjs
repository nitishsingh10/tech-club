// Each example gets a fresh QuickJS heap, with no host functions or module loader.
// Expected values and comparisons stay on the host side of the boundary.
export function evaluate(engine, code, cases) {
  const deadline = Date.now() + 850;
  const rows = [];
  for (const [input, expected] of cases) {
    const vm = engine.newContext();
    vm.runtime.setMemoryLimit(12 * 1024 * 1024);
    vm.runtime.setMaxStackSize(384 * 1024);
    vm.runtime.setInterruptHandler(() => Date.now() >= deadline);
    try {
      const result = vm.evalCode(
        '"use strict";\n' + code + '\n;solve(' + JSON.stringify(input) + ')',
        'solution.js',
        { type: 'global' },
      );
      if (result.error) {
        const message = result.error.consume((err) => vm.getString(err).slice(0, 400));
        return {
          error: Date.now() >= deadline ? 'Time limit exceeded. Check your loops and recursion.' : message,
          rows,
        };
      }
      result.value.consume((val) => {
        const kind = vm.typeof(val);
        const actual =
          kind === 'number'
            ? vm.getNumber(val)
            : kind === 'boolean'
              ? vm.eq(val, vm.true)
              : kind === 'string'
                ? vm.getString(val)
                : undefined;
        const output =
          actual === undefined
            ? kind
            : typeof actual === 'string'
              ? JSON.stringify(actual.slice(0, 160))
              : String(actual);
        rows.push({ pass: actual === expected, output });
      });
    } finally {
      vm.dispose();
    }
  }
  return { rows };
}
