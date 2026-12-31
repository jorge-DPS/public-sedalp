import assert from "node:assert/strict";
import { test } from "node:test";
import { addedGroups, addedNote, ageBandGroups, ageBandNote, ageIndicators, ageRows, annualRate, areaGroups, areaIndicators, areaMatrix, areaNote, axisFrom, cityShare, freeLabels, growthIndicators, growthLines, inUnits, joinOldest, mostUrban, municipalCounts, municipalName, municipalNote, municipalRows, municipalYear, olderGroups, olderNote, olderShare, plain, pointLines, populationCsv, pyramidChange, pyramidFrames, pyramidLead, pyramidNote, pyramidRows, regionNote, regionRows, replacementGroups, replacementNote, sexGroups, sexIndicators, sexMatrix, sexNote, signed, supportIndicator, totalIndicator, totalSentence, variationRows, womenShare, workingShare } from "../app/utils/populationStats.ts";

/* Censos 2001, 2012 y 2024 del INE, con la forma de GET /api/public/population. */
const area = (men, women, ratio, added, children, older, olderShare, support, replacement) => ({
  men, women, women_per_100_men: ratio, added_since_previous_census: added, aged_0_4: children, aged_60_plus: older,
  aged_60_plus_percentage: olderShare, aged_15_64_per_aged_65_plus: support, aged_15_19_per_100_aged_60_64: replacement,
});
const census = (year, population, urban, rural, working, ratio, profile) => ({
  year, reference_date: { 2001: "2001-09-05", 2012: "2012-11-21", 2024: "2024-03-23" }[year], population, urban_per_rural: ratio, areas: { urban: { population: urban }, rural: { population: rural } }, age_groups: [{ group: "15-64", population: working }], profile, age_pyramid: [],
});
const censuses = [
  census(2001, 2349885, 1552146, 797739, 1371758, 1.95, { total: area(1164818, 1185067, 101.74, null, 280572, 185760, 7.91, 10.32, 454.38), urban: area(756300, 795846, 105.23, null, 179453, 93087, 6, 14.47, 607), rural: area(408518, 389221, 95.28, null, 101119, 92673, 11.62, 6.28, 288.55) }),
  census(2012, 2719344, 1814148, 905196, 1743960, 2, { total: area(1343967, 1375377, 102.34, 369459, 262503, 274404, 10.09, 9.27, 332.1), urban: area(876244, 937904, 107.04, 262002, 177125, 148474, 8.18, 11.92, 392.02), rural: area(467723, 437473, 93.53, 107457, 85378, 125930, 13.91, 6.27, 254.64) }),
  census(2024, 3030917, 1964299, 1066618, 2028658, 1.84, { total: area(1504480, 1526437, 101.46, 311573, 203834, 368857, 12.17, 7.98, 225.11), urban: area(953567, 1010732, 105.99, 150151, 126596, 205045, 10.44, 9.65, 269.27), rural: area(550913, 515705, 93.61, 161422, 77238, 163812, 15.36, 5.93, 167.1) }),
];

const last = censuses[2];
const labels = (item) => item.points.map((point) => point.label);
/* Los mismos censos al revés: ninguna conclusión de crecimiento se cumple. */
const reversed = [...censuses].reverse();

test("total and its trend", () => {
  const total = totalIndicator(censuses);
  assert.equal(total.value, "3.030.917");
  assert.equal(total.label, "personas viven en el departamento, según el Censo 2024");
  assert.equal(total.note, "Hoy hay 681.032 personas más que en 2001.");
  assert.deepEqual(labels(total), ["2,35 M", "2,72 M", "3,03 M"]);
  assert.equal(totalIndicator(reversed).note, "Hoy hay 681.032 personas menos que en 2024.");
});

test("city and field", () => {
  assert.equal(Math.round(cityShare(last).part), 65);
  assert.equal(cityShare(last).text, "De cada 100 personas, 65 viven en el área urbana y 35 en el área rural.");
  const [rural, ratio] = areaIndicators(censuses);
  assert.deepEqual([rural.value, rural.note, labels(rural)], ["1.066.618", "Son 161.422 más que en 2012.", ["0,80 M", "0,91 M", "1,07 M"]]);
  assert.deepEqual([ratio.value, ratio.note, labels(ratio)], ["1,84", "La población urbana es mayoría, pero la distancia bajó desde 2012.", ["1,95", "2,00", "1,84"]]);
  assert.equal(areaIndicators(censuses.slice(0, 2))[1].note, "En 2001 eran 1,95.");
  assert.deepEqual(addedGroups(censuses).map((group) => [group.label, ...group.bars.map((bar) => bar.text)]), [["2001 a 2012", "262.002", "107.457"], ["2012 a 2024", "150.151", "161.422"]]);
  assert.equal(addedNote(censuses), "Antes crecía más el área urbana. Desde 2012 el área rural sumó más gente: 52 de cada 100 nuevos habitantes son rurales.");
  assert.equal(addedNote(censuses.slice(0, 2)), "Desde 2001, 29 de cada 100 nuevos habitantes son del área rural.");
  assert.equal(addedNote(reversed), "Diferencia de habitantes entre un censo y el siguiente.");
});

