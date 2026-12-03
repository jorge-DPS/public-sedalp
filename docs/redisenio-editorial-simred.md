# Rediseño del portal público SEDALP y SIMRED

Rama `feat/redesign-public-observatorio-territorial`. La línea base fue `edb91ae`, con el árbol de trabajo limpio. El alcance de implementación es `public-sedalp`.

## Auditoría inicial

La revisión comparó 32 combinaciones de página y ancho en Edge con la API de pruebas del repositorio. Incluyó portada, cabecera, pie, asistencia, noticias, observatorio, explorador, capas, fichas regional, provincial y municipal, inversión, autoridades y documentos.

| Evidencia | Hallazgo | Corrección |
| --- | --- | --- |
| `antes/inicio-390.png` | El bloque de presentación ocupaba cerca de 700 px bajo la cabecera. El comienzo de los siguientes servicios apenas aparecía. | Presentación más breve, fotografía separada, acceso visible a SIMRED y asistencia, y servicios antes del contenido institucional de referencia. |
| `antes/resumen-390.png` | En móvil, el mapa iniciaba cerca de 585 px. Las perspectivas se repetían en el menú, el selector y las tarjetas de conteo. | Menú de tareas, una barra de perspectivas y conteos después del mapa y del directorio. El lienzo inicia cerca de 410 px. |
| `antes/municipio-1440.png` | La región, provincia y código oficial se encontraban bajo el mapa. Los cargos repetían iconografía. | Los vínculos territoriales se leen en el encabezado. Alcaldía y Concejo se presentan por gestión en filas, con la fotografía publicada cuando existe. |
| `antes/inversion-1440.png` | La distribución por estado y la clasificación provincial se repetían en varias visualizaciones. | Se conservan preguntas distintas, valores exactos y accesos a distribución, provincias y proyectos. |
| `antes/autoridades-390.png` y `antes/documentacion-390.png` | Las autoridades ocupaban espacio en recuadros y la documentación quedaba lejos de los accesos de la ficha. | Filas con separadores y acceso a documentos cuando el municipio tiene publicaciones. |

## Arquitectura y alternativas

El ciudadano necesita encontrar un municipio, ver quién lo gobierna y consultar proyectos o documentos. El personal técnico necesita comparar grupos independientes, entender cobertura y costo, localizar proyectos y revisar la metodología. El portal institucional prioriza servicios y publicaciones. SIMRED prioriza la consulta por territorio y mantiene entradas directas a inversión, capas y fuentes.

**A. Geoportal técnico**

```text
Filtros y selector
┌────────────────────────────────┬────────────┐
│ Mapa dominante                 │ Datos      │
│                                │ en panel   │
└────────────────────────────────┴────────────┘
```

**B. Atlas editorial de consulta**

```text
Nombre y ámbito          Atajos de consulta
Regiones / Provincias / Municipios
┌──────────────────┬──────────────────────────┐
│ Mapa y leyenda    │ Directorio y búsqueda   │
└──────────────────┴──────────────────────────┘
Inversión, proyectos y metodología
```

Se eligió B. Arquitectura destacó los recorridos directos a fichas. Dirección visual priorizó la relación estable entre mapa y directorio. Visualización señaló que una entrada de indicadores primero tendría sentido si las métricas de uso demostraran que la mayoría busca cifras departamentales al llegar, o si el mapa impidiera consultar con una conexión lenta. El compromiso fue mantener métricas textuales e inversión accesible por enlace directo. Council se aplicó en formato condensado con análisis independientes y contraste de ese escenario.

