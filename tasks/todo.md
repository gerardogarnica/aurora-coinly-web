# Plan: web de Coinly 2.0

**Fecha:** 2026-12-28
**Estado:** aprobado el 2026-12-28. Fases 0 a 3 programadas en `feature/coinly-2.0`. Falta probarlas contra `staging`; sigue la fase 4.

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

- [x] Aprobar las pantallas nuevas: acceso, perfil provisional y botón de perfil en el menú de escritorio (2026-12-28)
- [ ] Iniciar sesión con una cuenta real de `staging`
- [x] Publicar la rama
- [ ] Con aprobación, fusionarla en `staging`

**Listo cuando:** se inicia sesión contra la API de `staging` y se ve el armazón en móvil y escritorio.

## Fase 1: categorías, cuentas y métodos de pago

- [x] Categorías: lista, detalle, crear, editar, mover, archivar, reactivar y catálogo sugerido
- [x] Cuentas: lista, detalle con historial, transferir
- [x] Métodos: lista, predeterminado, archivar, reactivar. Línea de tiempo de cortes y pagos
- [x] Dibujar crear cuenta, editar cuenta, ajustar saldo y crear método
- [x] Aprobar esos dibujos (2026-12-28)
- [x] Cuentas: crear, editar, ajustar saldo, archivar, ver y reactivar archivadas
- [x] Métodos: crear y editar, contado y crédito
- [ ] Confirmar que la API con COI-19 a COI-24 está en `staging` y que `pnpm api:check` pasa

**Listo cuando:** una persona nueva carga el catálogo y crea sus cuentas y métodos sin ayuda.

## Fase 2: transacciones

- [x] Dibujar y aprobar las siete pantallas de movimientos (2026-12-28)
- [x] Registrar gasto e ingreso, y planificar
- [x] Lista con filtros por estado, cuenta, método y categoría
- [x] Confirmar, editar, anular, eliminar planificadas, pagar varias a crédito y deshacer un pago

**Listo cuando:** se registra un gasto desde el móvil en menos de diez segundos y cada acción actualiza los saldos.

## Fase 3: inicio

- [x] «Te quedan», monedas por categoría y lo que viene
- [x] Decidir quién calcula «Te quedan»: por ahora la web (2026-12-28)
- [x] La API entrega las cifras: el inicio usa `GET /dashboard` en vez de cuatro llamadas (2026-12-29)

## Fase 4: plan y presupuestos

COI-19 a COI-24 están en el `staging` de la API desde el 2026-12-29.

- [x] Tipo de gasto en las subcategorías (adelantado a la fase 1: la API lo exige al crearlas)
- [x] Presupuestos mensuales, metas anuales, aportes de ahorro e ingreso esperado
- [x] Plan del mes
- [x] Aporte del mes en la lista de cuentas
- [ ] Mostrar a la persona usuaria las pantallas que no estaban dibujadas: ahorro del mes, ingreso esperado, crear presupuesto, meta y aporte, estados vacíos

## Fase 5: salida a producción

