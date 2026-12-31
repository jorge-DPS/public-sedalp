import { easeCubicInOut, interpolate, timeout, timer } from "d3";
import type { PyramidFrame } from "~/utils/populationStats";

const MOVE = 900;
const STAY = 600;

/** Hombres y mujeres de cada edad, uno tras otro. */
export const pyramidParts = (frame?: PyramidFrame): number[] => frame?.rows.flatMap((row) => [row.menPart, row.womenPart]) ?? [];

/** Paso animado de una pirámide a la siguiente. Con movimiento reducido cambia sin transición. */
export function usePyramidPlay(frames: () => PyramidFrame[]) {
  const selected = ref(frames().length - 1);
  const playing = ref(false);
  const shown = shallowRef(pyramidParts(frames().at(-1)));
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  let running: { stop: () => void } | undefined;
  function halt(): void {
    running?.stop();
    running = undefined;
    playing.value = false;
  }

  function move(index: number, done?: () => void): void {
    running?.stop();
    selected.value = index;
    const target = pyramidParts(frames()[index]);
    if (still()) {
      shown.value = target;
      if (done) running = timeout(done, MOVE);
      return;
    }
    const between = interpolate(shown.value, target);
    const clock = timer((elapsed) => {
      const progress = Math.min(1, elapsed / MOVE);
      // `interpolate` reutiliza su lista: sin la copia, Vue no nota el cambio.
      shown.value = [...between(easeCubicInOut(progress))];
      if (progress < 1) return;
      clock.stop();
      done?.();
    });
    running = clock;
  }

  function choose(index: number): void {
    halt();
    move(index);
  }

  /** Recorre los censos una vez y queda en el último. */
  function play(): void {
    halt();
    playing.value = true;
    const step = (index: number): void => move(index, () => {
      if (index >= frames().length - 1) return halt();
      running = timeout(() => step(index + 1), STAY);
    });
    step(selected.value >= frames().length - 1 ? 0 : selected.value + 1);
  }

  watch(frames, (list) => {
    halt();
    selected.value = list.length - 1;
    shown.value = pyramidParts(list.at(-1));
  });
  onBeforeUnmount(halt);
  return { selected, playing, shown, still, choose, play, halt };
}
