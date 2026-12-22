#!/usr/bin/env node
// PolyFlora command line: run "polyflora help".
// Node 22 releases before 22.12 call JSON modules experimental on every run.
const warn = process.emitWarning;
process.emitWarning = (warning, ...rest) =>
  /JSON modules/.test(String(warning?.message ?? warning)) ? undefined : warn.call(process, warning, ...rest);
const { main } = await import('../src/node/cli.js');
await main();
