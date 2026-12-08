"use strict";

/* global DATA */

(function () {
  const { computeCost, METHODS, CONTRACTS } = window.Calc;
  const STORAGE_KEY = "cuanto-me-cuesta-v2";
  const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  // Estimaciones de ejemplo por tipo de contrato (editables en la página).
  const CONTRACT_DEFAULTS = {
    dependiente: { contributions: 0, accountant: 0, otherTaxes: 0, countLostBenefits: false },
    unipersonal: { contributions: 3400, accountant: 3500, otherTaxes: 0, countLostBenefits: true },
    monotributo: { contributions: 2500, accountant: 0, otherTaxes: 0, countLostBenefits: true },
    sas: { contributions: 3400, accountant: 5000, otherTaxes: 0, countLostBenefits: true },
  };

  const DEFAULTS = {
    workplace: "",
    home: "Malvín",
    work: "Ciudad Vieja",
    kmOverride: "",
    schedule: DAYS.map((_, i) => ({
      mode: i < 5 ? "presencial" : "libre",
      start: "09:00",
      end: "18:00",
      method: "bus",
    })),
    transport: {
      busFare: "", fuelPrice: DATA.prices.fuel, carConsumption: 8, carWearPerKm: 0,
      parking: 0, tolls: 0, motoConsumption: 3, motoParking: 0,
      taxiFlag: DATA.prices.taxiFlag, taxiPerKm: DATA.prices.taxiPerKm,
    },
    meals: { style: "afuera", outPrice: "", homePrice: DATA.prices.mealHome },
    homeOffice: { equipment: 0, equipmentMonths: 36, internet: 0, utilities: 0, other: 0, reimbursement: 0 },
    contract: { type: "dependiente", income: "", ...CONTRACT_DEFAULTS.dependiente },
  };

  const form = document.getElementById("form");
  const result = document.getElementById("result");
  const scheduleEl = document.getElementById("schedule");

  const clone = (o) => JSON.parse(JSON.stringify(o));
  let state = load();

  // ---------- Estado ----------

  function merge(base, extra) {
    const out = clone(base);
    if (!extra || typeof extra !== "object") return out;
    for (const k of Object.keys(base)) {
      if (!(k in extra)) continue;
      if (Array.isArray(base[k])) {
        if (Array.isArray(extra[k]) && extra[k].length === base[k].length) {
          out[k] = base[k].map((d, i) => ({ ...d, ...extra[k][i] }));
        }
      } else if (base[k] && typeof base[k] === "object") {
        out[k] = { ...base[k], ...extra[k] };
      } else {
        out[k] = extra[k];
      }
    }
    return out;
  }

  function load() {
    const hash = location.hash.slice(1);
    if (hash) {
      try { return merge(DEFAULTS, JSON.parse(decodeURIComponent(escape(atob(hash))))); } catch (_) { /* enlace inválido */ }
    }
    try { return merge(DEFAULTS, JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch (_) { /* sin datos */ }
    return clone(DEFAULTS);
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* almacenamiento bloqueado */ }
  }

  function getPath(path) {
    return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), state);
  }
  function setPath(path, value) {
    const keys = path.split(".");
    let o = state;
    keys.slice(0, -1).forEach((k) => { o = o[k]; });
    o[keys[keys.length - 1]] = value;
  }

  // ---------- Formato ----------

  const money = new Intl.NumberFormat("es-UY", { style: "currency", currency: "UYU", maximumFractionDigits: 0 });
  const fmt = (x) => money.format(Math.round(x));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Formulario ----------

  function placeOptions() {
    const groups = { MVD: "Montevideo", CAN: "Canelones", SJ: "San José" };
    return Object.entries(groups).map(([dept, label]) => {
      const opts = DATA.places.filter((p) => p.dept === dept)
        .map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`).join("");
      return `<optgroup label="${label}">${opts}</optgroup>`;
    }).join("");
  }

  function buildSchedule() {
    const methodOpts = Object.entries(METHODS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
    scheduleEl.innerHTML = DAYS.map((day, i) => `
      <div class="day" data-i="${i}">
        <span class="day-name">${day}</span>
        <select data-day="${i}" data-key="mode" aria-label="${day}: modalidad">
          <option value="presencial">Voy al trabajo</option>
          <option value="casa">Desde casa</option>
          <option value="libre">No trabajo</option>
        </select>
        <input type="time" data-day="${i}" data-key="start" aria-label="${day}: entrada">
        <input type="time" data-day="${i}" data-key="end" aria-label="${day}: salida">
        <select data-day="${i}" data-key="method" aria-label="${day}: transporte">${methodOpts}</select>
      </div>`).join("");
  }

  function fillForm() {
    document.querySelectorAll(".place-select").forEach((s) => { s.innerHTML = placeOptions(); });
    document.getElementById("contractType").innerHTML =
      Object.entries(CONTRACTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
    buildSchedule();

    form.querySelectorAll("[name]").forEach((el) => {
      const v = getPath(el.name);
      if (el.type === "radio") el.checked = el.value === v;
      else if (el.type === "checkbox") el.checked = !!v;
      else el.value = v ?? "";
    });
    scheduleEl.querySelectorAll("[data-day]").forEach((el) => {
      el.value = state.schedule[el.dataset.day][el.dataset.key];
    });
    document.getElementById("updated").textContent = DATA.updated;
  }

  // ---------- Resultado ----------

  function render() {
    const r = computeCost(state, DATA);
    const place = String(state.workplace || "").trim();
    document.getElementById("titlePlace").textContent = place ? "en " + place : "aquí";
    document.title = `¿Cuánto me cuesta trabajar ${place ? "en " + place : "aquí"}?`;

    scheduleEl.querySelectorAll(".day").forEach((row) => {
      const d = state.schedule[row.dataset.i];
      row.classList.toggle("off", d.mode === "libre");
      row.querySelectorAll('input[type="time"]').forEach((t) => { t.disabled = d.mode === "libre"; });
      row.querySelector('[data-key="method"]').disabled = d.mode !== "presencial";
    });

    const isDep = state.contract.type === "dependiente";
    document.getElementById("contractExtra").hidden = isDep;
    document.getElementById("contractHint").textContent = isDep
      ? "Como empleado, los aportes ya salen de tu sueldo y no son un gasto extra de ir a trabajar, y cobrás aguinaldo y salario vacacional."
      : "";

    const home = DATA.places.find((p) => p.name === state.home);
    const work = DATA.places.find((p) => p.name === state.work);
    document.getElementById("kmHint").textContent = state.kmOverride
      ? `Usando ${r.km} km por viaje.`
      : `Estimado: ${r.km.toFixed(1)} km por viaje entre ${home ? home.name : "?"} y ${work ? work.name : "?"}. Si sabés la distancia real, ponela arriba.`;
    document.getElementById("mealHint").textContent = state.meals.style === "vianda"
      ? "Con vianda, comer en el trabajo cuesta lo mismo que en casa."
      : `Comer afuera en ${work ? work.name : "la zona"}: unos ${fmt(r.mealOutPrice)} por comida (zona de precios ${work && work.zone === "alta" ? "altos" : "medios"}).`;

    const lines = [
      ["Transporte", r.transport, r.officeDays ? `${r.officeDays} días presenciales por semana` : "Sin días presenciales"],
      ["Comida", r.food, state.meals.style === "vianda" ? "Llevás vianda" : "Lo que pagás de más por comer afuera"],
      ["Trabajo desde casa", r.homeOffice, r.homeDays ? `${r.homeDays} días por semana en casa` : "Sin días en casa"],
    ];
    if (!isDep) {
      lines.push(["Contrato (aportes, contador, impuestos)", r.contract, CONTRACTS[state.contract.type]]);
      if (r.lostBenefits) lines.push(["Aguinaldo y vacacional que no cobrás", r.lostBenefits, "Promedio por mes"]);
    }

    const max = Math.max(...lines.map((l) => l[1]), 1);
    const rows = lines.map(([label, v, note]) => `
      <li>
        <div class="line"><span>${label}</span><strong>${fmt(v)}</strong></div>
        <div class="meter"><span style="width:${(v / max) * 100}%"></span></div>
        <small>${esc(note)}</small>
      </li>`).join("");

    const hours = Math.round(r.commuteHours);
    const placeTxt = place ? `en ${esc(place)}` : "aquí";

    result.innerHTML = `
      <p class="q">¿Cuánto me cuesta trabajar ${placeTxt}?</p>
      <p class="big">${fmt(r.total)}<span> por mes</span></p>
      <p class="sub">${fmt(r.annual)} por año${r.income ? ` · ${Math.round(r.shareOfIncome * 100)} % de tu ingreso` : ""}</p>
      <ul class="breakdown">${rows}</ul>
      ${hours ? `<p class="time">Además pasás unas <strong>${hours} horas por mes</strong> viajando.</p>` : ""}
    `;
  }

  // ---------- Eventos ----------

  function onChange(e) {
    const el = e.target;
    if (el.dataset.day !== undefined) {
      state.schedule[el.dataset.day][el.dataset.key] = el.value;
    } else if (el.name) {
      if (el.type === "radio" && !el.checked) return;
      let v;
      if (el.type === "checkbox") v = el.checked;
      else if (el.type === "number") v = el.value === "" ? "" : Number(el.value);
      else v = el.value;
      setPath(el.name, v);
      if (el.name === "contract.type" && e.type === "change") {
        Object.assign(state.contract, CONTRACT_DEFAULTS[v]);
        fillForm();
      }
    } else {
      return;
    }
    save();
    render();
  }

  form.addEventListener("input", onChange);
  form.addEventListener("change", onChange);

  document.getElementById("reset").addEventListener("click", () => {
    state = clone(DEFAULTS);
    history.replaceState(null, "", location.pathname);
    save();
    fillForm();
    render();
  });

  document.getElementById("share").addEventListener("click", async (e) => {
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    const url = location.origin + location.pathname + "#" + encoded;
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = "¡Enlace copiado!";
    } catch (_) {
      history.replaceState(null, "", "#" + encoded);
      btn.textContent = "Enlace en la barra de direcciones";
    }
    setTimeout(() => { btn.textContent = "Copiar enlace"; }, 2000);
  });

  fillForm();
  render();
})();
