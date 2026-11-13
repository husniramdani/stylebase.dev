<script setup lang="ts">
/*
 * One logo of Logo Marquee: its mark and name, as a link when it has href. The mark is the svg component,
 * else the image, else – when there is no visible name next to it – a letter tile, so a logo without artwork
 * (or with an image that fails to load) never leaves an empty gap in the strip.
 */
import { computed, ref } from "vue"

import type { MarqueeLogo } from "./LogoMarquee.vue"

const props = defineProps<{
  logo: MarqueeLogo
  labels: "none" | "below" | "beside"
  /** Reachable by Tab – only the first set of a row; the copies are decoration */
  interactive: boolean
}>()

const emit = defineEmits<{
  /** A link got focus – the strip nudges it into view */
  focusLink: [event: FocusEvent]
}>()

const failed = ref(false)
const named = computed(() => props.labels !== "none")
const hasMark = computed(
  () => !!props.logo.svg || (!!props.logo.src && !failed.value)
)

/** First letter of a name as a whole grapheme, so "🦊 Fox" gives 🦊 and "Ølafur" gives Ø */
function initial(name: string) {
  const text = name.trim()
  if (!text) return "?"
  const segments =
    typeof Intl !== "undefined" && "Segmenter" in Intl
      ? new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)
      : null
  const first = segments
    ? segments[Symbol.iterator]().next().value?.segment
    : Array.from(text)[0]
  return (first ?? "?").toLocaleUpperCase()
}

const link = computed(() =>
  props.logo.href
    ? {
        href: props.logo.href,
        draggable: false,
        tabindex: props.interactive ? undefined : -1,
        onFocus: props.interactive
          ? (e: FocusEvent) => emit("focusLink", e)
          : undefined,
      }
    : {}
)
</script>

<template>
  <li
    class="ui-lmc__item"
    :style="{ '--ui-lmc-brand': logo.color, '--ui-lmc-scale': logo.scale }"
  >
    <component :is="logo.href ? 'a' : 'span'" class="ui-lmc__link" v-bind="link"
      ><span v-if="hasMark || !named" class="ui-lmc__mark" aria-hidden="true"
        ><component :is="logo.svg" v-if="logo.svg" /><img
          v-else-if="logo.src && !failed"
          :src="logo.src"
          alt=""
          :draggable="false"
          @error="failed = true"
        /><span v-else class="ui-lmc__tile">{{
          initial(logo.name)
        }}</span></span
      ><span v-if="named" class="ui-lmc__name" :title="logo.name">{{
        logo.name
      }}</span
      ><span v-else class="ui-lmc__sr">{{ logo.name }}</span></component
    >
  </li>
</template>
