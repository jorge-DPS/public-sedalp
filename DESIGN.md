# Diseño del portal público SEDALP y SIMRED

## Dirección visual

El portal es una puerta de acceso a información y servicios públicos de La Paz. SIMRED es un atlas de consulta territorial. Comparten la identidad de SEDALP, la tipografía Poppins, los logotipos aprobados y la misma cabecera y pie. La portada usa fotografía institucional y composición editorial. El observatorio trabaja como una página continua de datos, con mapa, directorio y tablas.

## Arquitectura de información

| Experiencia | Primer acceso | Consulta de detalle |
| --- | --- | --- |
| SEDALP | SIMRED, asistencia técnica, normativa y noticias | Presentación institucional y contenidos publicados |
| SIMRED | Explorar La Paz, inversiones, capas temáticas y metodología | Fichas regionales, provinciales y municipales, y proyectos |
| Municipio | Ubicación y accesos a secciones | Mapa y selector, autoridades por gestión, inversiones y documentación publicada |

Las regiones y provincias son perspectivas independientes. Ambas relacionan municipios mediante el catálogo publicado. El selector de perspectiva pertenece al explorador y el menú lateral pertenece a las tareas del observatorio. Las fichas conservan enlaces directos y anclas para los contenidos extensos.

## Identidad y escala

- **Poppins.** Texto de 14–16 px, metadatos de 12–14 px, títulos de ficha de 24–32 px y título de portada de hasta 48 px según el ancho y la longitud. Usa pesos 400–600 para lectura y orientación. Aplica números tabulares en indicadores y tablas.
- **Colores.** Ver [theme.css](app/assets/css/theme.css). Fondo blanco, azul oscuro `#1D2532` para encabezados y acciones, cobre `#A78A48` para acentos y cobre oscuro `#886F38` para foco en superficies claras. Crema `#F2F0E6` para resaltar contexto. Los grises institucionales son secundarios. Usa `text-body` para texto normal sobre blanco.
- **Espaciado.** Trabaja con una unidad de 4 px. Usa 8–16 px para relaciones próximas, 16–24 px entre columnas y 24–48 px entre secciones. Mantén los títulos cerca de su contenido.
- **Retícula.** Portada con bloques de texto y fotografía, seguida de listas y secciones editoriales. Observatorio con menú persistente en escritorio y controles locales junto a su contenido. El mapa y el directorio comparten retícula en tablet y escritorio. La ficha municipal muestra autoridades junto al mapa desde `lg` y las apila después del mapa y el selector en móvil.
- **Iconos.** Lucide es la familia de interfaz. Úsala para indicar una acción o mejorar la lectura de un estado. Mantén el texto visible cuando el icono sea ambiguo.

## Cartografía y navegación

El mapa es una herramienta, con límites, controles de encuadre y pantalla completa, escala y atribución. La leyenda se lee fuera del lienzo. Diferencia contorno del territorio, municipios del catálogo y municipio seleccionado. Acompaña cualquier señal de color con una etiqueta. El directorio sigue disponible ante cobertura parcial y permite abrir fichas sin usar el mapa.

Mantén `NuxtLink` para navegación interna y el layout del observatorio entre fichas. Conserva parámetros compartibles, Atrás y Adelante. El selector municipal usa el origen regional o provincial cuando coincide con los vínculos oficiales. Al cambiar de municipio, descarta las respuestas del anterior y conserva la instancia del mapa cuando corresponde.

## Costo, gráficos y tablas

- El indicador monetario es el **costo total informado de proyectos asociados**, en bolivianos. Consume las sumas deduplicadas de Laravel. Una fila territorial puede incluir el mismo proyecto que otra. Los subtotales territoriales no son sumables entre sí.
- Usa barras horizontales para magnitudes por institución, sector, eje o tipo. Usa barras agrupadas para estados entre instituciones y un semáforo textual para el color del catálogo. Conserva una tabla para la lectura exacta. Presenta gráficos adicionales cuando respondan otra pregunta.
- Los ejes parten de cero en barras y las etiquetas expresan unidades. Cobre y azul distinguen series de instituciones. La paleta de estado pertenece al semáforo y conserva su etiqueta. Muestra `N/D` para costos sin dato y preserva un costo informado en cero.
- Las tablas usan encabezados HTML, texto alineado a la izquierda y números a la derecha. Si una tabla comparativa necesita desplazamiento, mantenlo dentro del bloque y permite alcanzarlo por teclado. Los listados publicados conservan sus enlaces, filtros y paginación.

## Estados y accesibilidad

La carga mantiene el espacio de los controles principales. Los errores indican qué no se pudo consultar y ofrecen reintento si existe. Un catálogo vacío explica qué falta. La documentación municipal aparece cuando está publicada y sus versiones se consultan con controles nativos.

Conserva foco visible, enlace para saltar al contenido, nombres accesibles y controles que operan por teclado. Los encabezados y anclas respetan la cabecera fija. No dependas solo del color, del puntero ni de animaciones. Usa 44 px como referencia para controles táctiles principales y respeta el movimiento reducido.

## Patrones visuales prohibidos

Evita tarjetas para cada campo, mosaicos decorativos, paneles anidados, banners grandes en páginas internas, degradados ornamentales, desenfoque de fondo, sombras añadidas al contorno, iconos en cada título, etiquetas promocionales, gráficos 3D, visualizaciones redundantes y datos de ejemplo visibles en producción.

## Referencias

[SITDIS](https://sitdis.labtecnosocial.org/) para proximidad entre filtros, mapa y datos. [GOV.UK Design System](https://design-system.service.gov.uk/) y [USWDS](https://designsystem.digital.gov/) para navegación institucional, formularios y agrupación. [Office for National Statistics](https://service-manual.ons.gov.uk/data-visualisation/guidance) para unidades, escalas, etiquetas y selección de gráficos.