test("women and men", () => {
  assert.equal(womenShare(last).text, "Mujeres y hombres son casi la mitad cada uno.");
  assert.equal(womenShare({ profile: { total: { women: 60, men: 40 } } }).text, "Los hombres son el 40,0\u00a0%.");
  assert.deepEqual(sexIndicators(censuses).map((item) => [item.value, item.note]), [["106,0", "En el área urbana hay más mujeres que hombres."], ["93,6", "En el área rural hay más hombres que mujeres."]]);
  assert.deepEqual(sexGroups(last).map((group) => group.bars.map((bar) => bar.text)), [["953.567", "1.010.732"], ["550.913", "515.705"]]);
  assert.equal(sexNote(last), "En el área urbana hay 57.165 mujeres más que hombres. En el área rural hay 35.208 hombres más que mujeres.");
});

test("ages", () => {
  assert.equal(olderShare(last).text, "En el área rural son 15\u00a0%; en la urbana, 10\u00a0%.");
  const [children, older] = ageIndicators(censuses);
  assert.deepEqual([children.value, children.note, labels(children)], ["203.834", "Son 58.669 menos que en 2012.", ["281 mil", "263 mil", "204 mil"]]);
  assert.deepEqual([older.value, older.note], ["12,2\u00a0%", "La población envejece: en 2001 era 7,9\u00a0%."]);
  assert.equal(ageIndicators(reversed)[1].note, "En 2024 era 12,2\u00a0%.");
  assert.deepEqual(olderGroups(censuses).map((group) => group.bars.map((bar) => bar.text)), [["6,0\u00a0%", "11,6\u00a0%"], ["8,2\u00a0%", "13,9\u00a0%"], ["10,4\u00a0%", "15,4\u00a0%"]]);
  assert.equal(olderNote(censuses), "El envejecimiento avanza en las dos áreas y siempre es mayor en el área rural.");
  assert.equal(olderNote(reversed), "Parte de la población de cada área que tiene 60 años o más.");
});

test("pyramid", () => {
  const of = (sizes) => ({ population: 200, age_pyramid: sizes.map((size, index) => ({ group: index === sizes.length - 1 ? "95+" : `${index * 5}-${index * 5 + 4}`, men: { population: size }, women: { population: size } })) });
  const rows = pyramidRows(of([10, 20, 30, 15, 25]));
  assert.deepEqual([rows.length, rows[0].label, rows.at(-1).label, rows.at(-1).womenPart], [5, "95 o más", "0 a 4", 5]);
  assert.equal(pyramidNote(of([10, 20, 30, 15, 25, 1])), "La base es más angosta que los grupos siguientes: hay menos niños pequeños. Los grupos más grandes son los de 10 a 14 y de 20 a 24 años.");
  assert.equal(pyramidNote(of([30, 20, 10, 1])), "Los grupos más grandes son los de 0 a 4 y de 5 a 9 años.");
});

test("pyramid frames only compare equal age groups", () => {
  const of = (year, groups) => ({ year, population: 200, age_pyramid: groups.map((group) => ({ group, men: { population: 10 }, women: { population: 20 } })) });
  const groups = ["0-4", "5-9", "10+"];
  const frames = pyramidFrames([of(2001, groups), of(2012, ["0-9", "10+"]), of(2024, groups)]);
  assert.deepEqual(frames.map((frame) => [frame.year, frame.rows.length, frame.rows.at(-1).womenPart]), [[2001, 3, 10], [2024, 3, 10]]);
  assert.deepEqual(pyramidFrames([of(2001, []), of(2024, [])]), []);
});

