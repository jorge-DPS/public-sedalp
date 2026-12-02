# Rediseño del portal público SEDALP y observatorio SIMRED

Trabajo realizado el 1 de diciembre de 2026 en `feat/redesign-public-observatorio-territorial`. La rama parte de `chore/agentes-skills` y del commit `2f1babcb7e4cd6b84ffe63593f9898f82a01e30d`, con el árbol inicial limpio. El contrato de referencia se comprobó en Laravel 13.23.0, PHP 8.5 y PostgreSQL mediante Boost y el código de `backend-sedalp` en `8d08cd6`. La entrega está en el árbol de trabajo local de `public-sedalp`.

## Diagnóstico y fases

1. La navegación principal enviaba a una sección de la portada y el mapa reunía las capas de todos los niveles. Se estableció un acceso directo a SIMRED y se renovaron la portada, el encabezado, el pie, asistencia técnica, normativa, el archivo y las fichas de noticias. Se conservaron Poppins, la paleta de marca y los recursos institucionales del repositorio.
2. Se añadió una perspectiva territorial por nivel y un directorio accesible con búsqueda independiente de la cobertura del mapa. Los enlaces usan los identificadores del catálogo. La cartografía temática conserva su propio visor y consulta.
3. Se conectaron los agregados, distribuciones y proyectos publicados de inversión, así como las autoridades, gestiones, POA y reformulaciones publicados. Se comprobó el resultado en la compilación de producción.

El rediseño de public-sedalp incorpora un observatorio Nuxt con perspectivas independientes de regiones, provincias y municipios. Los catálogos de Laravel determinan las relaciones territoriales y los enlaces cartográficos usan los identificadores del catálogo. Los totales de inversión vienen de los agregados deduplicados de Laravel. Las fichas municipales muestran las autoridades, los POA y las reformulaciones publicados.

## Rutas

| Ruta | Contenido |
| --- | --- |
| `/simred` | Observatorio departamental, perspectivas territoriales y panorama de inversiones. |
| `/simred/regiones/[id]` | Contorno publicado, municipios del catálogo e inversión regional. |
| `/simred/provincias/[id]` | Contorno publicado, municipios del catálogo e inversión provincial. |
| `/simred/municipios/[id]` | Ficha territorial, inversión, autoridades y documentación publicada disponible. |
| `/simred/proyectos/[id]` | Ficha de un proyecto publicado y territorios asociados. |
| `/simred/cartografia` | Visor de capas cartográficas temáticas publicadas. |

Los parámetros `vista`, `institucion` y `pagina` conservan el contexto de la consulta al compartir el enlace o recargar la página.

## Contratos públicos utilizados

| Experiencia | Rutas bajo `/api/public` |
| --- | --- |
| Catálogos | `/regions`, `/provinces`, `/municipalities` y `/municipalities/{id}`. El listado municipal recibe `region_id` o `province_id` según la ficha. |
| Mapas | `/region-boundaries`, `/province-boundaries`, `/municipality-boundaries`, `/map-layers` y `/map-layers/{id}/geojson`. La fecha visible proviene de `published_at` de las capas que corresponden a las geometrías mostradas. |
| Inversión | `/investment/institutions`, `/investment/dashboard`, `/investment/distributions`, `/investment/territories/provinces`, `/investment/projects` y `/investment/projects/{id}`. Las fichas envían su filtro territorial y, cuando corresponde, `institution_id`. |
| Gestión municipal | Dentro de `/municipalities/{id}`, se consultan `/terms`, `/terms/{term}/authorities`, las fotos públicas de autoridades, `/poas`, sus versiones y sus documentos con el enlace de descarga de cada versión. |
| Comunicación | `/news` y `/news/{slug}`, con los contratos de publicación existentes. |

El portal conserva la URL de API configurable mediante `NUXT_PUBLIC_API_BASE`. Los catálogos y las fichas se renderizan en el servidor. Leaflet y las geometrías se cargan del lado cliente. Los planes y sus documentos se consultan al abrir el POA correspondiente.

## Inversión y cartografía

