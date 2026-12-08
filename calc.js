"use strict";

// Cálculo puro, sin DOM. Se usa en el navegador y en las pruebas (node test.js).

const WEEKS_PER_MONTH = 4.33;
const ROUTE_FACTOR = 1.3; // la ruta real es más larga que la línea recta

const METHODS = {
  bus: "Ómnibus",
  car: "Auto",
  moto: "Moto",
  taxi: "Taxi / app",
  bike: "Bicicleta",
  walk: "Caminando",
};

const CONTRACTS = {
  dependiente: "Empleado en relación de dependencia",
  unipersonal: "Unipersonal (facturando mes a mes)",
  monotributo: "Monotributo",
  sas: "SAS / sociedad",
};

function n(v) {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? x : 0;
}

function haversineKm(a, b) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function findPlace(data, name) {
  return data.places.find((p) => p.name === name) || null;
}

/** Distancia de un viaje (solo ida) en km. */
function tripKm(state, data) {
  if (n(state.kmOverride)) return n(state.kmOverride);
  const home = findPlace(data, state.home);
  const work = findPlace(data, state.work);
  if (!home || !work) return 0;
  return Math.max(haversineKm(home, work) * ROUTE_FACTOR, 1);
}

function fromTable(table, km) {
  for (const [maxKm, price] of table) if (km <= maxKm) return price;
  return table[table.length - 1][1];
}

/** Precio de un boleto de ómnibus (solo ida). */
function busFare(state, data, km) {
  if (n(state.transport && state.transport.busFare)) return n(state.transport.busFare);
  const home = findPlace(data, state.home);
  const work = findPlace(data, state.work);
  const inMvd = (p) => !p || p.dept === "MVD";
  if (inMvd(home) && inMvd(work)) return data.prices.busUrban;
  if (inMvd(home) !== inMvd(work)) return fromTable(data.prices.busSuburbanRings, km);
  return fromTable(data.prices.busRoadSegments, km);
}

/** Costo de ir y volver un día con un medio de transporte. */
function dayTransportCost(method, state, data, km) {
  const t = state.transport || {};
  const fuel = n(t.fuelPrice) || data.prices.fuel;
  switch (method) {
    case "bus":
      return 2 * busFare(state, data, km);
    case "car":
      return 2 * km * (n(t.carConsumption) / 100) * fuel + 2 * km * n(t.carWearPerKm) + n(t.parking) + n(t.tolls);
    case "moto":
      return 2 * km * (n(t.motoConsumption) / 100) * fuel + n(t.motoParking);
    case "taxi":
      return 2 * ((n(t.taxiFlag) || data.prices.taxiFlag) + km * (n(t.taxiPerKm) || data.prices.taxiPerKm));
    default:
      return 0; // bici, caminando
  }
}

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Comidas que caen dentro del horario: almuerzo (13:00) y cena (21:00). */
function mealsInShift(start, end) {
  const s = toMinutes(start);
  let e = toMinutes(end);
  if (s === null || e === null) return 0;
  if (e <= s) e += 24 * 60; // turno que pasa la medianoche
  const covers = (t) => (s < t && e > t) || (s < t + 1440 && e > t + 1440);
  return (covers(13 * 60) ? 1 : 0) + (covers(21 * 60) ? 1 : 0);
}

function mealOutPrice(state, data) {
  const m = state.meals || {};
  if (n(m.outPrice)) return n(m.outPrice);
  const work = findPlace(data, state.work);
  return work && work.zone === "alta" ? data.prices.mealOutHigh : data.prices.mealOutMid;
}

function computeCost(state, data) {
  const km = tripKm(state, data);
  const days = state.schedule || [];
  const meals = state.meals || {};
  const homeMeal = meals.homePrice === "" || meals.homePrice === undefined ? data.prices.mealHome : n(meals.homePrice);
  const outMeal = mealOutPrice(state, data);
  const extraPerMeal = meals.style === "vianda" ? 0 : Math.max(outMeal - homeMeal, 0);

  let transportWeek = 0;
  let commuteMinWeek = 0;
  let mealsWeek = 0;
  let officeDays = 0;
  let homeDays = 0;
  const byMethod = {};

  for (const d of days) {
    if (d.mode === "presencial") {
      officeDays++;
      const c = dayTransportCost(d.method, state, data, km);
      transportWeek += c;
      byMethod[d.method] = (byMethod[d.method] || 0) + c;
      const speed = data.speeds[d.method] || 15;
      commuteMinWeek += (2 * km / speed) * 60;
      mealsWeek += mealsInShift(d.start, d.end) * extraPerMeal;
    } else if (d.mode === "casa") {
      homeDays++;
    }
  }

  const transport = transportWeek * WEEKS_PER_MONTH;
  const food = mealsWeek * WEEKS_PER_MONTH;
  const commuteHours = (commuteMinWeek / 60) * WEEKS_PER_MONTH;

  // Trabajo desde casa: solo cuenta si hay días en casa.
  const h = state.homeOffice || {};
  let homeOffice = 0;
  if (homeDays > 0) {
    const equipment = n(h.equipment) && n(h.equipmentMonths) ? n(h.equipment) / n(h.equipmentMonths) : 0;
    homeOffice = Math.max(equipment + n(h.internet) + n(h.utilities) + n(h.other) - n(h.reimbursement), 0);
  }

  // Contrato.
  const c = state.contract || {};
  const income = n(c.income);
  let contract = 0;
  let lostBenefits = 0;
  if (c.type && c.type !== "dependiente") {
    contract = n(c.contributions) + n(c.accountant) + n(c.otherTaxes);
    if (c.countLostBenefits && income) {
      // Aguinaldo (1/12 del ingreso) y salario vacacional (20 días por año) que no se cobran.
      lostBenefits = income / 12 + (income / 30) * 20 / 12;
    }
  }

  const total = transport + food + homeOffice + contract + lostBenefits;

  return {
    km,
    busFare: busFare(state, data, km),
    mealOutPrice: outMeal,
    officeDays,
    homeDays,
    transport,
    byMethod: Object.fromEntries(Object.entries(byMethod).map(([k, v]) => [k, v * WEEKS_PER_MONTH])),
    food,
    homeOffice,
    contract,
    lostBenefits,
    total,
    annual: total * 12,
    commuteHours,
    income,
    shareOfIncome: income ? total / income : 0,
  };
}

const api = { computeCost, mealsInShift, haversineKm, busFare, tripKm, METHODS, CONTRACTS, WEEKS_PER_MONTH };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.Calc = api;
