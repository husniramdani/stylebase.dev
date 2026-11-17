<script setup lang="ts">
import { computed, ref } from "vue"

import { Checkbox } from "../../../registry/stylebase-vue/ui/checkbox"

// The preview: an email settings form with a Select all over three topics, a card row and a terms box
// that shows its error until it is checked.

const topics = [
  {
    key: "mentions",
    label: "Mentions",
    description: "Someone mentions you in a chat or a file",
  },
  {
    key: "approvals",
    label: "Approvals",
    description: "An agent waits for your OK before it acts",
  },
  { key: "weekly", label: "Weekly summary", description: undefined },
]

const picked = ref<Record<string, boolean>>({ mentions: true })
const agreed = ref(false)
const count = computed(() => topics.filter((t) => picked.value[t.key]).length)
const all = computed(() => count.value === topics.length)

function toggleAll() {
  const next = !all.value
  picked.value = Object.fromEntries(topics.map((t) => [t.key, next]))
}
function pick(key: string, on: boolean) {
  picked.value = { ...picked.value, [key]: on }
}
</script>

<template>
  <div class="chk-demo">
    <form class="chk-democ" @submit.prevent>
      <fieldset class="chk-democ__group">
        <legend>Email me about</legend>
        <Checkbox
          label="Everything"
          :model-value="all"
          :indeterminate="count > 0 && !all"
          @update:model-value="toggleAll"
        />
        <div class="chk-democ__children">
          <Checkbox
            v-for="t in topics"
            :key="t.key"
            :label="t.label"
            :description="t.description"
            :model-value="!!picked[t.key]"
            @update:model-value="(on) => pick(t.key, on)"
          />
        </div>
      </fieldset>
      <Checkbox
        variant="card"
        label="Keep a copy of every run"
        description="Inputs and outputs stay for 30 days, so you can replay a run."
        checked
      />
      <Checkbox
        v-model="agreed"
        label="I agree to the terms of service"
        :error="agreed ? undefined : 'Agree to the terms to continue.'"
      />
    </form>
  </div>
</template>

<style>
.chk-demo { display: grid; grid-template-columns: minmax(0, 360px); place-content: center; width: 100%; }
.chk-democ {
  box-sizing: border-box; display: grid; gap: 18px; min-width: 0; margin: 0; padding: 20px; border-radius: 10px; background: rgb(255, 255, 255);
  font-family: Inter, InterVariable, ui-sans-serif, system-ui, sans-serif;
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
.chk-democ__group { display: grid; gap: 10px; min-width: 0; margin: 0; padding: 0; border: 0; }
.chk-democ__group legend { margin-bottom: 10px; padding: 0; color: rgba(0, 0, 0, 0.88); font-size: 13px; font-weight: 500; }
.chk-democ__children { display: grid; gap: 10px; padding-left: 26px; }
:where(.dark, [data-theme="dark"]) .chk-democ {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .chk-democ__group legend { color: rgba(255, 255, 255, 0.92); }
.stage:has(.chk-demo) { height: 560px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.chk-demo) { height: auto; min-height: 560px; padding: 120px 12px 24px; }
  .chk-democ { padding: 16px; }
}
.doc-card__preview .chk-demo { zoom: 0.55; grid-template-columns: 360px; }
</style>