test("work", () => {
  assert.deepEqual([Math.round(workingShare(censuses).part), workingShare(censuses).text], [67, "Dos de cada tres personas. En 2001 eran 58 de cada 100."]);
  assert.equal(workingShare(reversed).text, "58 de cada 100 personas. En 2024 eran 67 de cada 100.");
  assert.deepEqual([supportIndicator(censuses).value, supportIndicator(censuses).note, labels(supportIndicator(censuses))], ["8,0", "En 2001 eran 10,3.", ["10,3", "9,3", "8,0"]]);
  assert.deepEqual(replacementGroups(censuses).map((group) => group.bars.map((bar) => bar.text)), [["607", "289"], ["392", "255"], ["269", "167"]]);
  assert.ok(replacementNote(censuses).endsWith("El relevo se reduce en cada censo."));
  assert.ok(replacementNote(reversed).endsWith("por retirarse."));
});

test("csv opens in Spanish Excel", () => {
  const csv = populationCsv(censuses);
  assert.ok(csv.startsWith("\uFEFFTema;Dato;Área;Grupo;Año o período;Valor;Unidad\r\n"));
  const lines = csv.trim().split("\r\n");
  const pyramid = populationCsv(censuses.map((census) => ({ ...census, age_pyramid: [{ group: "0-4", men: { population: 10 }, women: { population: 20 } }] })));
  for (const year of [2001, 2012, 2024]) assert.ok(pyramid.includes(`Edades;Pirámide de edades;Departamento;Mujeres de 0 a 4 años;${year};20;personas`));
  assert.ok(lines.every((line) => line.split(";").length === 7));
  assert.ok(lines.includes("Edades;Parte de la población de 60 años o más;Rural;60 años o más;2024;15,36;%"));
  assert.ok(lines.includes("Urbana y rural;Personas que se sumaron entre censos;Rural;Total;2012 a 2024;161422;personas"));
});

test("large age groups by census", () => {
  const of = (year, children, adults, older) => ({ year, population: children + adults + older, age_groups: [{ group: "0-14", population: children }, { group: "15-64", population: adults }, { group: "65+", population: older }] });
  const all = [of(2001, 845190, 1371758, 132937), of(2024, 747954, 2028658, 254305)];
  const groups = ageBandGroups(all);
  assert.deepEqual(groups.map((group) => [group.label, ...group.bars.map((bar) => bar.text)]), [["0 a 14 años", "36,0\u00a0%", "24,7\u00a0%"], ["15 a 64 años", "58,4\u00a0%", "66,9\u00a0%"], ["65 años o más", "5,7\u00a0%", "8,4\u00a0%"]]);
  assert.ok(ageBandNote(all).startsWith("Desde 2001 baja"));
  assert.ok(ageBandNote([...all].reverse()).startsWith("Parte de la población"));
  assert.equal(ageBandGroups([{ ...all[0], age_groups: all[0].age_groups.slice(1) }, all[1]]).length, 2);
});

test("regions, largest first, without inventing missing areas", () => {
  const regions = [
    { id: 4, name: "REGIÓN YUNGAS", population: 100, growth: null },
    { id: 1, name: "REGIÓN METROPOLITANA", population: 300, growth: { absolute: 20, percentage: 7.12 }, areas: { urban: { population: 280 }, rural: { population: 20 } } },
  ];
  const rows = regionRows(regions);
  assert.deepEqual(rows.map((row) => [row.name, row.people, row.urban, row.growth]), [["Metropolitana", 300, 280, 7.12], ["Yungas", 100, undefined, undefined]]);
  assert.equal(regionNote(rows), "75 de cada 100 habitantes del departamento viven en la región Metropolitana.");
  assert.equal(regionNote(rows.slice(1).concat({ ...rows[1], id: 9 })), "Habitantes de cada región en el último censo.");
  const csv = populationCsv(censuses, regions);
  assert.ok(csv.includes("Regiones;Población por región;Metropolitana;Área urbana;2024;280;personas"));
  assert.ok(!csv.includes("Yungas;Área urbana"));
});

const shown = (row) => row.cells.map(({ count, rate, share }) => [count, rate?.toFixed(2), share?.toFixed(1)]);

