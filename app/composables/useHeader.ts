export const useHeader = () => {
  const isNavigationReady = ref(false);
  const isMenuOpen = ref(false);
  const isScrolled = ref(false);

  function closeMenu(): void {
    isMenuOpen.value = false;
  }

  function toggleMenu(): void {
    isMenuOpen.value = !isMenuOpen.value;
  }

  function updateScrollState(): void {
    isScrolled.value = window.scrollY > 20;
  }

  onMounted(() => {
    isNavigationReady.value = true;
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
  });

  onBeforeUnmount(() => {
    window.removeEventListener("scroll", updateScrollState);
  });

  return { isNavigationReady, isMenuOpen, isScrolled, closeMenu, toggleMenu };
};
