<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"

import { ThinkingLoader } from "../../../registry/stylebase-vue/ui/thinking-loader"

// The preview: a question in a chat and the loader under it. It walks through five phases,
// settles on "Thought for 10s", then starts over.

const phases = [
  "Thinking",
  "Searching the web",
  "Reading 12 sources",
  "Comparing pricing",
  "Writing response",
]
const interval = 2000
// Done one interval after the last phase, then a short pause before the next run
const doneAt = phases.length * interval
const restartAt = doneAt + 2600

const run = ref(0)
const done = ref(false)
let finish: number | undefined
let end: number | undefined

// Each run is a fresh loader (keyed by run): done after doneAt, the next run at restartAt
function start() {
  done.value = false
  finish = window.setTimeout(() => (done.value = true), doneAt)
  end = window.setTimeout(() => {
    run.value++
    start()
  }, restartAt)
}
start()
onBeforeUnmount(() => {
  window.clearTimeout(finish)
  window.clearTimeout(end)
})
</script>

<template>
  <div class="tl-demo tl-demo--clean">
    <div class="tl-demo__chat">
      <p class="tl-demo__you">
        Which CRM fits a 10-person sales team best?
      </p>
      <ThinkingLoader
        :key="run"
        :phases="phases"
        :interval="interval"
        :done="done"
      />
    </div>
  </div>
</template>

<style>
.tl-demo { grid-template-columns: minmax(0px, 420px); place-content: center; width: 100%; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.tl-demo__chat { justify-items: start; gap: 18px; min-width: 0px; display: grid; }
.tl-demo__you { color: rgb(23, 23, 23); background: rgb(240, 240, 240); border-radius: 18px 18px 6px; justify-self: end; max-width: 88%; margin: 0px; padding: 10px 14px; font-size: 14px; line-height: 1.45; }
:where(.dark, [data-theme="dark"]) .tl-demo__you { color: rgb(237, 237, 237); background: rgb(38, 38, 40); }
.doc-card__preview .tl-demo { grid-template-columns: auto; place-content: center; padding-top: 20px; position: absolute; inset: 0px; }
.doc-card__preview .tl-demo__you { display: none; }
.doc-card__preview .tl-demo__chat { zoom: 1.25; justify-items: center; }
.stage:has(.tl-demo) { height: 420px; }
@media (width <= 760px) {
  .stage:has(.tl-demo) { height: 380px; padding-left: 16px; padding-right: 16px; }
}
.tl-demo--clean .tl-demo__you { color: rgba(0, 0, 0, 0.88); background: rgba(0, 0, 0, 0.04); border-radius: 10px 10px 4px; padding: 8px 12px; font-size: 13px; line-height: 20px; }
:where(.dark, [data-theme="dark"]) .tl-demo--clean .tl-demo__you { color: rgba(255, 255, 255, 0.9); background: rgba(255, 255, 255, 0.08); }
</style>
