<script setup lang="ts">
/**
 * Wraps the skeletons that stand in for one area: role="status" with aria-busy, and a fade-in after 150ms.
 * Give it the real layout's class, so the grid or list is the same one the data fills.
 * Its styles are in Skeleton.vue, which loads with it through index.ts.
 */

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    /** What loads, for screen readers – "Loading runs" */
    label?: string
  }>(),
  { label: "Loading" }
)
</script>

<template>
  <div
    v-bind="$attrs"
    class="ui-sklc-loading"
    role="status"
    aria-busy="true"
    :aria-label="label"
  >
    <slot />
  </div>
</template>
