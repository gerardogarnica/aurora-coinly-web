# Plan: web de Coinly 2.0

**Fecha:** 2026-12-28
**Estado:** aprobado el 2026-12-28. Fase 0 en curso, en `feature/coinly-2.0`.

## Decisiones tomadas

- Mismo repositorio, en una rama nueva desde `main` que reemplaza la web Angular. El código anterior queda en el historial y en una etiqueta.
- React + Vite, el stack de Flowboard: TypeScript, Tailwind v4, shadcn/Base UI, React Query, Zustand, react-hook-form + zod, Vitest + MSW, pnpm.
- Diseño «Monedas, pátina y oro» (`.interface-design/system.md`), móvil primero.
- La API y la web nueva salen juntas a producción. Sin compatibilidad con la API anterior.

## Fase 0: base

- [x] Etiquetar `main`, crear la rama y retirar el código Angular en un commit propio
- [x] Adaptar lo que se conserva y menciona Angular: agentes, `CLAUDE.md`, `README.md`, `Dockerfile`, `build.yml`
- [x] Crear el proyecto con las versiones y la configuración de Flowboard (lint, tests, alias `@/`, `CLAUDE.md`)
- [x] Tokens de color, Gabarito y piezas propias: `Coin`, `Box`, `CoinStack`, `AmountBar`, `Money`, `PageHeader`, menú móvil y de escritorio
- [x] `formatMoney` y fechas (`shared/lib/dates`) únicos. Fechas `YYYY-MM-DD` sin pasar por UTC
- [x] Cliente HTTP con renovación de sesión, `apiPath`, `queryKeys`, `getErrorMessage`, traídos de Flowboard
- [x] Tipos generados desde el OpenAPI de la API, con un comando que falle si hay desfase
- [x] Acceso, rutas protegidas y cierre de sesión
- [x] Docker, nginx y CI (lint, build, tests en trabajos paralelos)

- [ ] Aprobar las pantallas nuevas: acceso, perfil provisional y botón de perfil en el menú de escritorio
- [ ] Iniciar sesión con una cuenta real de `staging`
- [ ] Publicar la rama y, con aprobación, fusionarla en `staging`

**Listo cuando:** se inicia sesión contra la API de `staging` y se ve el armazón en móvil y escritorio.

## Fase 1: categorías, cuentas y métodos de pago

- [ ] Categorías: lista, detalle, crear, editar, mover, archivar, reactivar y catálogo sugerido
- [ ] Cuentas: lista, detalle con historial, crear, editar, transferir, ajustar saldo, archivar
- [ ] Métodos: contado y crédito, predeterminado, archivar. Línea de tiempo de cortes y pagos

**Listo cuando:** una persona nueva carga el catálogo y crea sus cuentas y métodos sin ayuda.

## Fase 2: transacciones

- [ ] Registrar gasto e ingreso, y planificar
- [ ] Lista con filtros por estado, cuenta, método y categoría
- [ ] Confirmar, editar, anular, eliminar planificadas, pagar varias a crédito y deshacer un pago

**Listo cuando:** se registra un gasto desde el móvil en menos de diez segundos y cada acción actualiza los saldos.

## Fase 3: inicio

- [ ] «Te quedan», monedas por categoría y lo que viene
- [ ] Decidir si «Te quedan» lo calcula la web o lo entrega la API con el rediseño del dashboard

## Fase 4: plan y presupuestos

Depende de COI-19 a COI-24 en la API.

- [ ] Tipo de gasto en las subcategorías
- [ ] Presupuestos mensuales, metas anuales, aportes de ahorro e ingreso esperado
- [ ] Plan del mes

## Fase 5: salida a producción

- [ ] Recorrido completo en móvil y escritorio, accesibilidad y estados de carga, vacío y error
- [ ] Despliegue conjunto con la API y plan de vuelta atrás
- [ ] Fusionar en `main` a la vez que se despliega la API

## En cada fase

- Las pantallas sin diseño se dibujan y aprueban antes de programarlas: acceso, perfil, ingreso, planificar, pagar la Visa, crear cuenta y método, transacciones en escritorio.
- Cada pantalla lleva tests de su flujo principal y de sus errores.

## Riesgos

- **La API sigue cambiando.** Los tipos generados avisan al compilar.
- **Presupuestos y dashboard aún no están listos en la API.** Por eso van al final.
- **El registro abierto no existe en la API.** Sin él, las cuentas nuevas se crean a mano.
- **CORS.** `staging` acepta `https://app.staging.coinly.biz` (comprobado). Falta comprobar producción antes de salir.
- **La API no tiene cierre de sesión.** La web borra los tokens del navegador, pero el de renovación sigue siendo válido en la API hasta que caduca.

## Revisión de la fase 0 (2026-12-28)

- Angular se retiró en un commit propio; `angular-final` está en GitHub.
- Comprobado: lint, compilación, 46 tests, tipos al día con la API de `staging` y recorrido de acceso a 320, 390 y 1280 px contra una API simulada.
- El recorrido en el navegador encontró un fallo que los tests no veían: sin `VITE_API_BASE_URL`, las llamadas iban a `undefined/…`. Corregido y con test.
- Los logos de `public/` son de la marca anterior y no se usan. Falta el icono nuevo.
