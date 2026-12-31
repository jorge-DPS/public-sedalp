# Pirámide de edades animada (29/12/2026)

Resumen de la conversación con Claude que dio origen a este cambio, para continuarla en Claude Code.

## Estado actual (propuesta aprobada el 29/12/2026)

`SitdPyramids.vue` reemplaza a `SitdPyramidMotion.vue`, que se conserva sin uso. Hombres a la izquierda, edades al centro, mujeres a la derecha.

- «Por capas», la inicial: 2001 en relleno arena, 2012 en contorno cobre y 2024 en contorno azul marino, con una casilla por censo.
- «Animada»: 1,5 s por censo, con 0,9 s de transición (`usePyramidPlay.ts`); 2001 queda en línea punteada. Con movimiento reducido no arranca sola ni hace transiciones.

Lo que sigue describe la versión anterior.

## Qué se hizo

- `SitdPyramidMotion.vue`: pirámide que pasa de 2001 a 2012 y 2024, con botón «Reproducir» y un botón por censo. Está en `/simred?tema=poblacion`, tema «Edades», en lugar de la pirámide fija del último censo.
- Los datos son los publicados: `age_pyramid` de cada censo en `GET /api/public/population`. No hay cifras de demostración.
- Todos los años usan la misma escala, en porcentaje de la población total de cada censo. La línea punteada es el primer censo.
- `pyramidFrames` (`utils/populationStats.ts`) deja fuera los censos cuyos grupos de edad no coinciden con los del último. Con menos de dos censos comparables se muestra `SitdPyramid.vue`.
- «Descargar datos» incluye ahora la pirámide de todos los censos; antes solo la del último.
- Si el sistema pide menos movimiento, cambia de año sin animación.
- Vista «Comparar», la inicial desde el 29/12/2026: los tres censos superpuestos. Cada fila muestra las cifras de los tres, y `pyramidChange` resume el cambio en los grupos de 0 a 4 y de 60 años o más.

## Librerías

- **D3** (`d3`, `@types/d3`), licencia ISC. Se usa para la escala y la animación; Vue dibuja las barras.
- **Highcharts** (`highcharts`): instalada a pedido, **ningún componente la usa todavía**. Es gratuita solo para uso personal o educativo no comercial. Antes de publicar un gráfico con ella en el portal hay que confirmar la licencia de SEDALP: <https://shop.highcharts.com/license-eula>.

## Grupos de edad del INE, Censo 2024

El INE los publica como «edad por etapa de la vida». Los nombres «grupos funcionales» y «grupos etarios» se refieren a lo mismo.

| Etapa | Edad |
| --- | --- |
| Primera infancia | 0 a 5 |
| Niñas y niños | 6 a 11 |
| Adolescentes | 12 a 17 |
| Jóvenes | 18 a 28 |
| Adultas y adultos jóvenes | 29 a 39 |
| Adultas y adultos | 40 a 59 |
| Adultas y adultos mayores | 60 o más |

- Estos rangos no salen de los grupos quinquenales de la pirámide (12 a 17 corta 10-14 y 15-19). Hace falta la edad año por año, que se obtiene en <https://redatam.ine.gob.bo> para 2001, 2012 y 2024.
- Referencias legales: Ley 548 (niñez hasta los 12 años, adolescencia de 12 a 18), Ley 342 (juventud de 16 a 28) y Ley 369 (personas adultas mayores desde los 60).

## Otras ideas conversadas, sin implementar

- Barras de diferencia 2024 menos 2001: qué edades ganaron y perdieron peso.
- «Si La Paz fuera 100 personas», con las etapas de la vida. Requiere la edad año por año.
- Los gráficos 3D deforman la comparación; conviene evitarlos para cifras.

## Comprobaciones

`node --test tests/*.mjs`, `npx nuxt typecheck` y `npm run build` sin errores, y navegador a 1440 y 390 px, en una copia del proyecto con una API de prueba. Falta verla con la API real de Laravel.
