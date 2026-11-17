<script setup lang="ts">
/** A 16px glyph: thin round lines, or solid when `solid` is set */
defineProps<{ d: string; solid?: boolean }>()
</script>

<template>
  <svg viewBox="0 0 16 16" class="ui-mac__glyph" :data-solid="solid || undefined" aria-hidden="true">
    <path :d="d" />
  </svg>
</template>
