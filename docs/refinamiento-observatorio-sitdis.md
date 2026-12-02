# Refinamiento del observatorio territorial SIMRED

Trabajo local en `public-sedalp`, rama `feat/redesign-public-observatorio-territorial`, sobre el árbol existente con `HEAD` en `2f1babc`. El alcance abarca el portal público.

## Referencia visual

Se recorrieron el resumen de SITDIS y su ficha en Playwright. Se compararon el menú lateral, los controles superiores, los indicadores, la cartografía con su leyenda y las vistas de escritorio y móvil. También se comprobó que al seleccionar Arani en el filtro de provincia se actualiza la ficha que describe el ámbito consultado. SIMRED adopta la jerarquía compacta y la proximidad entre mapa y datos, con su propia identidad SEDALP. [SITDIS](https://sitdis.labtecnosocial.org/) · [Descripción del proyecto de Lab TecnoSocial](https://labtecnosocial.org/sitdis-capacidad-desarrollo-territorial-cochabamba/)

## Qué cambió

SIMRED tiene un layout Nuxt persistente con menú adaptable. La ficha municipal sitúa el mapa y el selector a la izquierda y las autoridades a la derecha desde 1280 px. Los enlaces conservan el origen regional o provincial y el selector usa la pertenencia oficial del municipio para validar ese contexto. La inversión y la documentación publicada se consultan debajo.

- El menú enlaza el resumen departamental, las perspectivas de regiones, provincias y municipios, la inversión, las capas temáticas y la metodología. En móvil se despliega por teclado o toque.
- El resumen y las fichas usan encabezados más cortos, filtros a la vista, conteos procedentes de los catálogos públicos y una retícula más compacta. El mapa conserva su leyenda, sus controles y los estados de cobertura parcial.
- Las fichas regionales y provinciales muestran únicamente su contorno publicado y los municipios de su ámbito. Los enlaces del directorio y del mapa llevan el origen en la URL. La ficha municipal valida esa referencia con su registro oficial y vuelve a utilizar su pertenencia publicada si la referencia resulta inválida. Los indicadores municipales se filtran solo por `municipality_id`.
- El mapa municipal usa un contorno destacado y relleno semitransparente. El selector está debajo del visor. Alcaldía, Concejo y gestión ocupan la columna contigua. Se usan las fotografías publicadas cuando existen y el cargo procede del registro oficial de la autoridad. En móvil, el bloque de autoridades sigue al mapa y al selector.
- Los gráficos compactan las leyendas y permiten explorar valores con el puntero o el teclado. Las barras comparan el costo entre instituciones, los anillos presentan la distribución de proyectos y el mosaico separa ceros de montos ausentes. La dispersión compara costo y número de proyectos por provincia. Se conservan los datos exactos en bolivianos y las tablas asociadas.
- La organización de indicadores, instituciones, estados y listados sigue `Panel_Estrategico` de la base de proyectos GADLP y ABC. Los costos agregados proceden de Laravel y cuentan una sola vez cada proyecto en el total general. Los montos territoriales pueden superponerse.

## Diagnóstico de navegación

Antes del cambio, el recorrido observado una vez hidratado el portal produjo cero solicitudes HTML de documento y conservó `performance.timeOrigin`. El código usaba claves por ID para crear de nuevo el componente territorial. La recreación del visor y los estados de carga explican la ruptura visual en ese recorrido.

Ahora las rutas de SIMRED comparten un layout persistente. El cambio entre municipios actualiza el ID de la ficha, conserva el mapa Leaflet y reajusta su encuadre al polígono correspondiente. La interfaz acompaña la carga con estados locales. La caché de catálogos geográficos dura hasta un minuto durante la navegación y el botón de reintento vuelve a consultar el servicio. Los datos de autoridades e inversión siguen vinculados al municipio actual. [Layouts de Nuxt](https://learn.nuxt.com/en/concepts/layout) · [Navegación de Nuxt](https://learn.nuxt.com/en/concepts/routing)

## Guías y dependencias

Se aplicaron Modern Web Guidance, Web Design Guidelines, Vue Best Practices, la skill local de Nuxt 4, Public UI Refiner, Frontend App Builder, Ponytail y Playwright. El contexto del proyecto se recuperó en MemPalace. Council aportó revisiones independientes de lectura visual, validez del contexto territorial y persistencia de navegación. Las herramientas necesarias ya estaban instaladas.

La implementación conserva Leaflet y la iconografía existente con Lucide. Se evaluó Apache ECharts, que ofrece renderizado en servidor con SVG y Canvas. Las figuras del portal ya admiten valores textuales, interacción por teclado y la visualización requerida con los componentes existentes. Por ello se mantuvo la solución nativa sin nuevas dependencias. [Renderizado en servidor de Apache ECharts](https://echarts.apache.org/handbook/en/how-to/cross-platform/server/)

## Verificación

| Verificación | Resultado |
| --- | --- |
| `npx nuxt typecheck` y `npm run build` | Aprobadas con Nuxt 4.5.2. |
| Playwright sobre la compilación de producción | Aprobado a 1440, 1280, 768 y 390 px con una API local aislada. |
| Navegación | Cero solicitudes de documento en el recorrido probado. Misma instancia del menú y del nodo del mapa. Funcionaron Atrás, Adelante y la carga con respuesta demorada sin mostrar autoridades del municipio previo. |
| Contratos y peticiones | Se comprobaron el ámbito regional y provincial, el origen inválido, el filtro por institución, la separación de autoridades y la reutilización del catálogo y de las geometrías al cambiar de municipio. El ámbito de inversión municipal fue exclusivo. |
| Cartografía y documentos | Polígonos, selección y leyendas, dimensiones adaptadas, error y reintento, consulta de POA y reformulación, SSR e hidratación. |
| Gráficos y accesibilidad | Valores de los gráficos, cantidades desconocidas, lectura textual, foco y activación por teclado en leyendas, barras y dispersión. |
| Consola | El flujo final pasó sin errores inesperados de consola, solicitudes HTTP fallidas inesperadas ni advertencias de hidratación. Se comprobaron por separado el 503 simulado y el 404 esperado. |

## Capturas de antes y después

Las capturas del portal muestran datos y geometrías de prueba para cotejar la distribución de la interfaz.

| Vista | Antes | Después |
| --- | --- | --- |
| Resumen a 1440 px | [Antes](capturas/refinamiento-observatorio/antes/resumen-1440.png) | [Después](capturas/refinamiento-observatorio/despues/resumen-1440.png) |
| Resumen a 1280 px | [Antes](capturas/refinamiento-observatorio/antes/resumen-1280.png) | [Después](capturas/refinamiento-observatorio/despues/resumen-1280.png) |
| Resumen a 768 px | [Antes](capturas/refinamiento-observatorio/antes/resumen-768.png) | [Después](capturas/refinamiento-observatorio/despues/resumen-768.png) |
| Resumen a 390 px | [Antes](capturas/refinamiento-observatorio/antes/resumen-390.png) | [Después](capturas/refinamiento-observatorio/despues/resumen-390.png) |
| Ficha municipal en escritorio | [Antes](capturas/refinamiento-observatorio/antes/municipio-1440.png) | [Después](capturas/refinamiento-observatorio/despues/municipio-1440.png) |
| Panorama de inversión | [Antes](capturas/refinamiento-observatorio/antes/inversion-1440.png) | [Después](capturas/refinamiento-observatorio/despues/inversion-1440.png) |

[Después de la ficha municipal en móvil](capturas/refinamiento-observatorio/despues/municipio-390.png) · [Autoridades en móvil](capturas/refinamiento-observatorio/despues/autoridades-390.png)

## Límites y entrega

La disponibilidad efectiva de geometrías, documentos y fotografías depende de lo publicado por Laravel. Queda pendiente contrastar la cobertura en un entorno institucional autorizado y realizar una auditoría integral con tecnologías de asistencia.

Commit sugerido `refactor(public): refinar diseño y navegación del observatorio territorial`.
