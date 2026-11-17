<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"

import { DecisionInbox } from "../../../registry/stylebase-vue/ui/decision-inbox"

const decisions = [
  {
    id: "rollout",
    title: "Roll out the new onboarding to everyone?",
    detail: "Test won with +8% activation · 2 weeks of data",
    primary: "Roll out",
    secondary: "Keep testing",
  },
  {
    id: "renewal",
    title: "Renew Figma for the design team?",
    detail: "12 seats · $1,800 per year · renews in 5 days",
    primary: "Renew",
    secondary: "Change seats",
  },
]

// Once every decision is answered, the inbox starts over after a pause
const key = ref(0)
const remaining = ref(decisions.length)
const timers = new Set<number>()
onBeforeUnmount(() => timers.forEach((t) => window.clearTimeout(t)))

function onDecide() {
  if (remaining.value > 1) {
    remaining.value--
    return
  }
  const timer = window.setTimeout(() => {
    timers.delete(timer)
    remaining.value = decisions.length
    key.value++
  }, 3200)
  timers.add(timer)
}
</script>

<template>
  <div class="decision-demo">
    <DecisionInbox :key="key" :decisions="decisions" @decide="onDecide" />
  </div>
</template>

<style>
.decision-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .decision-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .decision-demo .ui-di { zoom: 0.56; width: 440px; max-width: none; }
.doc-card__preview .decision-demo .ui-dic { zoom: 0.6; width: 440px; max-width: none; }
</style>
