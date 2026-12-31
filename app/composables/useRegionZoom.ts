const DURATION = 1200;

/**
 * Recorrido entre el mapa de regiones (0) y una región abierta (1), según la URL.
 * Todo lo que se ve depende de `progress`, así que volver a mitad de camino simplemente lo recorre al revés.
 */
export function useRegionZoom(openId: () => number | undefined) {
  const focusId = ref(openId());
  const progress = ref(focusId.value === undefined ? 0 : 1);
  let frame = 0;

  function run(target: 0 | 1): void {
    cancelAnimationFrame(frame);
    const from = progress.value;
    const duration = DURATION * Math.abs(target - from);
    if (!duration || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progress.value = target;
      return;
    }
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const part = Math.min(1, (now - start) / duration);
      progress.value = part === 1 ? target : from + (target - from) * part;
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  watch(openId, (id) => {
    if (id !== undefined) focusId.value = id;
    run(id === undefined ? 0 : 1);
  });
  onScopeDispose(() => { if (import.meta.client) cancelAnimationFrame(frame); });

  return { focusId, progress };
}
