import assert from "node:assert/strict";
import { test } from "node:test";
import { INVESTMENT_LIMITS, areaShares, bandOf, fractionWords, progressHeadline, regionProjects, silhouette, statusGroups, territoryPart } from "../app/utils/departmentStats.ts";

test("status groups always add up to the total", () => {
  const list = (codes) => codes.map((statusCode) => ({ statusCode, cost: 10 }));
  const groups = statusGroups(list(["sin_inicio_cartera", "gestion_financiamiento", "en_contratacion", "en_ejecucion", "nuevo_estado", ""]));
  assert.deepEqual(groups.map(({ key, count, cost }) => [key, count, cost]),
    [["terminados", 0, 0], ["marcha", 1, 10], ["por-empezar", 3, 30], ["detenidos", 0, 0], ["sin-estado", 2, 20]]);
  assert.equal(statusGroups(list(["en_ejecucion"])).length, 4);
});

test("the headline uses a simple fraction only when it is close", () => {
  assert.equal(progressHeadline(71, 206), "Uno de cada tres proyectos ya está en marcha o terminó");
  assert.equal(progressHeadline(2, 3), "Dos de cada tres proyectos ya están en marcha o terminaron");
  assert.equal(progressHeadline(41, 100), "El 41 % de los proyectos ya está en marcha o terminó");
  assert.equal(progressHeadline(0, 0), "El 0 % de los proyectos ya está en marcha o terminó");
});

test("population headlines follow the data", () => {
  assert.equal(fractionWords(0.669), "Dos de cada tres");
  assert.equal(fractionWords(0.6), undefined);
});

test("a project crossing regions counts in each one", () => {
  const projects = [{ statusCode: "en_ejecucion", cost: 5, regionIds: [1, 2] }, { statusCode: "concluido_cierre", cost: 3, regionIds: [1] }, { statusCode: "en_contratacion", cost: 1, regionIds: [2] }];
  assert.deepEqual(regionProjects(projects, [1, 2, 3]), [{ id: 1, total: 2, moving: 2, cost: 8 }, { id: 2, total: 2, moving: 1, cost: 6 }, { id: 3, total: 0, moving: 0, cost: 0 }]);
});

test("matrix bands include their limits in the middle one", () => {
  assert.deepEqual([999_999_999, 1e9, 2e9, 2_000_000_001].map((value) => bandOf(value, INVESTMENT_LIMITS)), [0, 1, 1, 2]);
});

test("area shares subtract holes and add up to one", () => {
  const box = (x, size) => [[x, 0], [x + size, 0], [x + size, 1], [x, 1], [x, 0]];
  const shares = areaShares([{ geometry: { type: "Polygon", coordinates: [box(0, 4), box(1, 1)] } }, { geometry: { type: "MultiPolygon", coordinates: [[box(4, 2)], [box(8, 1)]] } }]);
  assert.ok(Math.abs(shares[0] - 0.5) < 1e-9 && Math.abs(shares[0] + shares[1] - 1) < 1e-9);
  assert.equal(territoryPart(0.4997), "la mitad");
  assert.equal(territoryPart(0.051), "el 5 %");
});

test("silhouette drops repeated rounded points", () => {
  const dense = { geometry: { type: "Polygon", coordinates: [[[0, 0], [0.0001, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] } };
  assert.equal(silhouette([dense]).shapes[0].path, "M0 1000L1000 1000L1000 0L0 0L0 1000Z");
  assert.equal(silhouette([]), undefined);
});

test("the marker falls inside a concave shape", () => {
  // Una U: el centro geométrico cae en el hueco.
  const u = { geometry: { type: "Polygon", coordinates: [[[0, 0], [10, 0], [10, 10], [8, 10], [8, 2], [3, 2], [3, 10], [0, 10], [0, 0]]] } };
  const { width, shapes: [{ x, y }] } = silhouette([u]);
  assert.ok(y < 800 && x > 0 && x < width * 0.3);
});
