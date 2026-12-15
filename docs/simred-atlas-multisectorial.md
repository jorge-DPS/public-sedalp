# Atlas territorial multisectorial de SIMRED

## Diagnóstico y decisiones

El punto de partida era el commit 520359e con cambios locales de la pantalla departamental y de las fichas. El departamento abría un explorador separado de las fichas, y sus enlaces temáticos regresaban a la presentación territorial. Las fichas ya compartían un mapa entre sus temas y usaban una barra horizontal a lo ancho.

El atlas integra los cuatro ámbitos en el mismo espacio de trabajo. En escritorio reserva cerca del 40 % al buscador, las perspectivas, el mapa y el directorio. El 60 % restante contiene la ficha, la navegación sectorial y la información. El desplazamiento vertical de esa columna conserva visible el mapa. En pantallas estrechas se usa el desplazamiento de la página, con un enlace directo a los sectores. La vista departamental conserva el ancho del contenedor institucional y presenta la cartera general en su entrada.

La URL conserva el territorio, el sector y las perspectivas de exploración. `origen` se valida contra las relaciones oficiales del municipio. El mapa se mantiene montado entre el departamento, regiones, provincias y municipios. Los cambios de sector conservan su cámara. La navegación territorial encuadra el límite correspondiente. Los polígonos municipales ajenos al ámbito quedan fuera de la visualización activa de una región o provincia. La caché de GeoJSON, el directorio y los sectores siguen usando identificadores de Laravel.

Territorio, Población, Salud, Educación, Planificación e Inversión son accesos principales. «Más sectores» contiene Economía, Agua y saneamiento, Infraestructura, Medio ambiente, Turismo, Desarrollo social y Gobierno municipal. El catálogo conserva los enlaces anteriores y los identificadores `tema=proyectos` y `tema=presupuesto`. El color sectorial complementa las etiquetas. Los límites conservan sus colores oficiales y las escalas de población llevan leyendas propias.

## Referencias y alcance visual

