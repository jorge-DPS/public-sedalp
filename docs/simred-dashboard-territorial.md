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
