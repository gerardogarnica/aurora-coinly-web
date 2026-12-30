# Coinly 2.0: sistema visual

Dirección **Monedas**, paleta **Pátina y oro**. Elegida el 2026-12-28.
Prototipos: https://claude.ai/artifact/KcG2KQqQ8cLV7uQiSKRbUk

Es la guía de la web nueva (React + Vite, el stack de Flowboard). No aplica a la web Angular actual, que queda congelada.

## Idea

El dinero se ve como monedas. La forma dice qué es cada cosa:

| Forma | Significa |
|---|---|
| **Moneda** (círculo) | Un gasto, un ingreso o una categoría |
| **Caja** (cuadrado redondeado) | Un lugar donde se guarda el dinero o un medio de pago |
| **Pila** (moneda con otra detrás) | Varias categorías agrupadas: «4 más», «Ver todas» |
| **Barra** (color sólido, contorno `tinta`) | Una cantidad: presupuesto, meta o parte del plan |

La cara de la moneda dice el **estado** de un movimiento: llena = pagado, media = por pagar, contorno punteado = planificado. No usar ese relleno para porcentajes; para eso está la barra. Las barras no llevan rayas ni texturas: parecen una escala que no existe.

**Icono de Coinly:** la pila, con una C en la moneda de oro (`public/favicon.svg`). Es el mismo dibujo en modo claro y oscuro. En el móvil va sobre `patina`, con la moneda de atrás en `patina-pila`.

## Color

| Token | Valor | Uso |
|---|---|---|
| `tinta` | `#0c2b2c` | Texto, contornos, menú, opción activa |
| `tinta-suave` | `#4b6564` | Texto secundario |
| `patina` | `#a4e2cf` | Cabecera y etiquetas |
| `patina-clara` | `#ebf3f0` | Fila abierta, separadores |
| `patina-pila` | `#e3efeb` | Monedas agrupadas |
| `borde` | `#cbdcd7` | Contorno de controles en reposo |
| `papel` | `#ffffff` | Fondo |
| `oro` | `#ffc72e` | Solo la acción principal, siempre con contorno `tinta` |
| `ingreso` | `#08744a` | Montos que entran, con «+» |
| `exceso` | `#ad3216` texto, `#cf4022` barra | Solo lo que supera un presupuesto o es un error |

- Los gastos van en `tinta`, nunca en rojo.
- Partes del plan: fijos `#0c2b2c`, variables `#3f827a`, ocasionales `#7cc3b0`, ahorro `#c3eadd`, libre blanco.
- Los colores de categorías y cuentas salen de la API y se aclaran para que `tinta` se lea encima (contraste mínimo 4.5:1).

## Tipografía

Gabarito, con cifras tabulares. Pesos: 800 cifra principal y títulos de página, 700 montos y títulos de sección, 600 nombres, 400 texto.
Cifra principal 64–80 px en móvil y 72–116 px en escritorio; texto 17 px; secundario 14–15 px; mínimo 13 px.

## Forma y espacio

- Profundidad solo con contornos de 2 px y color plano. Sin sombras difusas ni degradados decorativos.
- Botones, campos y pestañas en forma de píldora. Cajas con radio del 27 % de su tamaño.
- Margen lateral de 20 px en móvil y 40 px en escritorio. Zona táctil mínima de 44 px.

## Patrones

- **Cabecera** pátina con una sola cifra principal. Las pestañas se montan sobre su borde inferior.
- **Menú móvil** en píldora oscura con «+» dorado al centro: Inicio, Movimientos, Plan, Cuentas. Categorías se abre desde el perfil.
- **Selección en un formulario:** aro y marca ✓. **Elemento abierto en una lista:** fondo `patina-clara`.
- **Formulario:** el monto arriba, opciones visibles en píldoras, consecuencia del cambio junto al botón («Libre en tu plan 82.00 → 62.00»).
- **Estado de un movimiento:** moneda con borde discontinuo (planificado), a medias (por pagar), llena (pagado) y monto tachado (anulado).
- **Monedas del mes:** área proporcional al gasto, con un radio mínimo de 34 px. El nombre se acorta («Transporte»), se parte en dos o se omite si no cabe; el icono y el monto van siempre.
- **Lista de movimientos:** primero «Por ocurrir», después cada día con lo que se gastó.
- **Problema en un formulario:** ocupa el lugar de la consecuencia. Lo que falta se dice al guardar; lo que no alcanza, al momento.
- **Rollo del plan:** el ingreso repartido en tramos sólidos, montado sobre el borde de la cabecera. En escritorio cada tramo lleva su cifra debajo; en móvil la dicen las filas.
- **Presupuesto o meta:** nombre, «Quedan», «Completo» o «Te pasaste» en rojo, barra sólida y «216.60 de 260.00».
- **Para revisar:** lo que pide una decisión, con su botón. Solo «Apartar» es dorado, porque mueve dinero.
- **Algo nuevo en el plan:** primero para qué gasto o cuenta, después el monto y los meses.
- **Conteos en selectores:** entre paréntesis, «Gasto (13)».
- **Límite de categorías:** Inicio muestra 5 en móvil y 7 en escritorio, más la pila. Registrar muestra las 7 más usadas y «Ver todas».

## Estados y accesibilidad

- **Cargando:** la cabecera con su título y la silueta de una lista. **Vacío:** qué falta y el botón para crearlo. **Error:** qué no se pudo cargar, por qué y «Reintentar»; si ya no existe, «Volver».
- Si falla una actualización, se queda lo que había y un aviso lo dice. Nunca se esconden datos ya cargados.
- Toda pantalla tiene un `h1`, un `title` en su ruta y, si es un formulario, su salida, también mientras carga o si falla.
- Al cambiar de pantalla, el foco pasa al contenido. «Saltar al contenido» es la primera parada del teclado.
- Con el texto agrandado se quitan los iconos decorativos, no las palabras.

## Montos y textos

- Punto decimal y coma de miles: `1,384.75`. El formato vive en una sola función, para poder hacerlo configurable.
- `$` solo en la cifra principal y en el campo de monto.
- «Te quedan» = saldo del día a día menos lo que se debe a crédito. «Libre en tu plan» = ingreso esperado menos lo planificado. No intercambiarlos.
