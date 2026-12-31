import type { SimredLink } from "~/types/simred";
import { departmentTopicOf } from "~/utils/departmentTopics";
import { LEVELS } from "~/utils/territoryStats";

/** Enlaces entre niveles del SITD; conservan la temática de la URL (?tema=). */
export function useSitdLink() {
  const route = useRoute();
  const topic = computed(() => departmentTopicOf(route.query.tema));
  const link: SimredLink = (target, id = null, tema = topic.value?.id) => ({
    path: target === "department" ? "/simred" : `/simred/${LEVELS[target].slug}${id === null ? "" : `/${id}`}`,
    query: tema ? { tema } : undefined,
  });
  return { topic, link };
}
