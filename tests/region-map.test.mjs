import assert from "node:assert/strict";
import { test } from "node:test";
import { blendCamera, boxAround, cameraFor, during, easeInOut, insideTriangle, labelFor } from "../app/utils/regionCamera.ts";
import { clipRing, cross, placeFocus, placeLabels } from "../app/utils/mapLabels.ts";
import { territoryFacts, territoryShare, territorySummary } from "../app/utils/territoryStats.ts";
import { existsSync } from "node:fs";
import { REGIONS } from "../app/data/regions.ts";
import { silhouette } from "../app/utils/departmentStats.ts";
import { emblemOf, groupBy, outline } from "../app/utils/emblems.ts";

const muni = (id, name, region_id, province_id) => ({ id, name, region_id, province_id, official_code: `c${id}` });
const catalog = {
  regions: [{ id: 5, name: "REGIÓN ALTIPLANO SUR" }, { id: 9, name: "REGIÓN NUEVA" }, { id: 7, name: "REGIÓN AMAZÓNICA" }],
  provinces: [{ id: 1, name: "AROMA" }, { id: 2, name: "ABEL ITURRALDE" }],
  municipalities: [muni(2, "Umala", 5, 1), muni(1, "Ayo Ayo", 5, 1), muni(3, "Ixiamas", 7, 2), muni(4, "Apolo", 7, 3)],
};
const people = [[1, 100], [2, 50], [3, 171441], [4, 0]].map(([id, population]) => ({ id, name: "", region_id: 0, censuses: [{ year: 2024, population, urban: 0, rural: population }] }));
const surface = { c1: 10, c2: 5.4, c3: 7, c4: 1 };

test("regions go from north to south with their surface, people and municipalities", () => {
  const regions = territoryFacts("region", catalog, people, surface);
  assert.deepEqual(regions.map((item) => [item.name, item.km2, item.people]), [["Amazónica", 64391, 171441], ["Altiplano Sur", 22196, 150], ["Nueva", undefined, undefined]]);
  assert.deepEqual(regions[1].municipalities.map((item) => item.name), ["Ayo Ayo", "Umala"]);
  assert.deepEqual(territorySummary(regions[0]).map((item) => item.value), ["64.391\u00a0km²", "171.441", "2"]);
  assert.equal(territorySummary(territoryFacts("region", catalog, undefined, surface)[1])[1].value, "Sin dato");
  assert.equal(Object.keys(REGIONS).length, 7);
  assert.ok(Object.values(REGIONS).every(({ icon }) => existsSync(new URL(`../public/images/simred/regiones/${icon}.png`, import.meta.url))));
});

test("a province adds up its municipalities and a municipality is compared with its neighbours", () => {
  const [, aroma] = territoryFacts("province", catalog, people, surface);
  assert.deepEqual([aroma.name, aroma.km2, aroma.people, aroma.codes], ["Aroma", 15.4, 150, ["c2", "c1"]]);
  const [apolo, ayo, ixiamas] = territoryFacts("municipality", catalog, people, surface);
  assert.deepEqual(ayo.municipalities.map((item) => item.name), ["Ayo Ayo", "Umala"]);
  assert.deepEqual([ayo.province.name, ayo.region.name], ["Aroma", "Altiplano Sur"]);
  // Único en su provincia: se compara con los de su región.
  assert.deepEqual(ixiamas.municipalities.map((item) => item.name), ["Apolo", "Ixiamas"]);
  assert.equal(apolo.people, 0);
});

test("names that do not fit go outside, in order, without crossings or overlaps", () => {
  const square = (id, x, y, size) => ({ id, name: `Municipio Largo ${id}`, ring: [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]], x: x + size / 2, y: y + size / 2, box: { x, y, width: size, height: size } });
  const shapes = Array.from({ length: 24 }, (_, index) => square(index + 1, (index * 7) % 4 * 25, Math.floor(index / 4) * 25, 25));
  const { labels } = placeLabels(shapes, { width: 460, height: 600 });
  assert.equal(labels.length, 24);
  for (const side of ["left", "right"]) {
    const own = labels.filter((item) => item.side === side).sort((a, b) => a.y - b.y);
    const half = (item) => item.lines.length * item.size * 0.6;
    own.forEach((item, index) => {
      assert.ok(item.y - half(item) >= -1 && item.y + half(item) <= 601);
      if (index) assert.ok(item.y - half(item) >= own[index - 1].y + half(own[index - 1]));
      for (const other of own.slice(index + 1)) assert.equal(cross([item.x, item.y], item.to, [other.x, other.y], other.to), false);
    });
  }
});

test("the camera fits the box and keeps the viewport proportions", () => {
  const camera = cameraFor({ x: 100, y: 100, width: 200, height: 100 }, { width: 1000, height: 500 }, { x: 10, y: 10, width: 400, height: 480 });
  assert.deepEqual(camera, { x: 95, y: 25, width: 500, height: 250 });
  assert.equal(cameraFor({ x: 0, y: 0, width: 50, height: 480 }, { width: 1000, height: 500 }, { x: 10, y: 10, width: 980, height: 480 }, "left").x, -10);
  assert.deepEqual(boxAround([{ x: 0, y: 5, width: 10, height: 10 }, { x: 20, y: 0, width: 5, height: 5 }]), { x: 0, y: 0, width: 25, height: 15 });
});

