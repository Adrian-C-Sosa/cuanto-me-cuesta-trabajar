# ¿Cuánto me cuesta trabajar aquí?

Una página web que responde, en pesos uruguayos, **cuánto te cuesta por mes trabajar en un lugar**.

## Qué datos pide

1. **El trabajo:** nombre del lugar o empresa.
2. **Ubicaciones:** dónde vivís y dónde queda el trabajo (barrios de Montevideo y ciudades de Canelones y San José). La distancia se estima sola y se puede corregir a mano.
3. **Días, horarios y transporte:** para cada día, si vas al trabajo, trabajás desde casa o no trabajás; el horario de entrada y salida; y el medio de transporte (ómnibus, auto, moto, taxi/app, bici o caminando).
4. **Comida:** si comprás comida cerca del trabajo o llevás vianda. El horario define si almorzás (13 h) o cenás (21 h) en el trabajo, y el precio de comer afuera depende de la zona.
5. **Trabajo desde casa:** equipamiento, internet, luz y otros gastos que no te cubre el empleador.
6. **Contrato laboral:** empleado, unipersonal, monotributo o SAS. Para los independientes suma aportes, contador, impuestos y, si querés, el aguinaldo y salario vacacional que no cobrás.

## Qué calcula

- El costo total por mes y por año, con el detalle por rubro.
- Qué parte de tu ingreso se va en trabajar (si lo cargás).
- Cuántas horas por mes pasás viajando.

## Precios de referencia (diciembre 2026)

Están en `data.js` para actualizarlos fácil:

- Boleto STM 1 hora en Montevideo: $ 52 (Intendencia de Montevideo, desde el 5/1/2026).
- Tarifas suburbanas por anillos y tramos (MTOP, desde el 1/12/2026).
- Nafta Súper 95: $ 87,01 por litro (desde el 1/12/2026).
- Comida afuera, taxi, aportes y contador: estimaciones editables en la página.

## Usarla

No necesita instalación: abrí `index.html` en el navegador. Los datos se guardan solo en tu navegador, y "Copiar enlace" genera un link con tu cálculo.

Para publicarla con GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root** (en repositorios privados, Pages requiere un plan pago de GitHub).

## Pruebas

```sh
node test.js
```

## Archivos

- `index.html`: la página.
- `styles.css`: estilos, con modo oscuro automático.
- `data.js`: precios y lugares de referencia.
- `calc.js`: el cálculo, sin dependencias del navegador.
- `app.js`: la interfaz.
- `test.js`: pruebas del cálculo.