Se revisó `Panel_Estrategico`, la tercera hoja de `BD Estrategica Proyectos GADLP ABC 2027.xlsx`. La interfaz toma de ella la organización por instituciones, el estado de la cartera, los ejes GADLP, los tipos de intervención ABC, la comparación provincial y los listados. Los nombres, valores, clasificaciones e instituciones se obtienen de las respuestas públicas. Las categorías aparecen cuando Laravel entrega registros para la consulta.

El costo total informado es el indicador principal. El formato monetario conserva los decimales y presenta `N/D` ante un monto ausente. Un proyecto asociado a varios territorios conserva su costo completo en cada ficha. Los totales generales y territoriales se leen de los agregados de Laravel y los subtotales de las tablas se mantienen como valores no aditivos. Se usa un solo filtro territorial por ficha.

Las regiones y las provincias agrupan municipios por relaciones oficiales independientes. La geometría se asocia por `region_id`, `province_id` o `municipality_id`. El directorio permanece disponible ante fallos, coberturas parciales y polígonos ausentes. Los municipios en mapas de región y provincia ofrecen una ficha breve con enlace a la ficha completa.

## Guías y dependencias

- Se aplicaron Vue Best Practices, la guía local de Nuxt 4, Tailwind CSS Development, Ponytail, Public UI Refiner, Frontend App Builder, Frontend Testing and Debugging, ImageGen para el boceto, Web Design Guidelines y Modern Web Guidance. Se utilizaron Spreadsheet para inspeccionar la hoja, Find Skills y Skill Installer para comprobar la disponibilidad de guías, y Playwright para la validación. [Guía de Nuxt](https://nuxt.com/docs/4.x/api/composables/use-fetch), [Web Design Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance/get-started)
- Se instaló **Modern Web Guidance 1.0.3** desde el marketplace oficial de Google Chrome y se aplicaron sus guías de accesibilidad, diseño adaptable y tablas.
- Se añadió **`@lucide/vue` 1.85.0**, con licencia ISC y soporte para Vue desde 3.0.1. Los componentes importan por nombre los iconos utilizados. [Lucide para Vue](https://lucide.dev/guide/vue)
- Se evaluó `vue-chartjs` con Chart.js. Las listas, tablas y barras HTML/CSS bastan para las comparaciones actuales, conservan los valores como texto y se renderizan en servidor. [vue-chartjs](https://vue-chartjs.org/guide/), [Accesibilidad en Chart.js](https://www.chartjs.org/docs/latest/general/accessibility.html)
- MemPalace aportó el historial del portal y las decisiones territoriales. Council revisó por separado la estructura, la integridad de los datos y la cartografía. El contraste se sintetizó localmente y dio prioridad al directorio accesible, a los filtros exclusivos por ficha y a las pruebas con identificadores GeoJSON distintos de los del catálogo.

## Pruebas y resultados

| Comprobación | Resultado |
| --- | --- |
| `npx nuxt typecheck` | Aprobada. |
| `npm run build` | Aprobada. El compilador informó tiempos de plugins y una advertencia de deprecación en una dependencia de Nuxt. |
| Playwright con Edge sobre la compilación de producción | Aprobada en 1440, 1280, 768 y 390 px. Verificó portada, navegación, cambio de perspectivas, búsqueda sin acentos, mapa y listado, cobertura parcial, fichas, recarga, historial, error y reintento, SSR e hidratación. |
| Datos de inversión y municipales | Aprobada con respuestas de prueba. Se verificó el filtro por institución, el costo de un proyecto multimunicipal contado una sola vez, los montos ausentes, el detalle de proyecto, las autoridades y el cambio entre POA inicial y reformulación. |
| Revisión complementaria de UX | Aprobada en móvil con teclado, enlace al contenido, restauración de foco, navegación sin JavaScript, filtros de normativa, anclas de asistencia y diálogo, búsqueda y detalle de noticias usando respuestas controladas. |

El navegador integrado no pudo iniciar por un error del entorno de Windows. Playwright con Edge se utilizó para las comprobaciones y las capturas. La línea base y el resultado se compararon con la misma API local de prueba, incluidas geometrías simplificadas y una base cartográfica simulada. Los datos de prueba viven en `tests/fixtures`. El verificador se encuentra en `tests/observatory.smoke.mjs` y espera una instancia Nuxt en `127.0.0.1:3751` configurada para la API de prueba que el propio script inicia en el puerto 4751. Usa el paquete Playwright del entorno o el indicado por `SIMRED_PLAYWRIGHT_MODULE`, con `SIMRED_BROWSER_CHANNEL=msedge` en esta ejecución.

### Capturas comparativas

| Ancho | Portada | SIMRED |
| --- | --- | --- |
| 1440 px | [Antes](capturas/antes-inicio-1440.png) · [Después](capturas/despues-inicio-1440.png) | [Antes](capturas/antes-simred-1440.png) · [Después](capturas/despues-simred-1440.png) |
| 1280 px | [Antes](capturas/antes-inicio-1280.png) · [Después](capturas/despues-inicio-1280.png) | [Antes](capturas/antes-simred-1280.png) · [Después](capturas/despues-simred-1280.png) |
| 768 px | [Antes](capturas/antes-inicio-768.png) · [Después](capturas/despues-inicio-768.png) | [Antes](capturas/antes-simred-768.png) · [Después](capturas/despues-simred-768.png) |
| 390 px | [Antes](capturas/antes-inicio-390.png) · [Después](capturas/despues-inicio-390.png) | [Antes](capturas/antes-simred-390.png) · [Después](capturas/despues-simred-390.png) |

Vistas adicionales de [inversión en escritorio](capturas/despues-inversion-1440.png), [inversión en móvil](capturas/despues-inversion-390.png), [región](capturas/despues-region-1440.png), [provincia](capturas/despues-provincia-1440.png) y [municipio](capturas/despues-municipio-1440.png).

## Refinamiento de mapas, gráficos y fichas municipales

Se actualizaron los encabezados de portada y SIMRED, se ampliaron los mapas territoriales a 410 px en móvil y 550 px desde tablet, y se añadieron gráficos de anillo por institución y estado y barras de costo por provincia. La ficha municipal da acceso directo a sus autoridades publicadas por gestión, agrupadas en Alcaldía y Concejo municipal.

Playwright comprobó las alturas del mapa territorial y del visor temático, los porcentajes y las leyendas de los gráficos, y que dos municipios con publicaciones independientes mostraran sus propias autoridades. Un tercer municipio mostró el aviso de que todavía no tiene autoridades publicadas. La portada y SIMRED se volvieron a evaluar a 1440, 1280, 768 y 390 px sobre la compilación de producción.

[Captura de Alcaldía y Concejo con datos de prueba](capturas/despues-autoridades-1440.png)


## Selección cartográfica y nuevas visualizaciones

El visor territorial de SIMRED usa una leyenda debajo del mapa y mantiene el municipio seleccionado en turquesa con un borde oscuro hasta quitar la selección o abrir otra ficha. El visor temático distingue los controles de capas de la leyenda de capas visibles. El panorama de inversión añade un mosaico de disponibilidad del costo y un gráfico de dispersión provincial con selección accesible.

El mapa territorial mide 470 px en móvil y 620 px desde tablet. El visor temático mide 595 px en móvil y 750 px desde tablet. El mosaico distingue valores positivos, ceros registrados y costos sin informar. La dispersión representa provincias con costo informado y conserva la tabla con el detalle de cada provincia.

Se aplicaron las guías de accesibilidad y diseño adaptable de Modern Web Guidance, que ya estaba instalado. La compilación, la comprobación de tipos y Playwright pasaron con datos aislados. Las pruebas verificaron las alturas, el relleno del municipio seleccionado, la limpieza de la selección, la leyenda temática y las cifras de los gráficos.

[Mapa con un municipio seleccionado y su leyenda](capturas/despues-seleccion-mapa-1440.png)


## Límites actuales

- El backend expone catálogos paginados para identificar región y provincia. La cartografía pública se obtiene por nivel y la ficha selecciona en el cliente los polígonos correspondientes a los identificadores del catálogo. Una futura ruta GeoJSON por territorio reduciría la descarga en fichas si el volumen publicado hiciera falta.
- La comparación provincial usa la distribución pública filtrable por institución. La fecha cartográfica aparece cuando se puede asociar la publicación con todas las capas mostradas. El panel no dispone de una fecha global de actualización de la cartera en los agregados consultados.
- Los cuatro PDF de normativa referenciados bajo `/documents/normativa/` faltan en los recursos públicos del repositorio. Sus referencias y títulos existentes se conservaron.
- Queda pendiente contrastar la cobertura de la cartografía y los contenidos efectivamente publicados en un entorno institucional autorizado. La verificación de accesibilidad fue focalizada en controles, navegación y flujos, con WCAG 2.2 AA como objetivo.

## Archivos

<details>
<summary>Código, configuración y pruebas modificados o añadidos</summary>

- `app/assets/css/base.css`
- `app/assets/css/theme.css`
- `app/assets/css/utilities.css`
- `app/components/assistance/AssistanceHero.vue`
- `app/components/assistance/AssistanceImageCard.vue`
- `app/components/home/HomeCommunication.vue`
- `app/components/home/HomeHero.vue`
- `app/components/home/HomeInstitutionalPillars.vue`
- `app/components/home/HomeNormative.vue`
- `app/components/home/HomeSimred.vue`
- `app/components/home/HomeTechnicalAssistance.vue`
- `app/components/home/InstitutionalPillarCard.vue`
- `app/components/layout/AppFooter.vue`
- `app/components/layout/AppHeader.vue`
- `app/components/news/NewsArchiveCard.vue`
- `app/components/news/NewsHero.vue`
- `app/components/news/NewsIcon.vue`
- `app/components/news/NewsImageCarousel.vue`
- `app/components/news/NewsModal.vue`
- `app/components/news/NewsStoryCard.vue`
- `app/components/news/NewsVideoList.vue`
- `app/components/normative/NormativeCard.vue`
- `app/components/normative/NormativeCarousel.vue`
- `app/components/simred/InvestmentCostCoverage.vue`
- `app/components/simred/InvestmentDistribution.vue`
- `app/components/simred/InvestmentDonut.vue`
- `app/components/simred/InvestmentPanel.vue`
- `app/components/simred/InvestmentProvinceScatter.vue`
- `app/components/simred/MunicipalityAuthorities.vue`
- `app/components/simred/MunicipalityPoaDocuments.vue`
- `app/components/simred/MunicipalityPoaVersions.vue`
- `app/components/simred/MunicipalityPublishedContent.vue`
- `app/components/simred/SimredHero.vue`
- `app/components/simred/SimredMapShell.vue`
- `app/components/simred/SimredMapViewer.client.vue`
- `app/components/simred/TerritoryDetail.vue`
- `app/components/simred/TerritoryDirectory.vue`
- `app/components/simred/TerritoryMap.vue`
- `app/components/simred/TerritoryMapCanvas.client.vue`
- `app/components/ui/BaseButton.vue`
- `app/components/ui/PageHero.vue`
- `app/components/ui/SectionHeading.vue`
- `app/composables/useHeader.ts`
- `app/composables/useTerritoryBoundaries.ts`
- `app/composables/useTerritoryCatalog.ts`
- `app/config/footer.ts`
- `app/config/home.ts`
- `app/config/navigation.ts`
- `app/layouts/default.vue`
- `app/pages/asistencia-tecnica/index.vue`
- `app/pages/index.vue`
- `app/pages/news/[slug].vue`
- `app/pages/news/index.vue`
- `app/pages/simred/cartografia.vue`
- `app/pages/simred/index.vue`
- `app/pages/simred/municipios/[id].vue`
- `app/pages/simred/provincias/[id].vue`
- `app/pages/simred/proyectos/[id].vue`
- `app/pages/simred/regiones/[id].vue`
- `app/types/investment.ts`
- `app/types/municipal.ts`
- `app/types/territory.ts`
- `app/utils/investment.ts`
- `app/utils/maps/territory.ts`
- `app/utils/municipal.ts`
- `package-lock.json`
- `package.json`
- `tests/fixtures/public-api.mjs`
- `tests/observatory.smoke.mjs`

</details>

Este informe y las capturas se encuentran bajo `docs/`.

## Commit propuesto

`feat(public): rediseñar portal y observatorio territorial`
