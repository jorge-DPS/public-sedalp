/** Tamaño real de un elemento en px y si la pantalla es ancha (1024 px o más). Sin dato en el servidor. */
export function useElementSize(element: Readonly<Ref<HTMLElement | null>>) {
  const size = ref<{ width: number; height: number; wide: boolean }>();
  onMounted(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (width && height) size.value = { width, height, wide: matchMedia("(min-width: 64rem)").matches };
    });
    observer.observe(element.value!);
    onBeforeUnmount(() => observer.disconnect());
  });
  return size;
}
