<script setup lang="ts">
import type { NewsVideo } from "~/types/news";

const props = withDefaults(defineProps<{ videos: NewsVideo[]; headingLevel?: "h2" | "h3" }>(), { headingLevel: "h3" });
const titleId = useId();
const videoHeading = computed(() => props.headingLevel === "h2" ? "h3" : "h4");
</script>

<template>
  <section v-if="videos.length" :aria-labelledby="titleId">
    <div class="mb-5 flex items-center gap-3">
      <NewsIcon name="play" class="size-5 text-brand-copper-dark" />
      <component :is="headingLevel" :id="titleId" class="text-lg font-semibold">Videos</component>
    </div>
    <div class="grid gap-6">
      <article v-for="video in videos" :key="video.position">
        <component :is="videoHeading" class="mb-3 text-sm font-semibold">{{ video.title }}</component>
        <div class="aspect-video overflow-hidden rounded-card bg-brand-navy">
          <iframe
            v-if="getYouTubeEmbedUrl(video.youtubeUrl)"
            :src="getYouTubeEmbedUrl(video.youtubeUrl)!"
            :title="video.title"
            loading="lazy"
            class="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
          />
        </div>
      </article>
    </div>
  </section>
</template>
