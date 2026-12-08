# Observatorio Territorial SIMRED

## Diseño

El alcance es la navegación interna de SIMRED. El layout recupera la cabecera y el pie institucionales, y adapta al ancho disponible la búsqueda, el mapa, el directorio y los temas. En pantallas angostas, un solo menú temático se abre con un botón accesible. El menú de escritorio mantiene su posición mientras se recorre el contenido.

Council comparó la entrada directa al explorador con una entrada centrada en un informe. Se eligió el explorador para permitir la selección inmediata del territorio. Se incorporó un resumen de las fuentes y la cobertura para orientar a quienes llegan por un enlace directo. La columna contextual se usa en las vistas cartográficas. Los temas con tablas y gráficos aprovechan todo el ancho del contenido.

- La OCDE ofrece mapa, perfil y gráficos diferenciados. SIMRED toma el criterio de mantener un lugar de referencia al cambiar de tipo de consulta. [OECD Local Data Portal](https://localdataportal.oecd.org/)
- Eurostat hace explícito el nivel geográfico y la leyenda. SIMRED muestra el alcance del catálogo junto a la cobertura cartográfica publicada. [Atlas Estadístico de Eurostat](https://ec.europa.eu/eurostat/statistical-atlas/)
- El GAMLP organiza por temas sus mapas del municipio de La Paz. SIMRED usa una agrupación temática acorde con sus competencias departamentales. [Portal Geoestadístico de La Paz](https://sitservicios.lapaz.bo/geoestadistico/)
- Los Reportes Comunales de Chile organizan las fichas por dominios estadísticos. El criterio complementa el explorador en las vistas temáticas. [Biblioteca del Congreso Nacional de Chile](https://www.bcn.cl/siit/reportescomunales/index.html)
- Las reglas de orientación, estados activos y presentación de indicadores se contrastaron con las guías oficiales de Reino Unido y Estados Unidos. [GOV.UK Breadcrumbs](https://design-system.service.gov.uk/components/breadcrumbs/) · [USWDS Side Navigation](https://designsystem.digital.gov/components/side-navigation/) · [ONS Data Visualisation](https://service-manual.ons.gov.uk/data-visualisation) · [Guía de gráficos de Escocia](https://designsystem.gov.scot/guidance/charts)
- Se consultó la documentación pública de SITDIS para entender su propósito de integrar preguntas económicas, sociales y ambientales para la planificación local. [CIPCA](https://www.cipca.org.bo/trabaja-con-nosotros/consultorias/consultoria-sistema-de-informacion-territorial-que-integre-informacion-estadistica-geoespacial-e-indicadores-de-fuentes-oficiales-para-el-desarrollo-integral)

## Rutas y componentes

| URL | Uso |
| --- | --- |
| `/simred` | Departamento de La Paz |
| `/simred/regiones/{id}` | Región y sus municipios |
| `/simred/provincias/{id}` | Provincia y sus municipios |
| `/simred/municipios/{id}` | Municipio y sus vínculos oficiales |
| `?tema=proyectos&proyecto={id}` | Proyecto individual en el ámbito de la URL |

`tema` conserva el tema al cambiar de territorio. `vista` identifica la perspectiva departamental. `origen` recupera el enlace a la región o provincia desde la que se abrió el municipio y se valida contra el catálogo. Las regiones y las provincias son agrupaciones independientes de municipios.

`layouts/observatorio.vue` define el layout. La página de SIMRED deriva el contexto de la URL. `simredTopics.ts` reúne las etiquetas, descripciones y disponibilidad. Las vistas comparten `TerritoryContext` y cargan mapa, proyectos, POA o indicadores según el tema. La instancia Leaflet se conserva mientras se navega entre ámbitos del explorador. Las descargas GeoJSON se hacen por nivel y se reutilizan durante la sesión.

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

Para incorporar un indicador oficial, confirma su endpoint público, definición, unidad, fecha de corte, cobertura y regla de agregación. Conecta el módulo existente al nuevo contrato y conserva el tratamiento de valores faltantes. La demostración municipal usa su límite oficial como referencia de localización. La distribución interna requiere datos georreferenciados reales.

## Comprobaciones

Playwright en Edge comprobó los recorridos de navegación y la ausencia de desbordamiento en el observatorio a 1920×1080, 1440×900, 1366×768, 768×1024 y 390×844, al 100 %. Se verificaron rutas directas, navegación por mapa y directorio, relaciones territoriales, colores, reutilización de la instancia Leaflet, cobertura parcial, reintento y caída del mapa base. Se cargó el mapa de portada desde sus propios componentes. La demostración activada se verificó a 1440×900 y 390×844.

La cartera real se probó en escritorio y móvil con filtros, totales, distribución, paginación y detalle compartible. Los dos municipios consultados en Laravel devolvieron listas de POA vacías. Una respuesta interceptada en Playwright permitió probar por separado el reintento, la versión inicial, la reformulación, una gestión sin versiones y los enlaces de varios documentos. La descarga de un PDF real queda pendiente de una publicación disponible.

Se ejecutaron `npx nuxt typecheck`, `npm run build`, `git diff --check` y `npm audit`. La auditoría del lockfile detectó 9 alertas moderadas y 1 alta en dependencias existentes.
