# SIMRED · Dashboard territorial (rediseño v4)

Plan de implementación del rediseño descrito en las maquetas v4 y de navegación. Reemplaza la vista de atlas anterior en `/simred`.

## Idea de navegación

Cada pantalla es el cruce de un **territorio** y una **temática**.

- Territorio: Departamento → Región → Provincia → Municipio. Se baja con clic en el mapa, con la ruta (migas) o con el selector de nivel de la derecha. Cada miga lleva a su nivel y tiene un ▾ con los territorios hermanos.
- Temática: fila de pestañas bajo la ruta. La temática vive en `?tema=` y se conserva al cambiar de territorio.
- En celular, en lugar de pestañas, la frase «Ver [temática ▾] en [territorio ▾]».

## Rutas

| URL | Pantalla |
| --- | --- |
| `/simred` | Portada: qué es SIMRED, 7 · 20 · 87, mapa de regiones, lista de regiones y temáticas |
| `/simred?tema=resumen` | Departamento, pestaña Resumen |
| `/simred?tema={id}` | Departamento, una temática |
| `/simred/regiones/{id}?tema={id}` | Región |
| `/simred/provincias/{id}?tema={id}` | Provincia |
| `/simred/municipios/{id}?tema={id}` | Municipio |

En región, provincia y municipio, sin `tema` se muestra Resumen.

## Componentes

| Componente | Uso |
| --- | --- |
| `pages/simred/index.vue` | Lee la URL, el catálogo y arma el contexto (territorio, temática, padres e hijos) |
| `SimredPortada.vue` | Portada del departamento |
| `SimredNavigation.vue` | Migas con ▾, selector de nivel, pestañas de temática y selector en frase para celular |
| `SimredTerritoryMap.client.vue` | Leaflet: colores de región en Resumen, coropleta verde de 4 clases en temáticas, zoom y resaltado por nivel |
| `SimredPanel.vue` | Panel derecho: arma las secciones según nivel y temática |
| `SimredRings.vue` | Fila de 4 anillos con número explicado |
| `SimredColumns.vue` | Barras verticales con el valor encima |
| `SimredTrafficLight.vue` | Cápsula navy con tres luces |
| `SimredRegionLights.vue` | Semáforo de avance por región |
| `SimredMatrix.vue` | Matriz 3×3 inversión × avance |
| `SimredInvestmentTree.vue` | ¿En qué se invierte? (temática navy, sector cobre) |
| `SimredProjectLights.vue` | Semáforo de proyectos |
| `SimredTopicIndex.vue` | Índice de temáticas de la pestaña Resumen |
| `SimredMissing.vue` | Lo que todavía falta |
| `ObservatoryBudget.vue` | Se reutiliza para Presupuesto municipal (POA publicados) |

`app/data/simredTopics.ts` define las 10 pestañas y la relación sector → temática por nombre de sector. `app/utils/simredFormat.ts` reúne formato boliviano y la regla del semáforo. `app/composables/useSimredData.ts` hace las consultas.

## Qué endpoint alimenta cada gráfico

Todos bajo `/api/public`. `F` es el filtro del territorio: ninguno, `region_id`, `province_id` o `municipality_id`.

| Dato | Endpoint |
| --- | --- |
| Catálogo y relaciones | `/regions`, `/provinces`, `/municipalities` (paginados) |
| Límites | `/region-boundaries`, `/province-boundaries`, `/municipality-boundaries` |
| Cifras de la franja verde (proyectos y MM Bs) | `/investment/dashboard?F` |
| Anillos avanzan / paralizados | `/investment/distributions?F` → `project_statuses` por `traffic_light` (verde = en ejecución o concluido, rojo = paralizado o retrasado) |
| Anillo ABC y Gobernación | `/investment/distributions?F` → `institutions` |
| ¿En qué se invierte? | `/investment/distributions?F` → `sectors`, agrupados por temática |
| Cartera por región | `/investment/territories/regions` |
| Semáforo por región | `/investment/distributions?region_id=` de cada región |
| Cartera por municipio (región, provincia) | `/investment/territories/municipalities?F`, filtrado a los municipios del territorio en el catálogo |
| Matriz 3×3 | Montos: `/investment/territories/municipalities?F`. Avance: estado de `/investment/projects?F` por municipio |
| Semáforo de proyectos | `/investment/projects?F` |
| Una temática | Lo mismo con `sector_id` de cada sector de la temática; se suman los sectores (un proyecto tiene un solo sector) |
| Coropleta del mapa en una temática | `/investment/territories/{regions|municipalities}?F&sector_id=` sumado por sector |
| Presupuesto municipal | `/municipalities/{id}/poas` y sus versiones y documentos |

