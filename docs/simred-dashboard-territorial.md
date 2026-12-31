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

## Página departamental (28/12/2026)

`/simred` muestra `SitdDepartment.vue`: franja de mapas, barra lateral clara con las temáticas y contenido a la derecha. Las provincias y los municipios siguen con el diseño v10; las regiones, con el suyo (ver «Regiones»).

- **Ancho**: la clase `sitd-wide` (en `utilities.css`, puesta por el layout `observatorio`) ensancha `content-container` hasta 1680 px en los cuatro niveles, así cabecera, contenido y pie comparten los mismos bordes. El resto del portal conserva 1240 px. El ancho y los márgenes se cambian solo ahí.
- **Franja de mapas** (`SitdTerritory.vue`): tres siluetas SVG (`silhouette` en `utils/departmentStats.ts`) desde los límites publicados, que se piden cuando la página ya responde. La superficie, 133.985 km², es una constante referencial: la API no la publica y los límites miden unos 129.335 km². Las partes del territorio («la mitad», «el 5 %») sí se calculan de los límites.
- **Temáticas**: `departmentTopics` en `utils/departmentTopics.ts` es la única lista. Están activas Población y Proyectos; las demás van en «Próximamente» y no son enlaces. Para activar una: quitar `soon`, darle su dato y agregar su panel en `SitdDepartment`.
- **URL**: `?tema=poblacion` y `?tema=proyectos`. Sin valor, con uno desconocido o de una temática pendiente, la página pide elegir. `inversion`, `infraestructura` y `desarrollo-social` abren Proyectos.
- **Población** (`SitdPopulation.vue`, `usePopulation.ts`): `GET /api/public/population`. Propuesta aprobada por SEDALP el 29/12/2026: total de 2024; hombres y mujeres, urbana y rural; crecimiento; municipios; pirámide; los tres censos en cifras. Regiones y Trabajo salieron de esta página.
  **Palabras**: siempre «urbana» y «rural», nunca «ciudad» ni «campo»; tampoco en el CSV.
  **Crecimiento** (`SitdGrowth`): un selector cambia a la vez las líneas (`SitdGrowthLines`) y la tabla de variación (`SitdVariation`), para el departamento o uno de los 87 municipios. «Nuestra Señora de La Paz» se muestra como «La Paz» (`municipalName`). El eje empieza en cero (`axisFrom`) y una cifra se oculta si taparía otra (`freeLabels`). El tooltip usa `intersect: true`: con los mismos años en las tres líneas, ApexCharts no distingue la serie de otro modo.
  **Municipios** (`SitdMunicipalities`): los ocho con más población urbana del censo elegido y, plegada, la lista de los 87 (`SitdMunicipalList`) con región y buscador. Cero habitantes urbanos es un valor, no un dato faltante.
  **Pirámide** (`SitdPyramids`, con D3): «Por capas» o «Animada», con los grupos desde 80 años sumados (`joinOldest`). Decisiones y fuentes: [simred-piramide-animada.md](simred-piramide-animada.md).
  **Tasa**: crecimiento medio anual geométrico entre las fechas de los dos censos (`annualRate`). 2001 queda «sin dato» porque no hay Censo 1992 cargado; si un área tenía 0 habitantes en uno de los dos censos, no se calcula.
  **Gráficos**: ApexCharts 4.7.0 y vue3-apexcharts 1.8.0, con número exacto porque las versiones nuevas ya no son MIT. `SitdApex.client.vue` es la base (colores de `theme.css`, tooltip, movimiento reducido; solo navegador). Cada gráfico tiene una tabla o lista con los mismos datos.
  Colores fijos: total gris azulado, urbana azul marino, rural cobre, hombres gris azulado, mujeres arena; sube verde, baja rojo, siempre con flecha y signo. Los cálculos y textos están en `utils/populationStats.ts`; una conclusión que deja de cumplirse no se muestra. «Descargar datos» arma en el navegador un CSV (UTF-8 con BOM, punto y coma, coma decimal) con las matrices, la variación y los municipios.
  Sin uso desde este cambio, conservados: `SitdPopulationRegions`, `SitdPopulationMunicipalities`, `SitdPyramidMotion`, `SitdPyramid`, `SitdShare`, `SitdChart`, `SitdIndicator`, `SitdPerson` y los que solo ellos usan: `SitdTheme`, `SitdRankBars`, `SitdAreaRing` y `SitdTrend`.
- **Proyectos** (`SitdProjects.vue`): «Por empezar» reúne contratación, cartera sin inicio y gestión de financiamiento; un código desconocido va a «Sin estado informado». Un proyecto que cruza varias regiones cuenta completo en cada una. Los rangos de la matriz son `INVESTMENT_LIMITS` y `POPULATION_LIMITS`. Los sectores que se leen como caminos, puentes y transporte están en `ROADS`.
- **Titulares**: se calculan con los datos y cambian de texto si dejan de cumplirse.
- **Celular** (menos de 1024 px): sin barra al costado; con una temática abierta queda una barra fija con «Cambiar temática».
- **Regiones** (`/simred/regiones` sin región elegida, `SitdRegionMap.vue`): mapa para escoger región. Con `?tema=` se abre la primera región, como antes.
- **Pendiente**: los tres límites suman unos 19 MB sin comprimir; antes de publicar conviene que la API los ofrezca simplificados o comprimidos. El límite de consultas de la API pública cuenta al servidor de Nuxt como un solo visitante: con varias visitas por minuto responde 429.

