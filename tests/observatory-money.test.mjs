import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatObservatoryShare, investmentCostShare, investmentCountShare, observatoryCents,
  observatoryMoney, observatoryShareWidth,
} from "../app/utils/observatoryMoney.ts";

test("calculates each territory against the same departmental total", () => {
  const total = "10000000000.00";
  assert.deepEqual(["5000000000.00","4000000000.00","3000000000.00"].map((n) => investmentCostShare(n, total)), [5000n, 4000n, 3000n]);
});

test("rounds only the final percentage", () => {
  assert.equal(investmentCostShare("0.01", "0.03"), 3333n);
  assert.equal(investmentCostShare("0.02", "0.03"), 6667n);
  assert.equal(investmentCostShare("0.0001", "2.00"), null);
});

test("preserves cents beyond Number safe integer precision", () => {
  assert.equal(observatoryCents("9007199254740993.51"), 900719925474099351n);
  assert.equal(investmentCostShare("9007199254740993.51", "18014398509481987.02"), 5000n);
  assert.match(observatoryMoney("9007199254740993.51"), /9\.007\.199\.254\.740\.993,51$/);
});

test("renders a positive-denominator reported zero distinctly from missing data", () => {
  assert.equal(investmentCostShare("0.00", "10.00"), 0n);
  assert.equal(formatObservatoryShare(0n), "0,00\u00a0%");
  assert.equal(investmentCostShare(null, "10.00"), null);
  assert.equal(formatObservatoryShare(null), "N/D");
});

test("reports missing and zero denominators as N/D", () => {
  for (const denominator of [undefined, null, "0.00"]) {
    assert.equal(investmentCostShare("15.00", denominator), null);
  }
  assert.equal(investmentCountShare(0, 0), null);
});

test("keeps cost, annual budget and project count as different measures", () => {
  assert.deepEqual([
    investmentCostShare("20.00", "100.00"),
    investmentCostShare("30.00", "60.00"),
    investmentCountShare(2, 10),
  ], [2000n, 5000n, 2000n]);
});

test("uses the filtered aggregate for both sides of a filtered comparison", () => {
  const allProjects = investmentCostShare("25.00", "200.00");
  const sameInstitution = investmentCostShare("25.00", "50.00");
  assert.equal(allProjects, 1250n);
  assert.equal(sameInstitution, 5000n);
});

test("does not normalize overlapping territorial shares to 100 percent", () => {
  const departmentalAggregate = "50.00";
  const shares = ["40.00","40.00"].map((cost) => investmentCostShare(cost, departmentalAggregate));
  assert.deepEqual(shares, [8000n,8000n]);
  assert.equal(shares.reduce((sum, share) => sum + share, 0n), 16000n);
  assert.equal(observatoryShareWidth(8000n), 80);
});