test("matrix: quantity, annual rate and percentage", () => {
  const [urban, rural, total] = areaMatrix(censuses);
  assert.deepEqual([urban.label, rural.label, total.label], ["Urbana", "Rural", "Total"]);
  assert.deepEqual(shown(urban), [[1552146, undefined, "66.1"], [1814148, "1.40", "66.7"], [1964299, "0.70", "64.8"]]);
  assert.deepEqual(shown(rural), [[797739, undefined, "33.9"], [905196, "1.13", "33.3"], [1066618, "1.46", "35.2"]]);
  assert.deepEqual(shown(total), [[2349885, undefined, "100.0"], [2719344, "1.31", "100.0"], [3030917, "0.96", "100.0"]]);
  assert.deepEqual(sexMatrix(censuses).map((row) => [row.label, row.cells[2].count]), [["Hombres", 1504480], ["Mujeres", 1526437], ["Total", 3030917]]);
  assert.equal(annualRate(0, 50, "2001-01-01", "2012-01-01"), undefined);
  assert.equal(annualRate(50, 0, "2001-01-01", "2012-01-01"), undefined);
  assert.deepEqual(growthIndicators(censuses).map((item) => [item.value, item.note]), [["0,7\u00a0%", "En el período anterior fue 1,4\u00a0%."], ["1,5\u00a0%", "En el período anterior fue 1,1\u00a0%."], ["1,0\u00a0%", "En el período anterior fue 1,3\u00a0%."]]);
  assert.deepEqual(areaGroups(censuses).at(-1).bars.map((bar) => bar.text), ["64,8\u00a0%", "35,2\u00a0%"]);
  assert.equal(areaNote(censuses), "La población rural es el 35,2\u00a0% del total; en 2012 era el 33,3\u00a0%.");
});

test("growth lines: each point shows quantity, rate and percentage", () => {
  const [total, urban, rural] = growthLines(areaMatrix(censuses));
  assert.deepEqual([total.label, urban.label, rural.label], ["Total", "Urbana", "Rural"]);
  assert.deepEqual(pointLines(rural.cells, 2), ["Tasa anual: 1,5\u00a0%", "Cantidad: 1.066.618", "Porcentaje: 35,2\u00a0%"]);
  assert.equal(pointLines(urban.cells, 0)[0], "Tasa anual: sin dato");
  assert.equal(pointLines([{ year: 2001, count: 0 }, { year: 2012, count: 5, share: 5 }], 1)[0], "Tasa anual: no se calcula");
  assert.deepEqual([0, 500000, 1000000, 1500000].map(inUnits), ["0", "500 mil", "1,0 M", "1,5 M"]);
});

test("pyramid change between the first and the last census", () => {
  const frame = (year, ...parts) => ({ year, note: "", rows: ["60 a 64", "5 a 9", "0 a 4"].map((label, index) => ({ label, men: 0, women: 0, menPart: parts[index], womenPart: parts[index] })) });
  assert.equal(pyramidChange([frame(2001, 4, 40, 6), frame(2024, 6, 40, 4)]), "La base se angosta y la parte alta se ensancha: hay menos niños pequeños y más personas mayores. De 2001 a 2024, el grupo de 0 a 4 años pasó del 12,0\u00a0% al 8,0\u00a0% de la población, y el de 60 años o más, del 8,0\u00a0% al 12,0\u00a0%.");
  assert.ok(pyramidChange([frame(2001, 6, 40, 4), frame(2024, 4, 40, 6)]).startsWith("De 2001 a 2024"));
});

test("municipalities: zero is a value and a rate from zero is not computed", () => {
  const of = (id, name, ...values) => ({ id, name, region_id: 1, censuses: values.map(([urban, rural], index) => ({ year: [2001, 2012, 2024][index], population: urban + rural, urban, rural })) });
  const list = [of(1, "Rural", [0, 50], [0, 60], [0, 70]), of(2, "Nuevo Ácora", [0, 100], [40, 60], [80, 20]), of(3, "Sin 2024", [1, 1], [1, 1])];
  const rows = municipalRows(list, censuses);
  assert.deepEqual(rows.map((row) => row.name), ["Rural", "Nuevo Ácora"]);
  const last = municipalYear(rows, 2024);
  assert.deepEqual(last.map((row) => [row.name, row.urban.count, row.urban.share]), [["Nuevo Ácora", 80, 80], ["Rural", 0, 0]]);
  assert.equal(municipalYear(rows, 2012)[0].urban.rate, undefined);
  assert.ok(last[0].urban.rate > 0);
  assert.equal(municipalNote(last), "Municipios con mayoría de población urbana: 1 de 2. Sin población urbana: 1.");
  assert.ok(plain("Nuevo Ácora").includes(plain(" acora ")));
  const csv = populationCsv(censuses, [], list);
  assert.ok(csv.includes("Urbanización y ruralidad municipal;Cantidad;Rural;Urbana;2024;0;personas"));
  assert.ok(csv.includes("Crecimiento;Tasa media anual de crecimiento;Departamento;Rural;2012 a 2024;1,46;% anual"));
  assert.ok(!/ciudad|campo/i.test(csv));
});

