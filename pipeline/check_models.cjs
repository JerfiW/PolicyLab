// All illustrative central cases, per tests/benchmarks.json. See docs/SCENARIOS.md.
const calculate = require("../private/replica/node_modules/xlsx-calc");
const assert = require("node:assert/strict");
const examples = require("../tests/benchmarks.json");
const sheet = { "!ref": "A1:C8" };
examples.forEach(([, , , , ...formulas], i) =>
  formulas.forEach((f, j) => {
    if (f) sheet["ABC"[j] + (i + 1)] = { t: "n", f };
  }),
);
calculate({ Sheets: { Check: sheet }, SheetNames: ["Check"] });
examples.forEach(([model, a, b, c], i) => {
  const cells = [..."ABC"].map((col) => sheet[col + (i + 1)]?.v ?? null);
  assert.deepEqual(cells, [a, b, c]);
  console.log(model, cells);
});
