import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { areaMatrix, municipalYear, municipalRows, mostPeopled, sexMatrix } from "../app/utils/populationStats.ts";
import { sumAges, territoryCensuses } from "../app/utils/territoryCensus.ts";

const ages = JSON.parse(readFileSync(new URL("../app/data/censusAges.json", import.meta.url)));
const codes = Object.keys(ages);
const api = process.env.SIMRED_API ?? "http://127.0.0.1:8000/api/public";
const get = async (path) => (await fetch(`${api}/${path}`)).json();
const live = await get("population").then(({ data }) => data, () => undefined);

test("the file adds up to the published totals of each census", () => {
  const totals = sumAges(ages, codes).map((parts) => parts.flat().reduce((sum, value) => sum + value, 0));
  assert.equal(codes.length, 87);
  assert.deepEqual(totals, [2349885, 2719344, 3030917]);
});

/** Lo que publica la API está completo e igual en lo calculado. */
function same(own, published, path = "") {
  if (published === null || typeof published !== "object") return assert.equal(own, published, path);
  for (const key of Object.keys(published)) same(own?.[key], published[key], `${path}.${key}`);
}

test("the 87 municipalities together are exactly the department of the API", { skip: !live && "sin API" }, () => {
  same(territoryCensuses(live.censuses, live.municipalities, sumAges(ages, codes)), live.censuses);
});

test("each municipality of the file has the urban and rural people of the API", { skip: !live && "sin API" }, async () => {
  const catalog = (await Promise.all([1, 2].map((page) => get(`municipalities?per_page=50&page=${page}`)))).flatMap((page) => page.data);
  for (const { id, official_code: code, name } of catalog) {
    const published = live.municipalities.find((item) => item.id === id).censuses;
    const sum = (list) => list.reduce((all, value) => all + value, 0);
    assert.deepEqual(sumAges(ages, [code]).map(([a, b, c, d]) => [sum(a) + sum(b), sum(c) + sum(d)]), published.map((item) => [item.urban, item.rural]), name);
  }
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
