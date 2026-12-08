"use strict";

// Precios y lugares de referencia. Revisar y actualizar periódicamente.
// Todos los montos en pesos uruguayos (UYU).
const DATA = {
  updated: "diciembre 2026",

  prices: {
    // Intendencia de Montevideo, vigente desde el 5/1/2026 (boleto común 1 hora con STM).
    busUrban: 52,
    // MTOP, tarifas suburbanas desde el 1/12/2026: anillos desde Montevideo (km máximos → precio).
    busSuburbanRings: [
      [32, 110], [40, 131], [52, 143], [60, 158], [72, 176], [84, 200], [96, 218],
    ],
    // Viaje de un tramo dentro de Canelones o San José, por km (carretero).
    busRoadSegments: [
      [8, 61], [16, 72], [24, 87], [28, 91], [36, 97], [44, 107], [52, 132], [60, 143],
    ],
    // ANCAP, nafta Súper 95 desde el 1/12/2026.
    fuel: 87.01,
    // Estimaciones (editables en la página).
    taxiFlag: 80,
    taxiPerKm: 45,
    mealOutHigh: 650,   // almuerzo en zona de oficinas cara
    mealOutMid: 480,    // almuerzo en zona media
    mealHome: 220,      // costo de una comida cocinada en casa
  },

  // Velocidad promedio puerta a puerta (km/h) para estimar el tiempo de viaje.
  speeds: { bus: 15, car: 25, moto: 28, taxi: 25, bike: 14, walk: 5 },

  // Lugares con coordenadas aproximadas. zone: "alta" = comer afuera es más caro.
  places: [
    // Montevideo
    { name: "Ciudad Vieja", dept: "MVD", lat: -34.907, lon: -56.207, zone: "alta" },
    { name: "Centro", dept: "MVD", lat: -34.905, lon: -56.191, zone: "alta" },
    { name: "Barrio Sur", dept: "MVD", lat: -34.911, lon: -56.184, zone: "media" },
    { name: "Cordón", dept: "MVD", lat: -34.900, lon: -56.177, zone: "alta" },
    { name: "Palermo", dept: "MVD", lat: -34.911, lon: -56.172, zone: "media" },
    { name: "Parque Rodó", dept: "MVD", lat: -34.913, lon: -56.163, zone: "media" },
    { name: "Punta Carretas", dept: "MVD", lat: -34.922, lon: -56.158, zone: "alta" },
    { name: "Pocitos", dept: "MVD", lat: -34.909, lon: -56.146, zone: "alta" },
    { name: "Tres Cruces", dept: "MVD", lat: -34.894, lon: -56.166, zone: "alta" },
    { name: "Parque Batlle", dept: "MVD", lat: -34.895, lon: -56.155, zone: "media" },
    { name: "La Blanqueada", dept: "MVD", lat: -34.887, lon: -56.155, zone: "media" },
    { name: "Buceo / WTC", dept: "MVD", lat: -34.903, lon: -56.135, zone: "alta" },
    { name: "Malvín", dept: "MVD", lat: -34.889, lon: -56.105, zone: "media" },
    { name: "Malvín Norte", dept: "MVD", lat: -34.874, lon: -56.110, zone: "media" },
    { name: "Punta Gorda", dept: "MVD", lat: -34.894, lon: -56.080, zone: "media" },
    { name: "Carrasco", dept: "MVD", lat: -34.884, lon: -56.052, zone: "alta" },
    { name: "Carrasco Norte", dept: "MVD", lat: -34.870, lon: -56.060, zone: "media" },
    { name: "La Comercial", dept: "MVD", lat: -34.887, lon: -56.170, zone: "media" },
    { name: "Aguada", dept: "MVD", lat: -34.889, lon: -56.188, zone: "media" },
    { name: "Goes", dept: "MVD", lat: -34.881, lon: -56.178, zone: "media" },
    { name: "Jacinto Vera", dept: "MVD", lat: -34.877, lon: -56.165, zone: "media" },
    { name: "Reducto", dept: "MVD", lat: -34.874, lon: -56.187, zone: "media" },
    { name: "Brazo Oriental", dept: "MVD", lat: -34.866, lon: -56.173, zone: "media" },
    { name: "Unión", dept: "MVD", lat: -34.872, lon: -56.140, zone: "media" },
    { name: "Maroñas", dept: "MVD", lat: -34.864, lon: -56.120, zone: "media" },
    { name: "Flor de Maroñas", dept: "MVD", lat: -34.852, lon: -56.130, zone: "media" },
    { name: "Cerrito", dept: "MVD", lat: -34.850, lon: -56.165, zone: "media" },
    { name: "Casavalle", dept: "MVD", lat: -34.838, lon: -56.172, zone: "media" },
    { name: "Piedras Blancas", dept: "MVD", lat: -34.828, lon: -56.148, zone: "media" },
    { name: "Manga", dept: "MVD", lat: -34.805, lon: -56.135, zone: "media" },
    { name: "Punta de Rieles", dept: "MVD", lat: -34.838, lon: -56.105, zone: "media" },
    { name: "Prado", dept: "MVD", lat: -34.860, lon: -56.201, zone: "media" },
    { name: "Paso Molino", dept: "MVD", lat: -34.861, lon: -56.214, zone: "media" },
    { name: "Belvedere", dept: "MVD", lat: -34.857, lon: -56.226, zone: "media" },
    { name: "La Teja", dept: "MVD", lat: -34.868, lon: -56.231, zone: "media" },
    { name: "Cerro", dept: "MVD", lat: -34.885, lon: -56.255, zone: "media" },
    { name: "Sayago", dept: "MVD", lat: -34.835, lon: -56.215, zone: "media" },
    { name: "Peñarol", dept: "MVD", lat: -34.822, lon: -56.198, zone: "media" },
    { name: "Colón", dept: "MVD", lat: -34.800, lon: -56.218, zone: "media" },
    { name: "Lezica", dept: "MVD", lat: -34.790, lon: -56.230, zone: "media" },
    { name: "Paso de la Arena", dept: "MVD", lat: -34.830, lon: -56.290, zone: "media" },
    { name: "Santiago Vázquez", dept: "MVD", lat: -34.790, lon: -56.350, zone: "media" },
    // Área metropolitana
    { name: "Zonamerica", dept: "MVD", lat: -34.847, lon: -56.033, zone: "alta" },
    { name: "Aeropuerto de Carrasco", dept: "CAN", lat: -34.838, lon: -56.031, zone: "alta" },
    { name: "Ciudad de la Costa (Solymar)", dept: "CAN", lat: -34.845, lon: -55.987, zone: "media" },
    { name: "Lagomar", dept: "CAN", lat: -34.836, lon: -55.968, zone: "media" },
    { name: "El Pinar", dept: "CAN", lat: -34.795, lon: -55.890, zone: "media" },
    { name: "Barros Blancos", dept: "CAN", lat: -34.752, lon: -56.003, zone: "media" },
    { name: "Pando", dept: "CAN", lat: -34.717, lon: -55.958, zone: "media" },
    { name: "Toledo", dept: "CAN", lat: -34.740, lon: -56.090, zone: "media" },
    { name: "La Paz", dept: "CAN", lat: -34.760, lon: -56.226, zone: "media" },
    { name: "Las Piedras", dept: "CAN", lat: -34.726, lon: -56.219, zone: "media" },
    { name: "Progreso", dept: "CAN", lat: -34.666, lon: -56.219, zone: "media" },
    { name: "Canelones (ciudad)", dept: "CAN", lat: -34.522, lon: -56.278, zone: "media" },
    { name: "Santa Lucía", dept: "CAN", lat: -34.453, lon: -56.391, zone: "media" },
    { name: "Atlántida", dept: "CAN", lat: -34.772, lon: -55.760, zone: "media" },
    { name: "Ciudad del Plata", dept: "SJ", lat: -34.765, lon: -56.385, zone: "media" },
    { name: "Libertad", dept: "SJ", lat: -34.633, lon: -56.619, zone: "media" },
    { name: "San José de Mayo", dept: "SJ", lat: -34.338, lon: -56.713, zone: "media" },
  ],
};

if (typeof module !== "undefined" && module.exports) module.exports = { DATA };
