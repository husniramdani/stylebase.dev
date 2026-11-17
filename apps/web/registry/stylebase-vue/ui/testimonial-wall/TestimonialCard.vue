<script setup lang="ts">
/*
 * One quote of Testimonial Wall: stars, the quote and who said it, with a photo or initials.
 */
import { computed, ref } from "vue"

import type { Testimonial } from "./TestimonialWall.vue"

const props = defineProps<{
  t: Testimonial
  /** In the real set: reachable by Tab; the copies are decoration */
  interactive: boolean
}>()

const emit = defineEmits<{
  /** The card got focus – its column nudges it into view */
  focusCard: [event: FocusEvent]
}>()

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

/** First character of a word as a whole grapheme, so an emoji like 👩🏽‍💻 or an accent never splits */
const firstChar = (word: string) =>
  (typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter().segment(word)[Symbol.iterator]().next().value
        ?.segment
    : Array.from(word)[0]) ?? ""

/** Suffixes that are not a family name – "Christopher Montgomery III" reads "CM", not "CI" */
const SUFFIX = /^(jr|sr|i{1,3}|iv|v|vi|phd|md|esq)\.?,?$/i

/** First and last word, so "María José de la Cruz y Fernández" reads "MF" */
const initials = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean)
  // Words that start with a letter win, so "🦊 Fox" reads "F"
  const named = words.filter((w) => /^\p{L}/u.test(w))
  const list = named.length ? named : words
  const core =
    list.length > 1 ? list.filter((w, i) => i === 0 || !SUFFIX.test(w)) : list
  const picked = core.length > 1 ? [core[0], core[core.length - 1]] : core
  return picked.map((p) => firstChar(p).toUpperCase()).join("") || "?"
}

/** Shows the full text as a tooltip, but only when it is cut off */
const showFull = (e: PointerEvent) => {
  const el = e.currentTarget as HTMLElement
  const cut =
    el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
  el.title = cut ? (el.textContent ?? "") : ""
}

// The dot stays with the role, so a wrap starts cleanly with the company
const meta = computed(() =>
  [props.t.role?.trim(), props.t.company?.trim()]
    .filter(Boolean)
    .join("\u00a0· ")
)
const stars = computed(() =>
  props.t.rating ? clamp(Math.round(props.t.rating), 1, 5) : 0
)

/** The photo URL that failed to load – then the initials show instead */
const broken = ref<string | null>(null)

function onFocus(e: FocusEvent) {
  if (props.interactive) emit("focusCard", e)
}
</script>

<template>
  <li class="ui-twc__item">
    <figure
      class="ui-twc__card"
      :tabindex="interactive ? 0 : undefined"
      @focusin="onFocus"
    >
      <div
        v-if="stars && Number.isFinite(stars)"
        class="ui-twc__stars"
        role="img"
        :aria-label="`Rated ${stars} out of 5`"
      >
        <svg
          v-for="n in 5"
          :key="n"
          viewBox="0 0 16 16"
          aria-hidden="true"
          :data-on="n - 1 < stars || undefined"
        >
          <path
            d="M8 1.6l1.9 3.95 4.35.6-3.17 3.03.78 4.32L8 11.43 4.14 13.5l.78-4.32L1.75 6.15l4.35-.6L8 1.6z"
          />
        </svg>
      </div>
      <blockquote v-if="t.quote.trim()" class="ui-twc__quote">
        <p dir="auto" @pointerenter="showFull">{{ t.quote.trim() }}</p>
      </blockquote>
      <figcaption class="ui-twc__who">
        <!-- Photo, or the initials when there is none or it fails to load -->
        <img
          v-if="t.avatar && broken !== t.avatar"
          class="ui-twc__avatar"
          :src="t.avatar"
          alt=""
          width="32"
          height="32"
          loading="lazy"
          decoding="async"
          :draggable="false"
          @error="broken = t.avatar ?? null"
        />
        <span
          v-else
          class="ui-twc__avatar ui-twc__avatar--initials"
          aria-hidden="true"
          >{{ initials(t.name) }}</span
        >
        <span class="ui-twc__id">
          <span class="ui-twc__name">
            <span
              class="ui-twc__name-text"
              dir="auto"
              @pointerenter="showFull"
              >{{ t.name.trim() }}</span
            >
            <svg
              v-if="t.verified"
              class="ui-twc__verified"
              viewBox="0 0 16 16"
              role="img"
              aria-label="Verified customer"
            >
              <circle cx="8" cy="8" r="7" />
              <path
                d="M5.2 8.1l1.9 1.9 3.7-3.8"
                fill="none"
                stroke="var(--ui-twc-card)"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span
            v-if="meta"
            class="ui-twc__meta"
            dir="auto"
            @pointerenter="showFull"
            >{{ meta }}</span
          >
        </span>
      </figcaption>
    </figure>
  </li>
</template>