- **Excel.** `BD Estrategica Proyectos GADLP ABC 2027.xlsx`, hoja `Panel_Estrategico`, celdas B10:O63. La comparación institucional inspira los conteos y costos, el semáforo, el desglose por ejes y tipos de intervención y la lectura provincial. Se conservan las diferencias entre POA GADLP 2027 y cartera ABC de la agenda de mayo de 2026. Las cifras del portal proceden de Laravel.
- **Portales públicos.** La OCDE ofrece perfiles y comparaciones por escala territorial. Eurostat mantiene la exploración geográfica al cambiar de tema estadístico. El portal municipal de La Paz dedica entradas propias a demografía, salud y educación. SIMRED aplica estos criterios al directorio, el mapa persistente y los accesos ciudadanos por sector. [OECD Local Data Portal](https://www.oecd.org/en/data/tools/oecd-local-data-portal.html) · [Atlas Estadístico de Eurostat](https://ec.europa.eu/eurostat/statistical-atlas/) · [Portal Geoestadístico de La Paz](https://sitservicios.lapaz.bo/geoestadistico/)
- **Identidad y accesibilidad.** Se conservaron Poppins y los colores institucionales de `theme.css`. La jerarquía de búsqueda y divulgación se apoyó en la guía pública de USWDS y las visualizaciones estadísticas en las referencias de ONS. [USWDS Search](https://designsystem.digital.gov/components/search/) · [ONS Data visualisation](https://service-manual.ons.gov.uk/data-visualisation)
- **Cuarta imagen y PDF.** Los archivos no estaban en el adjunto ni en las carpetas de referencias revisadas. La comparación visual directa con la cuarta imagen queda pendiente. Se implementó la composición descrita en el documento, con buscador, mapa y leyenda a la izquierda, y ficha, sectores y datos a la derecha. Los pares de capturas comparan la versión anterior del repositorio con la implementación actual.

Council contrastó la navegación permanente frente a los tableros por sector y priorizó porcentajes con denominador visible y accesos ciudadanos a Salud y Educación. Participaron revisiones de cartografía y Gobierno municipal, visualización demográfica y contratos de inversión. Se aplicaron Public UI Refiner, Modern Web Guidance, Vue Best Practices, Tailwind, Ponytail, Laravel Boost y lectura de Spreadsheets. Playwright en Edge se usó para las pruebas visuales y funcionales. MemPalace devolvió un error de transporte en la consulta y el registro de decisiones.

El buscador, el directorio y las pestañas permiten llegar al mismo territorio por teclado. El foco visible, el enlace móvil a sectores, las etiquetas junto a los iconos y las tablas de indicadores complementan la lectura visual del mapa y los gráficos. La revisión verificó recorridos con teclado, legibilidad y desbordamiento en los tamaños indicados abajo. La conformidad integral WCAG 2.2 AA queda pendiente de una auditoría con tecnologías de asistencia.

## Componentes y contratos

| Responsabilidad | Archivos principales | API pública |
| --- | --- | --- |
| Ámbito, ruta y navegación | `app/pages/simred/index.vue`, `ObservatoryTerritoryWorkspace.vue`, `ObservatoryAtlasNavigation.vue`, `simredTopics.ts` | `/api/public/regions`, `/provinces`, `/municipalities`, `/municipalities/{id}` |
| Cartografía y superficie | `ObservatoryMap.client.vue`, `useObservatoryBoundaries.ts`, `observatoryArea.ts` | `/api/public/{region,province,municipality}-boundaries`, `/map-layers`, `/map-layers/{id}/geojson` |
| Caracterización y POA | `ObservatoryTerritoryOverview.vue`, `ObservatoryBudget.vue` | `/api/public/municipalities/{id}/poas`, versiones, documentos y archivos publicados |
| Gobierno municipal | `ObservatoryMunicipalGovernment.vue` | `/api/public/municipalities/{id}/terms`, `/terms/{term}/authorities`, `/authorities/{id}/photo` cuando hay foto pública |
| Indicadores | `ObservatoryIndicators.vue`, `app/data/simred/demonstration.ts` | Catálogo y geometrías oficiales para el ámbito. Indicadores de demostración locales |
| Inversión | `ObservatoryProjects.vue`, `ObservatoryInvestmentParticipation.vue`, `ObservatoryInvestmentBreakdown.vue`, `observatoryInvestment.ts`, `observatoryMoney.ts` | `/api/public/investment/{dashboard,distributions,institutions,projects}`, `/projects/{id}`, `/territories/{regions,provinces,municipalities}` |

La superficie se estima sobre los límites oficiales publicados, con cálculo esférico y descuento de huecos. El catálogo público consultado no proporciona altitud ni estadísticas demográficas oficiales. Gobierno municipal muestra únicamente autoridades, cargos y gestiones publicados. La documentación POA mantiene su propia consulta.

## Participación territorial y presupuesto

`Participación (%) = agregado del territorio / agregado departamental × 100`.

El numerador y el denominador se solicitan a `investment/dashboard`. El numerador agrega solo el ámbito seleccionado y el denominador conserva todos los filtros salvo el territorial. Una consulta ABC, por ejemplo, compara el territorio ABC con el departamento ABC. Los ámbitos regional y provincial alternativos de un municipio se solicitan a demanda y se identifican con su propio denominador.

La implementación convierte las cadenas monetarias a centavos con enteros de precisión arbitraria. Solo redondea la representación final del porcentaje. Un cero informado con denominador positivo produce 0 %. Un denominador nulo o cero, o un numerador sin monto, produce N/D. La comparación distingue costo conocido informado, presupuesto anual y conteo de proyectos. El periodo presupuestario usa `fiscal_year` y el año de publicación de la fuente usa `source_year`.

Las consultas usan los agregados deduplicados de Laravel. Las filas municipales o provinciales pueden incluir el mismo proyecto compartido. Cada barra es independiente, y la suma de participaciones de varios territorios puede superar 100 %. Las cifras corresponden a la cartera publicada y no se infiere ejecución a partir del costo.

## Demostración y cobertura

El modo `NUXT_PUBLIC_SIMRED_DEMO` sigue desactivado por defecto. Los temas con cifras de demostración muestran una identificación explícita. Población incluye preguntas sobre habitantes, niñez y juventud, adultos mayores, edad y sexo, evolución, migración, hogares y zona urbana y rural. Las interpretaciones derivan de los mismos perfiles municipales reproducibles. Salud y Educación aprovechan las series del escenario social. Las geometrías y la inversión nunca dependen del modo demostración.

Para añadir un sector oficial, verificar primero su definición, periodo, escala geográfica, cobertura, numeradores y denominadores. Implementar el consumo desde el módulo correspondiente y añadir su entrada al catálogo de sectores. Si existe información intramunicipal georreferenciada podrá incorporarse a Leaflet como capa con leyenda y fuente propias.

## Capturas y comprobaciones

Las imágenes están en [simred-capturas](simred-capturas/). Los pares `antes-*` y `despues-*` incluyen departamento, región, provincia, municipio, población, inversión, Salud, Educación, POA y participación. Salud y Educación aún usaban la vista territorial genérica en la versión anterior. Las capturas municipales actuales muestran el aviso de demostración. También se incluyeron el mapa temático de población regional, Gobierno municipal y el desglose de participación en escritorio.

- Playwright Edge al 100 % sobre el build de producción en 1920×1080, 1440×900, 1366×768, 768×1024 y 390×844. Se comprobó navegación territorial, foco, persistencia del mapa y adaptación sin desbordamiento horizontal. Se verificó el desplazamiento independiente en los tres tamaños de escritorio y el historial en 1440×900 y 390×844. [Resultados por resolución](simred-capturas/validacion.json)
- Con un 503 simulado se comprobó el reintento de delimitaciones, la selección de un polígono con teclado y su resaltado en el directorio. Al bloquear las teselas del mapa base, siguieron disponibles los límites y la navegación. Los enlaces directos a Salud y Educación conservaron el tema al recargar y el aviso de cobertura con la demostración desactivada.
- Con la demostración activada se recorrieron los nueve apartados de Población. El ranking departamental incluyó los 87 municipios y el cambio entre sectores conservó la misma instancia del mapa.
- Laravel local b28efae sirvió la cartera, sus agregados y Gobierno municipal. Nuestra Señora de La Paz aportó 4,36 % del costo informado departamental. Con el filtro ABC, aportó 2,26 % del total departamental de ABC. Se comprobaron los años de gestión, montos desconocidos y enlaces a fichas. Gobierno municipal mostró una autoridad de Alcaldía y once del Concejo. Se probaron en aislamiento los reintentos, la paginación y el descarte de respuestas tardías al cambiar de gestión.
- `node --test tests/observatory-money.test.mjs` comprobó los casos matemáticos solicitados y la precisión de centavos y solapamiento territorial. Se ejecutaron `npx nuxt typecheck`, `npm run build` y `git diff --check`.
- Los municipios consultados devolvieron POA vacíos y el catálogo local solo publicó delimitaciones. El flujo con documentos y las capas de infraestructura se probaron con respuestas aisladas de Playwright. Queda pendiente validar archivos reales disponibles en un entorno con esas publicaciones.