- [x] Accesibilidad y estados de carga, vacío y error de todas las pantallas
- [ ] Prueba con un lector de pantalla real (VoiceOver o TalkBack) en un teléfono
- [x] Web nueva en `staging` (PR #5, 2026-12-29)
- [x] Rutas nuevas de la API, `/api/v1/coinly`, y aviso al superar el límite de intentos de acceso
- [ ] Una sola salida a `staging` con el inicio nuevo y las rutas nuevas (decidido el 2026-12-30):
  1. La API publica `feature/production-readiness`, con `ASPNETCORE_FORWARDEDHEADERS_ENABLED=true` en el servidor
  2. `pnpm api:check` contra `staging`: los tipos salen de una copia local de esa rama
  3. Fusionar enseguida la PR de la web. Entre los pasos 1 y 3, la web de `staging` no funciona
- [ ] HSTS en la web y en la API
- [ ] Recorrido completo contra `staging`, con una cuenta real
- [ ] Despliegue conjunto con la API y plan de vuelta atrás
- [ ] Fusionar en `main` a la vez que se despliega la API

## En cada fase

- Las pantallas sin diseño se dibujan y aprueban antes de programarlas: acceso, perfil, ingreso, planificar, pagar la Visa, crear cuenta y método, transacciones en escritorio.
- Cada pantalla lleva tests de su flujo principal y de sus errores.

## Riesgos

- **La rama `feature/coinly-2.0` no funciona con la API actual de `staging`,** que aún usa `/aurora/coinly`. No fusionarla antes que la API.
- **La API sigue cambiando.** Los tipos generados avisan al compilar.
- **El dashboard nuevo rompe la web de Angular.** Sigue en producción y usa la respuesta antigua: allí la API y la web nueva tienen que salir a la vez.
- **El registro abierto no existe en la API.** Sin él, las cuentas nuevas se crean a mano.
- **CORS.** `staging` acepta `https://app.staging.coinly.biz` (comprobado). Producción acepta `https://app.coinly.biz` (comprobado el 2026-12-29).
- **La API no tiene cierre de sesión.** La web borra los tokens del navegador, pero el de renovación sigue siendo válido en la API hasta que caduca.

## Revisión de la fase 0 (2026-12-28)

- Angular se retiró en un commit propio; `angular-final` está en GitHub.
- Comprobado: lint, compilación, 46 tests, tipos al día con la API de `staging` y recorrido de acceso a 320, 390 y 1280 px contra una API simulada.
- El recorrido en el navegador encontró un fallo que los tests no veían: sin `VITE_API_BASE_URL`, las llamadas iban a `undefined/…`. Corregido y con test.
- Los logos de la marca anterior se borraron el 2026-12-30, al poner el icono nuevo (pila de monedas).

## Revisión de la fase 1 (2026-12-28)

- Categorías, cuentas y métodos completos. Falta probarlos contra `staging`, cuando reciba la rama de la API.
- Comprobado: lint, compilación, 111 tests y recorrido a 320, 390 y 1280 px contra una copia local de la API de `feature/budget-redesign` con una base de datos desechable: crear, editar y archivar categorías, transferir y cambiar el método predeterminado. También una persona nueva, desde cero hasta su primera cuenta, su método de contado y su tarjeta.
- El navegador encontró un fallo que los tests no veían: al archivar una cuenta, a veces se quedaba en su detalle. Corregido.
- **Pendiente en la API:** su «hoy» es el de UTC. Desde las 19:00 de Ecuador, «ayer» queda fuera del plazo para ajustar un saldo, así que la web no lo ofrece a esa hora.
- Los aportes de ahorro («Faltan 50.00») llegan con la fase 4, y el botón «Pagar» de la Visa, con la fase 2.

## Revisión de la fase 2 (2026-12-28)

- Movimientos completos: lista, filtros, búsqueda, detalle, registrar, planificar, confirmar, editar, pagar la tarjeta, deshacer un pago, anular y eliminar.
- Comprobado: lint, compilación, tests y recorrido a 320, 390 y 1280 px contra una copia local de la API de `feature/budget-redesign`. Diez acciones, cada una con su resultado y su saldo leídos en la API.
- El navegador encontró dos fallos: al eliminar se volvía a pedir el movimiento borrado, y un nombre de categoría se partía a 320 px. Corregidos.
- **Corregido de la fase 1:** la web aceptaba nombres de 1 o 2 letras y la API exige 3.
- **Sin dibujo previo, por revisar:** editar un movimiento (reutiliza el formulario de registrar), elegir el mes, «Agregar una nota» y los planificados de meses anteriores que siguen sin confirmar.
- La medida de «menos de diez segundos» falta comprobarla con una persona y su móvil. El recorrido mínimo es escribir el monto, tocar la categoría y guardar.

## Revisión de la fase 3 (2026-12-28)

- Inicio completo en móvil, tableta y escritorio, con los dibujos aprobados. «Te quedan» = cuentas del día a día menos todo lo que se debe a crédito, venza cuando venza.
- Comprobado: lint, compilación, tests y recorrido a 320, 390, 768, 1280 y 1920 px contra la copia local de la API: confirmar un planificado y comprar a crédito cambian la cifra y las monedas.
- «Lo que viene» mira 60 días adelante e incluye lo planificado que quedó sin confirmar.
- Si falla la carga de una parte, no se muestra ninguna cifra: sería falsa sin parecerlo.
- **Sin dibujo previo, por revisar:** quien aún no tiene cuentas, un mes sin gastos y «Te faltan», cuando se debe más de lo que hay.

## Revisión de la fase 4 (2026-12-28)

- Plan del mes, presupuestos, metas, aportes e ingreso esperado completos en `src/features/plan/`. Ya no quedan pantallas «en construcción».
- Comprobado: lint, compilación, 184 tests y recorrido a 320, 390, 1280 y 1920 px contra una copia local de la API de `feature/budget-redesign`: cambiar, crear, terminar y eliminar presupuestos y metas, pasar un gasto a ocasional, apartar ahorro, cambiar el ingreso y dos monedas. Las cifras se compararon con las de la API.
- Los tests encontraron un fallo: al reabrir algo recién guardado, el formulario podía volver a enviar el último mes anterior. Corregido.
- `cn` descartaba `text-nota` y `text-cuerpo` si les seguía un color. Corregido en `src/lib/utils.ts`; también afectaba a la lista de movimientos y al inicio.
- La vista previa del aporte de una meta repite el cálculo de la API (`lib/goal-share.ts`). Si la API cambia ese reparto, hay que cambiarlo ahí.

## Revisión de accesibilidad y estados (2026-12-28)

- El acceso y 34 direcciones revisadas con axe (WCAG 2.2 A y AA): en móvil con datos, sin datos, cargando y con la API caída; en escritorio, con datos. Queda un aviso, un falso positivo en las monedas del inicio: junta el nombre y el monto sin el espacio.
- También con teclado, sin conexión, con las hojas abiertas y con el texto al 150 %. No se probó con un lector de pantalla real.
- Fallos corregidos:
  - Sin conexión, guardar dejaba el botón bloqueado y las listas cargaban sin fin. React Query espera en silencio por defecto; ahora falla y se explica (`networkMode: 'always'`).
  - Si fallaba la carga al editar una cuenta, un método o una categoría, en móvil no quedaba título ni salida. `FormGate` los conserva en todos los formularios.
  - `/cuentas/:id` quedaba en blanco en móvil mientras cargaba o si fallaba.
  - Si fallaba una actualización, algunas pantallas escondían lo que ya mostraban. Ahora lo conservan y un aviso dice que puede no estar al día.
  - Un presupuesto o una meta que ya no existe ofrecía «Reintentar». Ahora ofrece volver.
  - La pestaña del navegador decía siempre «Coinly» y el foco se quedaba en el menú al cambiar de pantalla.

## Revisión del inicio con el dashboard de la API (2026-12-29)

- Una llamada en vez de cuatro. La API calcula «Te quedan», el gasto por categoría y lo que viene; la web elige la moneda principal (la de la primera cuenta del día a día) y pone los textos.
- Cambia lo acordado: la deuda cuenta aunque tenga más de un año, y los pagos de la tarjeta a más de 60 días no salen en «Lo que viene».
- La pantalla de pagar y los planificados atrasados tampoco se limitan ya a un año: si no, el inicio diría que se debe algo que no se podría pagar.
- Comprobado: lint, compilación, 191 tests y recorrido en móvil y escritorio contra una copia local de la API de `staging`. Las cifras coinciden con la suma de cuentas y movimientos, antes y después de confirmar un planificado.
