<script setup lang="ts">
import { ref } from "vue"

import type { ThreadAuthor } from "./CommentThread.vue"

defineProps<{ author: ThreadAuthor }>()

// A picture that fails to load falls back to the initials
const failed = ref(false)

/** Two initials from whole letters – skips emoji and stray spaces, so "🦊 Fox" gives "F" */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => Array.from(w).find((c) => /[\p{L}\p{N}]/u.test(c)))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
</script>

<template>
  <span
    v-if="author.avatar && typeof author.avatar !== 'string'"
    class="ui-ctc__avatar"
  >
    <component :is="author.avatar" />
  </span>
  <img
    v-else-if="typeof author.avatar === 'string' && !failed"
    class="ui-ctc__avatar"
    :src="author.avatar"
    alt=""
    width="20"
    height="20"
    loading="lazy"
    @error="failed = true"
  />
  <span v-else class="ui-ctc__avatar ui-ctc__avatar--initials" aria-hidden="true">{{
    initials(author.name)
  }}</span>
</template>