## Regiones (28/12/2026)

`/simred/regiones` y `/simred/regiones/{id}` son una sola página, `app/pages/simred/regiones/[[id]].vue`, con clave fija para que el mapa no se desmonte y pueda acercarse. `?tema=` no cambia esta página; solo se conserva en los enlaces.

- **Elegir región** (`SitdRegionList`, `SitdRegionCard`): mapa gris a la izquierda y las siete regiones a la derecha, cada una con su animal. Señalar una región, en el mapa o en la lista, la pinta de azul marino y muestra superficie, población y número de municipios junto al mapa. Camino del botón, el cursor puede cruzar otras regiones sin cambiar la señalada (`insideTriangle`).
- **Región abierta** (`SitdRegionDetail`): municipios en arena, superficie, habitantes y lista de municipios con enlace a su página.
- **Acercamiento** (`useRegionZoom`, `regionCamera.ts`): 1,2 s sobre el mismo SVG, reversible y sin animación si el sistema pide menos movimiento. Los límites municipales se piden al señalar una región.
- **Toque**: el primer toque señala; el botón «Visitar región» o un segundo toque en la lista abre la región.
- **Superficie** (`app/data/regions.ts`): aproximada, calculada con los límites publicados; la API no tiene ese dato. Las siete suman 128.877 km² y la página departamental indica 133.985: falta la cifra oficial por región.
- **Íconos** (`public/images/simred/regiones`): recortados de la maqueta aprobada, 100 px. Conviene cambiarlos por los originales en SVG con el mismo nombre.
- **Pruebas**: `tests/region-map.test.mjs`.

## Regiones, provincias y municipios (30/12/2026)

Los tres niveles usan la misma página, `app/pages/simred/[nivel]/[[id]].vue`, y la maqueta 23. Reemplaza lo dicho antes sobre la región abierta y el diseño v10 de provincias y municipios. `/simred/provincias` y `/simred/municipios` ya no abren el primero por nombre: muestran el mapa y la lista para elegir. Las direcciones con identificador y `?tema=` siguen funcionando.

- `SitdTerritories`: elegir (`SitdPickMap`, `SitdPickList`, `SitdPickCard`) y abrir (`SitdPlace`). El acercamiento termina en el encuadre exacto de `SitdPlaceMap`.
- Listas para elegir (31/12/2026, maquetas 32 y 34): cada provincia lleva su silueta (`SitdEmblem`, `utils/emblems.ts`), hecha con los límites que ya dibuja el mapa. En Municipios se agrupan por provincia, con buscador; el mapa queda fijo y marca el contorno de la provincia del señalado.
- `SitdPlaceStrip`: franja azul como la de Departamental, con el nombre, la ubicación, la superficie y los municipios (31/12/2026, maqueta 29). La parte del departamento se calcula con la suma de las superficies municipales, no con los 133.985 km² referenciales.
- `SitdPlace`: la franja y, debajo, el mapa gris con los límites municipales, los datos y `SitdTopicRail` (barra flotante; debajo de 1024 px, «Cambiar temática»). Sin `?tema=` abre Población.
- Nombres de municipios: `utils/mapLabels.ts` los pone dentro si caben o a los lados, sin cruces, con el mapa más grande posible.
- Un municipio va grande y al centro (`placeFocus`), con los de su provincia alrededor, recortados con un desvanecido; se compara con ellos. Si está solo en ella, con los de su región. El nombre de un vecino sin lugar libre sale al señalarlo.
- Desde 1024 px, el mapa queda fijo en el centro de la ventana mientras bajan los datos. La barra de temáticas también; con menos de 620 px de alto muestra solo los íconos de las próximas.
- Población reutiliza `SitdPopulation` con `place`. Departamental no lo pasa y queda igual.
- Proyectos: `SitdPlaceProjects`. Los estados se escriben con los cuatro grupos de `departmentStats`.

### Datos que la API aún no entrega por territorio

`/public/population` da sexo y edades solo del departamento. Mientras tanto salen de `app/data/censusAges.json` (INE, censos 2001, 2012 y 2024, del archivo con que el backend carga sus tablas) y la superficie de `app/data/municipalSurface.json` (calculada con los límites publicados; no es la oficial). Ambos se generan con `node scripts/make-territory-data.mjs`. El único punto de acceso a sexo y edades es `composables/useCensusAges.ts`: cuando la API los publique, se cambia ahí. Total, urbana y rural siempre se leen de la API.

`tests/territory-census.test.mjs` comprueba, con el backend encendido, que los 87 municipios suman exactamente lo que publica la API; sin backend omite esas dos pruebas.
