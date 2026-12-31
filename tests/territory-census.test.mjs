import assert from "node:assert/strict";
import { test } from "node:test";
import { areaMatrix, municipalYear, municipalRows, mostPeopled, sexMatrix } from "../app/utils/populationStats.ts";
import { sumAges, territoryCensuses } from "../app/utils/territoryCensus.ts";

const api = process.env.SIMRED_API ?? "http://127.0.0.1:8000/api/public";
const get = async (path) => {
  const response = await fetch(`${api}/${path}`);
  const body = await response.text();
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return JSON.parse(body).data;
};
const live = await get("population").catch(() => undefined);
const skip = !live && "sin API";
const ages = live && await get("population/municipalities");
const sum = (list) => list.reduce((all, value) => all + value, 0);

test("the 87 municipalities add up to the published totals of each census", { skip }, () => {
  assert.equal(new Set(ages.map((item) => item.id)).size, 87);
  assert.deepEqual(sumAges(ages, ages.map((item) => item.id)).map((parts) => sum(parts.flat())), [2349885, 2719344, 3030917]);
});

/** Lo que publica la API está completo e igual en lo calculado. */
function same(own, published, path = "") {
  if (published === null || typeof published !== "object") return assert.equal(own, published, path);
  for (const key of Object.keys(published)) same(own?.[key], published[key], `${path}.${key}`);
}

test("the 87 municipalities together are exactly the department of the API", { skip }, () => {
  same(territoryCensuses(live.censuses, live.municipalities, sumAges(ages, ages.map((item) => item.id))), live.censuses);
});

test("each municipality has the same urban and rural people in both routes", { skip }, () => {
  for (const { id, name, censuses } of live.municipalities) {
    assert.deepEqual(sumAges(ages, [id]).map(([a, b, c, d]) => [sum(a) + sum(b), sum(c) + sum(d)]), censuses.map((item) => [item.urban, item.rural]), name);
  }
});

test("ages are added by area and sex, and a missing municipality is an error", () => {
  const list = (value) => Array(20).fill(value);
  const item = (id, k) => ({ id, official_code: null, censuses: [{ year: 2024, urban: { men: list(k), women: list(2 * k) }, rural: { men: list(3 * k), women: list(4 * k) } }] });
  assert.deepEqual(sumAges([item(1, 1), item(2, 10), item(3, 100)], [1, 3]), [[101, 202, 303, 404].map(list)]);
  assert.throws(() => sumAges([item(1, 1)], [1, 2]));
});

const department = [2001, 2012, 2024].map((year, index) => ({ year, reference_date: ["2001-09-05", "2012-11-21", "2024-03-23"][index], source: "INE" }));
const village = { id: 1, name: "Alto Beni", region_id: 7, censuses: [2001, 2012, 2024].map((year, index) => ({ year, population: 100 - index * 10, urban: 0, rural: 100 - index * 10 })) };

test("a place without urban people that loses inhabitants keeps its figures and leaves rates undefined", () => {
  const parts = [100, 90, 80].map((people) => [[], [], [people / 2], [people / 2]]);
  const censuses = territoryCensuses(department, [village], parts);
  const [urban, rural, total] = areaMatrix(censuses);
  assert.equal(urban.cells[2].rate, undefined);
  assert.equal(urban.cells[2].share, 0);
  assert.ok(rural.cells[2].rate < 0 && total.cells[2].rate < 0);
  assert.equal(sexMatrix(censuses)[2].cells[2].count, 80);
  assert.equal(censuses[2].urban_per_rural, 0);
  assert.equal(censuses[2].profile.total.aged_15_64_per_aged_65_plus, NaN);
  assert.equal(censuses[0].age_pyramid.length, 20);
});

test("the highlighted municipality is always among the bars", () => {
  const rows = municipalYear(municipalRows([1, 2, 3].map((id) => ({ ...village, id, censuses: village.censuses.map((item) => ({ ...item, rural: item.rural * id })) })), department), 2024);
  assert.deepEqual(mostPeopled(rows, 2).map((row) => row.id), [3, 2]);
  assert.deepEqual(mostPeopled(rows, 2, 1).map((row) => row.id), [3, 1]);
});