Los totales de región, provincia y departamento siempre se piden agregados al backend. Nunca se suman municipios: un proyecto con varios municipios aparece en cada uno.

## Datos que el diseño pide y la API no da

- **Población, cobertura de agua, saneamiento y electricidad**: no hay indicadores publicados. Se muestra «Lo que todavía falta» con la fuente prevista (Censo 2024 del INE). No se usan cifras de demostración.
- **Seguridad ciudadana** y **Producción agropecuaria**: los sectores están en la configuración, pero la API no tiene proyectos con esos sectores. La temática Economía y producción queda sin datos.
- **Proyectos de alcance departamental**: 6 proyectos aún no están cargados. Nota visible en el departamento.
- **Región de una provincia**: el catálogo no la publica. Se deduce cuando todos los municipios de la provincia pertenecen a la misma región; si no, la miga de región no aparece.
- **Íconos de región (animales)**: espacio reservado con la sigla de la región.
- **Ficha técnica descargable**: no hay endpoint; queda pendiente.
- **Semáforo por región dentro de una temática**: requeriría 7 × sectores consultas; se muestra solo en Resumen.

## Verificación (15/12/2026)

- API local: rama `feat/importacion-delimitaciones-territoriales` de backend-sedalp con sus seeders (GADLP POA 2027 y ABC mayo 2026). Sin cambios en ese repositorio.
- Las cifras del departamento coinciden con `/public/investment/dashboard`: 206 proyectos y 12.367,5 MM Bs. Región Altiplano Norte, provincia Omasuyos y municipio Achacachi dan las mismas cifras que las maquetas v4 (anillos, matriz 3×3 y semáforo de proyectos).
- `npx nuxt typecheck` (vue-tsc), `npm run build` y `node --test tests/observatory-money.test.mjs` sin errores.
- Playwright recorrió Resumen del departamento → Servicios básicos → región Altiplano Norte → provincia Omasuyos → municipio Achacachi → Resumen, a 1440×900 y 390×844. La temática se mantuvo en cada paso, también al hacer clic en una región del mapa. Capturas: `docs/simred-capturas/v4-escritorio-*.png` y `v4-celular-*.png`.
- La base local no tiene límites publicados. Para las capturas se usaron límites de prueba aproximados (polígonos de Voronoi alrededor de cada municipio), interceptados solo en el navegador de prueba. Las formas del mapa en las capturas no son las oficiales; el comportamiento (colores, zoom, resaltado y clics) sí es el real.
- `npx impeccable detect` sobre el HTML renderizado: se corrigieron el contraste del cobre en «Ver →» y las filas con línea inferior. Quedan avisos de `cramped-padding` en contenedores que el diseño pide sin caja (mapa a sangre, filas separadas por filetes) y `dark-glow` en la cabecera o el pie institucional, que no se tocan.

## Pendiente

- **Límite de la API pública**: `throttle:public-api` permite 120 consultas por minuto por IP. Una pantalla hace entre 6 y 16 consultas, y en el render del servidor todas salen de la IP de Nuxt. Con varias visitas por minuto el backend responderá 429. Conviene excluir la IP del servidor Nuxt del límite o subirlo para ella.
- Ficha técnica descargable y los íconos de animales de cada región.
- Población, cobertura de servicios y demás indicadores del Censo 2024.

## Rediseño SITD (16/12/2026)

Sigue las maquetas `maqueta-sitd/sitd-5` (departamental, «Proyectos e inversión») y `sitd-6` (Regiones, «Elija una región»). Reemplaza la portada, las migas y las pestañas de temática del rediseño v4 en `/simred`.

