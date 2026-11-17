<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue"

import {
  ShimmerText,
  Skeleton,
} from "../../../registry/stylebase-vue/ui/shimmer-loader"

// The preview: a feed card that loads for 2.5 s, shows its content for 3.2 s and loads again; Reload restarts it.

const tiles = ["#ffd6a8, #ff9f6b", "#c7d7ff, #8aa7ff", "#cdeccf, #7fcf9a"]

const loading = ref(true)
const run = ref(0)

let timer: ReturnType<typeof setTimeout> | undefined
watch(
  [loading, run],
  () => {
    clearTimeout(timer)
    timer = setTimeout(
      () => (loading.value = !loading.value),
      loading.value ? 2500 : 3200
    )
  },
  { immediate: true }
)
onBeforeUnmount(() => clearTimeout(timer))

function reload() {
  loading.value = true
  run.value++
}
</script>

<template>
  <div class="shimmer-loader-demo">
    <div class="shd-top">
      <ShimmerText class="shd-label">Generating summary…</ShimmerText>
      <button type="button" class="shd-btn" @click="reload">Reload</button>
    </div>
    <div class="shd-card" :aria-busy="loading">
      <template v-if="loading">
        <div class="shd-row">
          <Skeleton circle :width="36" />
          <div class="shd-meta">
            <Skeleton :width="96" :height="10" :radius="5" />
            <Skeleton :width="64" :height="8" :radius="4" />
          </div>
        </div>
        <div class="shd-lines">
          <Skeleton :height="10" :radius="5" />
          <Skeleton width="72%" :height="10" :radius="5" />
        </div>
        <div class="shd-tiles">
          <Skeleton v-for="t in tiles" :key="t" :height="56" :radius="10" />
        </div>
      </template>
      <div v-else class="shd-loaded">
        <div class="shd-row">
          <span class="shd-avatar">MC</span>
          <div class="shd-meta">
            <span class="shd-name">Maya Chen</span>
            <span class="shd-sub">Product design · 2h</span>
          </div>
        </div>
        <p class="shd-text">
          New onboarding flow is live – activation is up 18% in the first week.
        </p>
        <div class="shd-tiles">
          <span
            v-for="t in tiles"
            :key="t"
            class="shd-tile"
            :style="{ background: `linear-gradient(135deg, ${t})` }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.shimmer-loader-demo { -webkit-font-smoothing: antialiased; color: #171717; justify-items: center; gap: 14px; width: min(100%, 320px); font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.shd-top { justify-content: space-between; align-items: center; gap: 12px; width: 100%; padding: 0 2px; display: flex; }
.shd-label { font-size: 14px; font-weight: 500; line-height: 20px; }
.shd-btn { color: #171717; height: 30px; font: inherit; cursor: pointer; background: #fff; border: 0; border-radius: 9px; flex: none; margin: 0; padding: 0 12px; font-size: 12.5px; font-weight: 500; transition: background-color 0.15s; box-shadow: 0 0 0 1px #e5e5e5; }
.shd-btn:hover { background: #f7f7f7; }
.shd-btn:focus-visible { outline-offset: 2px; outline: 2px solid #2f6bff; }
.shd-card { background: #fff; border: 1px solid #e5e5e5; border-radius: 16px; gap: 14px; width: 100%; padding: 16px; display: grid; box-shadow: 0 1px 2px #0000000f; }
.shd-loaded { gap: 14px; animation: 0.4s cubic-bezier(0.22, 1, 0.36, 1) both shd-in; display: grid; }
@keyframes shd-in { 0% { opacity: 0; } }
.shd-row { align-items: center; gap: 10px; height: 36px; display: flex; }
.shd-meta { gap: 6px; display: grid; }
.shd-avatar { color: #fff; background: linear-gradient(135deg, #a5b4fc, #6366f1); border-radius: 50%; place-items: center; width: 36px; height: 36px; font-size: 12px; font-weight: 600; display: grid; }
.shd-name { font-size: 13px; font-weight: 600; line-height: 14px; }
.shd-sub { color: #8f8f8f; font-size: 11.5px; line-height: 12px; }
.shd-lines { gap: 10px; padding: 4px 0; display: grid; }
.shd-text { color: #404040; text-wrap: pretty; margin: 0; font-size: 13px; line-height: 18px; }
.shd-tiles { grid-template-columns: repeat(3, 1fr); gap: 8px; display: grid; }
.shd-tile { border-radius: 10px; height: 56px; }
:where(.dark, [data-theme="dark"]) .shimmer-loader-demo { color: #ededed; }
:where(.dark, [data-theme="dark"]) .shd-card { background: #232326; border-color: #ffffff14; }
:where(.dark, [data-theme="dark"]) .shd-text { color: #c4c4c4; }
:where(.dark, [data-theme="dark"]) .shd-btn { color: #ededed; background: #2c2c30; box-shadow: 0 0 0 1px #ffffff1a; }
:where(.dark, [data-theme="dark"]) .shd-btn:hover { background: #343439; }
:where(.dark, [data-theme="dark"]) .shd-tile { opacity: 0.85; }
@media (prefers-reduced-motion: reduce) { .shd-loaded { animation: none; } }
.doc-card__preview .shimmer-loader-demo { zoom: 0.72; }
</style>