SITDIS informó la cercanía entre filtros, mapa, menú y estadísticas. GOV.UK y USWDS informaron la separación entre identidad institucional y navegación de una aplicación. ONS informó el uso de un gráfico por pregunta, unidades explícitas y tablas de lectura exacta. El Atlas Estadístico de Eurostat sirvió como referencia adicional para documentar capas, búsqueda por municipio y procedencia de datos. [SITDIS](https://sitdis.labtecnosocial.org/) · [GOV.UK](https://design-system.service.gov.uk/patterns/navigate-a-service/) · [USWDS](https://designsystem.digital.gov/components/side-navigation/) · [ONS](https://service-manual.ons.gov.uk/data-visualisation/guidance) · [Atlas Estadístico de Eurostat](https://ec.europa.eu/eurostat/statistical-atlas/)

## Datos y navegación

- Se inspeccionó la estructura de `Panel_Estrategico` del Excel `BD Estrategica Proyectos GADLP ABC 2027.xlsx`. Se conservaron las preguntas sobre proyectos, estados, ejes, intervenciones y territorio. El Excel distingue el costo total del presupuesto de 2027. Los montos de la interfaz proceden de los agregados de Laravel.
- Las agrupaciones regional y provincial usan sus propios filtros. La ficha municipal conserva el mapa al cambiar de municipio y valida el origen contra los vínculos publicados. La inversión municipal consulta exclusivamente por municipio cuando corresponde. Los subtotales territoriales pueden superponerse. Los ceros informados y `N/D` conservan significados distintos.
- GADLP y ABC son la comparación inicial cuando están disponibles. El comparador permite elegir una pareja diferente si existen más instituciones con proyectos. El filtro principal permite consultar cualquier institución publicada. La pareja a comparar se mantiene en dos series para conservar lectura y limitar las consultas de desglose.
- El cambio de pantalla fue medido con solicitudes `document` y `performance.timeOrigin`. El caso municipal probado conserva la instancia de Leaflet y del menú. El recorrido incluye Atrás y una respuesta municipal demorada para comprobar que no se muestran datos anteriores.

## Guías y responsabilidades

| Herramienta o rol | Trabajo realizado |
| --- | --- |
| Information Architect | Inventario de rutas y datos, separación portal y observatorio, análisis de recorrido ciudadano y técnico |
| UI Design Director y Frontend Design | Composición editorial, contraste de dos alternativas, escala y uso de la identidad existente |
| Data Visualization Designer y UI/UX Pro Max | Revisión del Excel, preguntas por gráfico, comparación institucional, lectura de costos y eliminación de redundancias |
| Nuxt Frontend Engineer, Vue Best Practices, Nuxt y Tailwind | Adaptación de componentes y pruebas siguiendo el stack existente |
| Frontend Design Review e Impeccable | Crítica visual independiente y detector mecánico de Impeccable 4.13.0 |
| Accessibility Reviewer, Vercel Web Design Guidelines y Modern Web Guidance | Contraste, foco, anclas, tablas móviles y lectura del semáforo por texto |
| Visual QA y Playwright | Recorridos de prueba, capturas comparativas y comprobación de SSR e hidratación |
| Council y Ponytail | Elección de composición, límites del comparador y reutilización del código |
| MemPalace | Recuperación y registro de decisiones del observatorio |

Los perfiles se usaron como delegaciones equivalentes cuando el entorno no ofrecía el nombre personalizado como tipo de agente. El trabajo de implementación se repartió por archivos entre portal institucional, inversión y observatorio. Las revisiones independientes trabajaron en lectura.

## Crítica y refinamiento

La revisión posterior encontró colores de institución invertidos entre visualizaciones, columnas móviles cuya continuación no era evidente y el corte de «La Paz» en el titular. Se unificó la paleta por institución, se añadió la indicación de desplazamiento y se mantuvo el nombre como unidad. También se reforzó el contraste de campos y placeholders, se hizo visible el semáforo por fila y se agregó transferencia de foco a la sección al activar una opción del menú móvil mediante teclado.

## Evidencia, resultados y límites

| Comprobación | Resultado |
| --- | --- |
| `npx nuxt typecheck` y `npm run build` | Aprobadas sobre la versión fijada de Nuxt 4. |
| `tests/observatory.smoke.mjs` | Aprobada a 1920, 1440, 1280, 768 y 390 px. Incluye navegación sin documento nuevo, persistencia de Leaflet, filtros y alcance municipal, respuestas demoradas, POA, SSR, hidratación y recuperación ante fallos. |
| Capturas antes y después | 32 combinaciones de ruta y ancho por fase, más recortes de pie, autoridades, estados y documentación. Sin errores de consola ni desbordamiento del documento en los recorridos de captura. |
| Prueba adicional en Edge con fixtures | Accesos principales dentro de la primera vista móvil, Escape y foco, índice de asistencia, búsqueda en noticias, paleta coherente y selección de una tercera institución. Confirmó reutilización de la respuesta al volver a seleccionar ABC. |
| API pública local | Nueve vistas comprobadas con el Laravel local. Portada, observatorio, inversión, cartografía, noticias, fichas territoriales y detalle de proyecto. El ancla de inversión permaneció en el mismo documento. Se vieron geometrías publicadas en el explorador y las tres fichas. Cero errores de API y consola en el recorrido. |
| Detector Impeccable y `git diff --check` | Detector 4.13.0 aprobó el análisis de cambios con salida vacía. La revisión visual independiente registró los ajustes indicados arriba. |

Las capturas se entregan en las carpetas `antes`, `despues` y `referencias` del material de revisión. Las cifras, geometrías y autoridades de las capturas comparativas provienen de fixtures. La inspección con Computer Use encontró un error al inicializar el sandbox de Windows. Playwright en Edge completó la inspección visual.

La normativa conserva cuatro rutas de PDF preexistentes cuyos archivos no están incluidos en el repositorio. La API local de noticias consultada no devolvió publicaciones. El escenario del listado vacío y su búsqueda sí se verificaron. Las revisiones de accesibilidad fueron dirigidas a los flujos probados.

La implementación utiliza los contratos REST existentes. El portal conserva Nuxt, Vue, Tailwind, Leaflet y Lucide. Las dependencias del proyecto conservan sus versiones.

## Archivos modificados

- `AGENTS.md`
- `app/components/assistance/AssistanceHero.vue`
- `app/components/home/HomeCommunication.vue`
- `app/components/home/HomeHero.vue`
- `app/components/home/HomeInstitutionalPillars.vue`
- `app/components/home/HomeNormative.vue`
- `app/components/home/HomeSimred.vue`
- `app/components/home/HomeTechnicalAssistance.vue`
- `app/components/layout/AppFooter.vue`
- `app/components/layout/AppHeader.vue`
- `app/components/news/NewsHero.vue`
- `app/components/normative/NormativeCard.vue`
- `app/components/normative/NormativeCarousel.vue`
- `app/components/simred/InvestmentCostCoverage.vue`
- `app/components/simred/InvestmentDistribution.vue`
- `app/components/simred/InvestmentDonut.vue`
- `app/components/simred/InvestmentPanel.vue`
- `app/components/simred/InvestmentPortfolio.vue`
- `app/components/simred/InvestmentProvinceScatter.vue`
- `app/components/simred/InvestmentStatusOverview.vue`
- `app/components/simred/MunicipalityAuthorities.vue`
- `app/components/simred/MunicipalityGovernment.vue`
- `app/components/simred/MunicipalityProfile.vue`
- `app/components/simred/MunicipalityPublishedContent.vue`
- `app/components/simred/MunicipalitySelector.vue`
- `app/components/simred/SimredHero.vue`
- `app/components/simred/SimredMapViewer.client.vue`
- `app/components/simred/TerritoryDetail.vue`
- `app/components/simred/TerritoryDirectory.vue`
- `app/components/simred/TerritoryMap.vue`
- `app/layouts/observatorio.vue`
- `app/pages/asistencia-tecnica/index.vue`
- `app/pages/index.vue`
- `app/pages/news/[slug].vue`
- `app/pages/news/index.vue`
- `app/pages/simred/cartografia.vue`
- `app/pages/simred/index.vue`
- `app/pages/simred/proyectos/[id].vue`
- `app/utils/investment.ts`
- `DESIGN.md`
- `docs/redisenio-editorial-simred.md`
- `tests/observatory.smoke.mjs`

## Commit sugerido

`refactor(public): mejorar arquitectura de informacion y diseno institucional de simred`