test("main sentence, axis and labels", () => {
  assert.equal(totalSentence(censuses), "personas en 2024. Son 311.573 más que en 2012, una tasa de 1,0\u00a0% anual.");
  assert.ok(totalSentence([censuses[2], { ...censuses[1], reference_date: "2030-01-01" }]).includes("menos que en 2024, una tasa de −"));
  assert.deepEqual([axisFrom(3030917), axisFrom(885825), axisFrom(0)], [{ max: 3500000, ticks: 7 }, { max: 1000000, ticks: 5 }, { max: 2, ticks: 2 }]);
  assert.deepEqual(freeLabels([3030917, 1964299, 1066618], 3500000), [true, true, true]);
  assert.deepEqual(freeLabels([885825, 885210, 615], 1000000), [true, false, true]);
});

test("variation between censuses", () => {
  const cells = (row) => row.cells.map((cell) => [cell.period, signed(cell.amount), cell.part === undefined ? undefined : signed(cell.part, 2), cell.whole]);
  const [urban, , total] = variationRows(areaMatrix(censuses));
  assert.deepEqual(cells(urban), [["2001 a 2012", "+262.002", "+16,88", false], ["2012 a 2024", "+150.151", "+8,28", false], ["2001 a 2024", "+412.153", "+26,55", true]]);
  assert.equal(cells(total)[2][1], "+681.032");
  const of = (...values) => [{ label: "Total", cells: values.map((count, index) => ({ year: [2001, 2012, 2024][index], count })) }];
  // Municipio de La Paz, con las cifras del INE.
  assert.deepEqual(cells(variationRows(of(793293, 766468, 757431))[0]).slice(0, 2), [["2001 a 2012", "−26.825", "−3,38", false], ["2012 a 2024", "−9.037", "−1,18", false]]);
  assert.deepEqual(cells(variationRows(of(0, 50, 50))[0]), [["2001 a 2012", "+50", undefined, false], ["2012 a 2024", "0", "0,00", false], ["2001 a 2024", "+50", undefined, true]]);
  assert.equal(variationRows(of(1, 2))[0].cells.length, 1);
  assert.ok(populationCsv(censuses).includes("Crecimiento;Variación de habitantes;Departamento;Urbana;2001 a 2024;412153;personas"));
});

test("municipal ranking and counts", () => {
  const row = (name, urban, rural) => ({ name, urban: { count: urban, share: urban / (urban + rural) * 100 }, rural: { count: rural } });
  const rows = [row("A", 10, 0), row("B", 40, 60), row("C", 0, 5)];
  assert.deepEqual(mostUrban(rows, 8).map((item) => item.name), ["B", "A"]);
  assert.deepEqual(municipalCounts(rows).map((item) => `${item.value} ${item.text}`), ["2 de 3 municipios tienen población urbana", "1 tiene mayoría urbana", "1 es solo rural"]);
  assert.equal(municipalName("Nuestra Señora de La Paz"), "La Paz");
});

test("ages: oldest group joined, bands and lead", () => {
  const row = (label, men) => ({ label, men, women: 1, menPart: men / 10, womenPart: 0.5 });
  const [frame] = joinOldest([{ year: 2024, note: "", rows: [row("95 o más", 1), row("80 a 84", 2), row("75 a 79", 7)] }], 80);
  assert.deepEqual(frame.rows.map((item) => [item.label, item.men, item.women, item.womenPart]), [["80 o más", 3, 2, 1], ["75 a 79", 7, 1, 0.5]]);
  const bands = [[845190, 1371758, 132937], [787192, 1743960, 188192], [747954, 2028658, 254305]];
  const aged = censuses.map((item, index) => ({ ...item, age_groups: ["0-14", "15-64", "65+"].map((group, band) => ({ group, population: bands[index][band] })) }));
  assert.deepEqual(ageRows(aged).map((item) => [item.label, signed(item.change, 1)]), [["0 a 14 años", "−11,3"], ["15 a 64 años", "+8,6"], ["65 años o más", "+2,7"]]);
  assert.ok(pyramidLead(aged).endsWith("Hay menos niños y más personas adultas en cada censo."));
  assert.equal(pyramidLead([...aged].reverse()), "Porcentaje de la población por edad y sexo.");
});
