// Pruebas del cálculo: node test.js
const assert = require("node:assert/strict");
const { DATA } = require("./data.js");
const { computeCost, mealsInShift, busFare, WEEKS_PER_MONTH } = require("./calc.js");

const W = WEEKS_PER_MONTH;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

const week = (mode, method = "bus", start = "09:00", end = "18:00") =>
  Array.from({ length: 7 }, (_, i) => ({ mode: i < 5 ? mode : "libre", start, end, method }));

// Comidas según el horario
assert.equal(mealsInShift("09:00", "18:00"), 1);
assert.equal(mealsInShift("14:00", "22:00"), 1);
assert.equal(mealsInShift("12:00", "23:00"), 2);
assert.equal(mealsInShift("06:00", "12:00"), 0);
assert.equal(mealsInShift("22:00", "06:00"), 0);
assert.equal(mealsInShift("20:00", "04:00"), 1); // turno nocturno con cena

// Ómnibus urbano dentro de Montevideo, comida afuera en zona alta
const base = {
  home: "Malvín", work: "Ciudad Vieja", kmOverride: "",
  schedule: week("presencial"),
  transport: {},
  meals: { style: "afuera", outPrice: "", homePrice: 220 },
  homeOffice: {},
  contract: { type: "dependiente" },
};
let r = computeCost(base, DATA);
assert.equal(r.busFare, 52);
close(r.transport, 5 * 2 * 52 * W);
close(r.food, 5 * (650 - 220) * W);
assert.equal(r.homeOffice, 0);
assert.equal(r.contract, 0);
close(r.total, r.transport + r.food);

// Con vianda la comida no suma
r = computeCost({ ...base, meals: { style: "vianda", homePrice: 220 } }, DATA);
assert.equal(r.food, 0);

// Suburbano: Pando → Ciudad Vieja usa la tabla de anillos
const sub = { ...base, home: "Pando", kmOverride: 35 };
assert.equal(busFare(sub, DATA, 35), 131);

// Auto: 10 km de ida, 8 l/100 km, nafta 100, estacionamiento 200
r = computeCost({
  ...base, kmOverride: 10, schedule: week("presencial", "car"),
  transport: { carConsumption: 8, fuelPrice: 100, parking: 200 },
  meals: { style: "vianda" },
}, DATA);
close(r.transport, 5 * (2 * 10 * 0.08 * 100 + 200) * W);

// Todo desde casa: sin transporte ni comida, con gastos de home office
r = computeCost({
  ...base, schedule: week("casa"),
  homeOffice: { equipment: 36000, equipmentMonths: 36, internet: 500, utilities: 800, reimbursement: 300 },
}, DATA);
assert.equal(r.transport, 0);
assert.equal(r.food, 0);
assert.equal(r.homeOffice, 1000 + 500 + 800 - 300);

// Unipersonal: aportes, contador y beneficios que no se cobran
r = computeCost({
  ...base, schedule: week("casa"),
  contract: { type: "unipersonal", income: 60000, contributions: 3400, accountant: 3500, otherTaxes: 0, countLostBenefits: true },
}, DATA);
assert.equal(r.contract, 6900);
close(r.lostBenefits, 60000 / 12 + 60000 / 30 * 20 / 12);
close(r.shareOfIncome, r.total / 60000);

// Estado vacío no rompe
r = computeCost({}, DATA);
assert.equal(r.total, 0);

console.log("Todas las pruebas pasaron.");
