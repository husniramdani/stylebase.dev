<script setup lang="ts">
/**
 * A label with a highlight band running through its letters, like an AI "Thinking…" state.
 * Its styles are in Skeleton.vue, which loads with it through index.ts.
 */
withDefaults(
  defineProps<{
    /** Seconds for one pass of the highlight */
    duration?: number
  }>(),
  { duration: 2 }
)
</script>

<template>
  <span class="ui-shm-text" :style="{ '--ui-shm-text-dur': `${duration}s` }">
    <slot />
  </span>
</template>
