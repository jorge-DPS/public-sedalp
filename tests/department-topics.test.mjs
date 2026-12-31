import assert from "node:assert/strict";
import { test } from "node:test";
import { activeTopics, departmentTopicOf, soonTopics } from "../app/utils/departmentTopics.ts";

test("?tema= opens an active topic or asks to choose", () => {
  assert.deepEqual(activeTopics.map((item) => item.id), ["poblacion", "proyectos"]);
  assert.equal(soonTopics.length, 8);
  for (const tema of [undefined, "", "territorio", "nada", ...soonTopics.map((item) => item.id)]) assert.equal(departmentTopicOf(tema), undefined);
  for (const tema of ["proyectos", "inversion", "infraestructura", "desarrollo-social"]) assert.equal(departmentTopicOf(tema).id, "proyectos");
  assert.equal(departmentTopicOf("poblacion").id, "poblacion");
});