- **Hero a todo lo ancho** (`SitdHero.vue`) con el título «Sistema de Información Territorial Departamental · SITD» y las cifras 7 · 20 · 87 del catálogo. La imagen `app/assets/images/simred/sitd-hero-regiones.webp` es un panorama ilustrado de las 7 regiones (de la Amazonía al Altiplano Sur, con el Illimani, el Titicaca y el Sajama); cada cumbre lleva el color de su región publicado en la API. Se regenera con `scripts/make-simred-hero.mjs`. La cabecera institucional conserva «SIMRED» en el menú.
- **Pestañas de escala**: Departamental, Regiones, Provincias y Municipios. `/simred/regiones`, `/provincias` y `/municipios` sin identificador abren el primero por nombre. Solo «Proyectos e inversión» está activa; las demás temáticas aparecen en gris hasta que haya datos. `?tema=` ya no se usa.
- **Datos**: `useSitdScope` pide `/investment/dashboard`, `/investment/distributions` y todas las páginas de `/investment/projects` con el filtro del territorio. El avance por temática, región, provincia y municipio se calcula sobre esa lista: un proyecto que toca varios territorios cuenta completo en cada uno, igual que en Laravel. Las cifras coinciden con las maquetas (206 proyectos, 12.367,5 MM Bs, 34 % avanzan; Altiplano Norte 31 proyectos, 1.374,0 MM Bs, 48 %).
- **Mapa**: en el departamento cada región se pinta con su semáforo de avance (`fills` en `SimredTerritoryMap`).
- **Pendiente**: «Descargar ficha técnica (PDF)» no se muestra porque no hay endpoint; el círculo «mascota» espera los íconos de región. La matriz de municipios reutiliza `SimredMatrix` (nombres en celdas) en lugar de los puntos numerados de la maqueta.

Verificación: `npx nuxt typecheck`, `npm run build`, `git diff --check` y Playwright (Edge) en `/simred`, `/simred/regiones/6`, `/simred/provincias` y `/simred/municipios/5` a 1440×900 y 390×844, sin desbordamiento horizontal ni errores de consola. Capturas: `docs/simred-capturas/sitd-*.png`.

### Ajustes del 16/12/2026 (tarde)

- Sin íconos. Los títulos de sección llevan un filete cobre; las barras de cabecera son azul institucional con acento cobre (departamento) o con el color de la región (territorios). Las cifras van en azul; solo el semáforo usa verde, ámbar y rojo.
- La lista «Elija una región/provincia» vive junto al mapa, en la columna fija; en pantallas menores a 1280 px pasa a una fila desplazable sobre el mapa.
- Orden de los bloques: cifras, estado de los proyectos, tabla por región o provincia, matriz de municipios, avance por temática, quién ejecuta (departamento), proyectos de mayor inversión y conclusión.
- El contenido ocupa todo el ancho con márgenes pequeños; las leyendas van debajo del mapa.

## Rediseño v10 (22/12/2026)

Sigue las maquetas `docs/maquetas-sitd-v10/` (departamental, región Altiplano Norte, municipio Achacachi y departamental · servicios básicos). Pensado para el público general: fondo `#F1F2F2`, sin tarjetas ni íconos, «obras» en vez de proyectos y «millones de bolivianos» en los titulares.

- **Colores**: solo el semáforo indica estado. Verde `#3F7D58` = 2 de cada 3 obras o más en marcha o terminadas; dorado `#C9A23A` = entre 40 % y 2 de 3; rojo `#B4473D` = menos de 40 %; gris `#B9BCBF` = sin datos u obras. En una temática, el mapa y las barras usan verdes por inversión.
- **Página**: hero bajo, línea «Cómo leer», mapa fijo a la izquierda con la leyenda debajo y, a la derecha, pestañas de nivel y de tema (`?tema=`, se conserva al cambiar de nivel). Población, Educación y Salud quedan en gris hasta tener sus indicadores; los demás temas se activan si hay obras en el territorio.
- **Panel** (`SitdPanel.vue`): titular, tres cifras (solo el avance va con anillo), un gráfico según el nivel (tabla por región, matriz 3×3 de municipios, lista de obras o barras del tema) y «Lo que todavía falta», calculado de los datos.
- **Quitados**: anillos por temática, barra apilada de estados, recuadro de conclusión, «quién ejecuta» y la lista de proyectos de mayor inversión.
- **Pendiente**: «Descargar ficha técnica (PDF)» no se muestra porque la API pública no tiene ese endpoint. El menú «SIMRED» de la cabecera apunta a `/#simred` y no se marca activo en `/simred`; cambiarlo toca la cabecera común.

Verificación: `npx nuxt typecheck`, `npm run build`, `git diff --check` y Playwright (Edge) a 1440 y 390 px sin desbordamiento ni errores de consola. Capturas: `docs/simred-capturas/v10-*.png`.