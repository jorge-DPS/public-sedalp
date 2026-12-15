# Observatorio Territorial SIMRED

> Desde el rediseño v4, `/simred` es el dashboard territorial descrito en [SIMRED · Dashboard territorial](simred-dashboard-territorial.md). Este documento conserva las decisiones de las fases anteriores; los componentes del atlas y los datos de demostración se retiraron.

La implementación actual se describe en [Atlas territorial multisectorial de SIMRED](simred-atlas-multisectorial.md). Las secciones de diseño de la pantalla inicial y de las fichas documentan las fases anteriores.

## Diseño

El alcance es la navegación interna de SIMRED. El layout recupera la cabecera y el pie institucionales, y adapta al ancho disponible la búsqueda, el mapa y el directorio. Las fichas de región, provincia y municipio tienen una navegación horizontal de temas con desplazamiento y estado activo.

Council comparó la entrada directa al explorador con una entrada centrada en un informe. Se eligió el explorador para permitir la selección inmediata del territorio. Se incorporó un resumen de las fuentes y la cobertura para orientar a quienes llegan por un enlace directo. La columna contextual se usa en las vistas cartográficas. Los temas con tablas y gráficos aprovechan todo el ancho del contenido.

- La OCDE ofrece mapa, perfil y gráficos diferenciados. SIMRED toma el criterio de mantener un lugar de referencia al cambiar de tipo de consulta. [OECD Local Data Portal](https://localdataportal.oecd.org/)
- Eurostat hace explícito el nivel geográfico y la leyenda. SIMRED muestra el alcance del catálogo junto a la cobertura cartográfica publicada. [Atlas Estadístico de Eurostat](https://ec.europa.eu/eurostat/statistical-atlas/)
- El GAMLP organiza por temas sus mapas del municipio de La Paz. SIMRED usa una agrupación temática acorde con sus competencias departamentales. [Portal Geoestadístico de La Paz](https://sitservicios.lapaz.bo/geoestadistico/)
- Los Reportes Comunales de Chile organizan las fichas por dominios estadísticos. El criterio complementa el explorador en las vistas temáticas. [Biblioteca del Congreso Nacional de Chile](https://www.bcn.cl/siit/reportescomunales/index.html)
- Las reglas de orientación, estados activos y presentación de indicadores se contrastaron con las guías oficiales de Reino Unido y Estados Unidos. [GOV.UK Breadcrumbs](https://design-system.service.gov.uk/components/breadcrumbs/) · [USWDS Side Navigation](https://designsystem.digital.gov/components/side-navigation/) · [ONS Data Visualisation](https://service-manual.ons.gov.uk/data-visualisation) · [Guía de gráficos de Escocia](https://designsystem.gov.scot/guidance/charts)
- Se consultó la documentación pública de SITDIS para entender su propósito de integrar preguntas económicas, sociales y ambientales para la planificación local. [CIPCA](https://www.cipca.org.bo/trabaja-con-nosotros/consultorias/consultoria-sistema-de-informacion-territorial-que-integre-informacion-estadistica-geoespacial-e-indicadores-de-fuentes-oficiales-para-el-desarrollo-integral)

### Pantalla inicial departamental

La fase parte del commit `520359e`. Council eligió el mapa y el directorio en paralelo en escritorio porque permiten identificar una geometría y abrir su ficha desde la misma vista. En tablet y móvil se apilan, con el enlace «Buscar territorios» antes del mapa para llegar directamente al campo de búsqueda.

La pantalla departamental comparte el contenedor de la cabecera institucional, con un máximo de 1240 píxeles. En escritorio, el mapa y el directorio distribuyen ese ancho disponible. Un solo campo busca por nombre en todo el catálogo o en la perspectiva seleccionada. Al cambiar de perspectiva se limpia la búsqueda y se actualizan el mapa, la leyenda y el listado. Las filas de regiones y provincias muestran sus cantidades de municipios a partir de `region_id` y `province_id`. El catálogo y las geometrías conservan conteos independientes de registros y delimitaciones publicadas.

El mapa departamental usa la instancia existente de Leaflet. El encuadre aprovecha la altura disponible y se restablece al cambiar de perspectiva o territorio. El cambio de tamaño del contenedor conserva el centro y la escala cuando la persona ya ajustó la vista. El resaltado conecta el directorio y el mapa con los identificadores de la perspectiva activa.

### Fichas territoriales y lectura temática

Council eligió una distribución aproximada de 40 % para el mapa y 60 % para los datos. La ficha aprovecha el ancho del navegador en escritorio. El panel de información se desplaza de forma independiente cuando hay altura suficiente. En tablet y móvil el mapa aparece primero y la información continúa en el desplazamiento de la página. Los temas usan enlaces con estado activo, navegación por teclado y controles de desplazamiento horizontal.

`ObservatoryTerritoryWorkspace.vue` mantiene la instancia principal de Leaflet fuera de los módulos. Cambiar de tema, escala estadística o capa de infraestructura conserva la cámara. Cambiar de territorio actualiza el encuadre del mismo mapa. La animación de transición respeta la preferencia de movimiento reducido. Los municipios se seleccionan por el mapa o el directorio y conservan el tema y el origen cuando la pertenencia real lo permite. Solo se recrea el contenido temático al cambiar de ámbito para evitar indicadores de un territorio anterior.

La ficha técnica muestra datos del catálogo público y calcula la superficie aproximada sobre el límite oficial publicado cuando hay una geometría completa identificada para el territorio. El cálculo es esférico, en km², y descuenta los huecos de los polígonos. Un límite ausente, ambiguo o inválido se muestra como «No disponible». Las cifras de población y densidad ilustrativa llevan su propia identificación de demostración.

La pestaña inicial de la ficha incluye resumen de proyectos publicado y acceso a POA. La inversión y el POA usan sus contratos públicos, con filtros adaptados al ancho del panel. Infraestructura envía la capa pública seleccionada al mapa principal. La lista distingue la cobertura publicada de la cartera de proyectos que se consulta por sector.

## Rutas y componentes

| URL | Uso |
| --- | --- |
| `/simred` | Departamento de La Paz |
| `/simred/regiones/{id}` | Región y sus municipios |
| `/simred/provincias/{id}` | Provincia y sus municipios |
| `/simred/municipios/{id}` | Municipio y sus vínculos oficiales |
| `?tema=proyectos&proyecto={id}` | Proyecto individual en una ficha regional, provincial o municipal |

`tema` conserva el sector al cambiar de ámbito, incluido el departamento. `vista` identifica la perspectiva departamental y se conserva al abrir una ficha. `origen` recupera el enlace a la región o provincia desde la que se abrió el municipio y se valida contra el catálogo. Las regiones y las provincias son agrupaciones independientes de municipios.

`layouts/observatorio.vue` define el layout. La página de SIMRED deriva el contexto de la URL. `simredTopics.ts` reúne las etiquetas, descripciones y disponibilidad. Las vistas comparten `TerritoryContext`. El espacio de ficha mantiene el mapa y carga la información del tema activo. Las descargas GeoJSON se hacen por nivel y se reutilizan durante la sesión.

## Datos disponibles

Base contrastada del portal `9b78152`. Laravel local y rama remota de referencia `b28efae`. Boost identificó Laravel 13.23.

| Módulo | Disponibilidad | Fuente y comportamiento |
| --- | --- | --- |
| Territorio | Publicado | `/api/public/{regions,provinces,municipalities}`, paginados con `meta.last_page`, y `/api/public/municipalities/{id}`. Las relaciones se resuelven con `region_id` y `province_id`. |
| Delimitaciones | Publicado, con cobertura variable | `/api/public/{region,province,municipality}-boundaries`. GeoJSON `FeatureCollection` con clave territorial, nombre y `properties.color`. Gris neutro para un color ausente o inválido. Se comprobaron 7 regiones, 20 provincias y 87 municipios en la instancia local. |
| Proyectos | Publicado | `/api/public/investment/{institutions,projects,dashboard,distributions}`, `/projects/{id}` y `/territories/{regions,provinces,municipalities}` bajo el mismo prefijo. El alcance usa uno de `region_id`, `province_id` o `municipality_id`. |
| Presupuesto municipal | Contrato disponible, con cobertura variable | `/api/public/municipalities/{id}/poas` y recursos hijos de versiones, documentos y archivos. La consulta se hace sobre un municipio incluso si el punto de entrada es una región o provincia. |
| Infraestructura | Parcial | `/api/public/map-layers` y `/api/public/map-layers/{id}/geojson` para las capas publicadas. El catálogo local tiene las tres delimitaciones y carece de capas de infraestructura. La cartera de proyectos se consulta mediante su propio módulo. |
| Población, economía, desarrollo social, servicios básicos, medio ambiente y turismo | En preparación | La instancia actual no publica indicadores para esos temas. Los ejemplos reproducibles residen en `app/data/simred/demonstration.ts`. |

La cartera muestra proyectos publicados, costo total informado, disponibilidad de costos, gestión presupuestaria y distribuciones. Los agregados y la deduplicación proceden de Laravel. `source_year` identifica el corte de la fuente y `fiscal_year` identifica la gestión presupuestaria. Los valores desconocidos aparecen como «N/D». El costo de un proyecto, su presupuesto anual y su ejecución son magnitudes distintas.

La fuente de financiamiento y los avances físico y financiero quedan pendientes de publicación en el contrato público. El detalle usa la institución y la unidad ejecutora informadas por Laravel.

## Datos de demostración

`NUXT_PUBLIC_SIMRED_DEMO=true` habilita la vista de demostración. El valor por defecto es `false`. La vista identifica los datos como no oficiales y agrega municipios por sus pertenencias verificadas. Las cantidades se suman por periodo. Las tasas se calculan con la suma de numeradores y denominadores. La información publicada de infraestructura conserva su propio origen.

La demostración demográfica mantiene seis vistas de población con datos reproducibles para sexo, edad, zona urbana y rural, evolución, migración y vivienda. Al agrupar municipios, la población, los hogares y las viviendas se suman dentro del mismo periodo. El mapa temático utiliza la geometría municipal oficial y escalas independientes de los colores territoriales para población, densidad e infancia. La densidad se calcula solo cuando también está disponible la superficie correspondiente.

Para incorporar un indicador oficial, confirma su endpoint público, definición, unidad, fecha de corte, cobertura y regla de agregación. Conecta el módulo existente al nuevo contrato y conserva el tratamiento de valores faltantes. La demostración municipal usa su límite oficial como referencia de localización. La distribución interna requiere datos georreferenciados reales.

## Comprobaciones

Playwright en Edge comprobó los recorridos de navegación y la ausencia de desbordamiento en el observatorio a 1920×1080, 1440×900, 1366×768, 768×1024 y 390×844, al 100 %. Se verificaron rutas directas, navegación por mapa y directorio, relaciones territoriales, colores, reutilización de la instancia Leaflet, cobertura parcial, reintento y caída del mapa base. Se cargó el mapa de portada desde sus propios componentes. La demostración activada se verificó a 1440×900 y 390×844.

La cartera real se probó en escritorio y móvil con filtros, totales, distribución, paginación y detalle compartible. Los dos municipios consultados en Laravel devolvieron listas de POA vacías. Una respuesta interceptada en Playwright permitió probar por separado el reintento, la versión inicial, la reformulación, una gestión sin versiones y los enlaces de varios documentos. La descarga de un PDF real queda pendiente de una publicación disponible.

Se ejecutaron `npx nuxt typecheck`, `npm run build`, `git diff --check` y `npm audit`. La auditoría del lockfile detectó 9 alertas moderadas y 1 alta en dependencias existentes.

La fase departamental se verificó al 100 % en los mismos cinco tamaños. Playwright comprobó la búsqueda contextual y global, las tres perspectivas, los colores y encuadres de Laravel, el resaltado entre mapa y directorio, la selección por teclado, los enlaces directos y el historial. También comprobó el regreso desde las fichas sin remontar Leaflet y el estado de cobertura parcial con reintento.
