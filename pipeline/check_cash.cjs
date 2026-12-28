// Independent repayment calendar. No imports from the application.
// npm.cmd install --prefix private/replica --ignore-scripts --no-save xlsx-calc@0.9.2
const calculate = require("../private/replica/node_modules/xlsx-calc");
const assert = require("node:assert/strict");
for (const { input, budget, expected } of require("../tests/cash.json")) {
  const { eligible, uptake, months, amount, frequency, overhead, fixed } =
    input;
  const sheet = { "!ref": "A1:H14" };
  [
    eligible,
    uptake,
    months,
    amount,
    frequency,
    overhead,
    fixed,
    budget,
  ].forEach((v, i) => (sheet["ABCDEFGH"[i] + 1] = { t: "n", v }));
  const formula = (a, f) => (sheet[a] = { t: "n", f });
  formula("A14", "A1*(B1/100)");
  for (let i = 2; i <= 13; i++) {
    formula("B" + i, "IF(C1>=" + (i - 1) + ",E1*A14,0)");
    formula("C" + i, "B" + i + "*D1");
    formula("D" + i, "G1/12+C" + i + "*(F1/100)");
    formula("E" + i, "C" + i + "+D" + i);
  }
  for (const col of "BCDE")
    formula(col + "14", "SUM(" + col + "2:" + col + "13)");
  formula("F14", "H1-E14");
  formula("G14", "IF(B14>0,IF(H1>=G1,((H1-G1)*100/(100+F1))/B14,-1),-1)");
  calculate({ Sheets: { Calendar: sheet }, SheetNames: ["Calendar"] });
  const actual = [..."ACDEFG"].map((c) => sheet[c + "14"].v);
  console.log(input, actual);
  Object.values(expected).forEach((value, i) =>
    assert.ok(Math.abs(actual[i] - (value ?? -1)) < 1e-7),
  );
}