test("the zoom starts and ends exactly on each view", () => {
  const from = { x: 0, y: 0, width: 200, height: 100 };
  const to = { x: 80, y: 40, width: 50, height: 25 };
  assert.deepEqual(blendCamera(from, to, 0), from);
  assert.deepEqual(blendCamera(from, to, 1), to);
  const half = blendCamera(from, to, 0.5);
  assert.equal(Math.round(half.height), 50);
  assert.equal(Math.round(half.width / half.height), 2);
  assert.deepEqual([easeInOut(0), easeInOut(0.5), easeInOut(1)], [0, 0.5, 1]);
  assert.deepEqual([during(0.1, 0.35, 0.65), during(0.5, 0, 1), during(0.9, 0.35, 0.65)], [0, 0.5, 1]);
});

test("a name goes inside only when it fits", () => {
  const box = (width, height) => [[0, 0], [width, 0], [width, height], [0, height], [0, 0]];
  assert.deepEqual(labelFor("Palca", box(200, 100), 1).lines, ["Palca"]);
  assert.equal(labelFor("Palca", box(200, 100), 1).size, 17);
  assert.deepEqual(labelFor("Santiago de Callapa", box(110, 100), 1).lines, ["Santiago", "de Callapa"]);
  assert.equal(labelFor("Chacarilla", box(20, 20), 1), undefined);
});

test("municipalities are drawn on the canvas of the regions", () => {
  const square = (x, y, size) => ({ geometry: { type: "Polygon", coordinates: [[[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]]] } });
  const region = square(0, 0, 4);
  const [whole] = silhouette([region]).shapes;
  const [part] = silhouette([square(0, 0, 2)], 0.25, [region]).shapes;
  assert.equal(whole.box.height, 1000);
  assert.deepEqual([part.box.y, part.box.height], [500, 500]);
});

test("the way to the card is a triangle", () => {
  assert.equal(insideTriangle([5, 5], [0, 5], [10, 0], [10, 10]), true);
  assert.equal(insideTriangle([2, 9], [0, 5], [10, 0], [10, 10]), false);
});

test("the share of the department comes from the municipal surfaces", () => {
  const [, aroma] = territoryFacts("province", catalog, people, { ...surface, c9: 7.4 });
  assert.equal(territoryShare(aroma.share), "Ocupa la mitad del departamento.");
  assert.deepEqual([0.4996, 0.172, 0.01, 0.0049].map(territoryShare), ["Ocupa la mitad del departamento.", "Ocupa el 17\u00a0% del departamento.", "Ocupa el 1\u00a0% del departamento.", "Ocupa menos del 1\u00a0% del departamento."]);
});

test("a municipality goes in the middle, with its neighbours cut at the edge", () => {
  const square = (id, x, y, size) => ({ id, name: `Lugar ${id}`, ring: [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]], x: x + size / 2, y: y + size / 2, box: { x, y, width: size, height: size } });
  const { camera, labels } = placeFocus([square(1, 100, 100, 10), square(2, 110, 60, 80), square(3, 500, 500, 10)], 1, { width: 500, height: 600 });
  assert.deepEqual([camera.x + camera.width / 2, camera.y + camera.height / 2].map(Math.round), [105, 105]);
  // El vecino lleva su nombre en la parte visible; el que queda lejos no aparece.
  assert.deepEqual(labels.map((item) => item.id), [1, 2]);
  assert.ok(labels.every((item) => item.x > 0 && item.x < 500 && item.y > 0 && item.y < 600));
  assert.equal(clipRing([[0, 0], [10, 0], [10, 10], [0, 10]], { x: 20, y: 20, width: 5, height: 5 }).length, 0);
});

test("an emblem joins the shapes of a province and fills 62 % of its circle", () => {
  const square = (x) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[x, 0], [x + 1, 0], [x + 1, 1], [x, 1], [x, 0]]] } });
  const features = [square(0), square(1), square(5)];
  const { shapes } = outline(features);
  assert.equal(outline(features).shapes, shapes);
  const { path, viewBox } = emblemOf(shapes.slice(0, 2));
  assert.equal(path.match(/M/g).length, 2);
  const [, , width] = viewBox.split(" ").map(Number);
  const xs = [...path.matchAll(/[ML](-?\d+) /g)].map((match) => Number(match[1]));
  assert.ok(Math.abs((Math.max(...xs) - Math.min(...xs)) / width - 0.62) < 0.01);
  assert.equal(emblemOf([]), undefined);
  assert.deepEqual([...groupBy([1, 2, 3], (value) => value % 2)], [[1, [1, 3]], [0, [2]]]);
});
