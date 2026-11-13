<script setup lang="ts">
import {
  SmartRecommendation,
  type Recommendation,
} from "../../../registry/stylebase-vue/ui/smart-recommendation"

// The preview: tonight's sync, with two alternatives to pick from instead.

const options: Recommendation[] = [
  { id: "incremental", label: "Incremental sync", signal: 3 },
  { id: "full", label: "Full refresh", signal: 1 },
  { id: "skip", label: "Skip tonight", signal: 0 },
]
</script>

<template>
  <div class="recommendation-demo">
    <SmartRecommendation :options="options">
      <template #reason="{ option }">
        <template v-if="option.id === 'incremental'">Only 4% of rows changed since yesterday – switching to <strong>Incremental sync</strong> saves about 40 minutes.</template>
        <template v-else-if="option.id === 'full'">A <strong>Full refresh</strong> rebuilds every table. Safest after schema changes, but takes about 50 minutes.</template>
        <template v-else><strong>Skip tonight</strong> keeps yesterday's data. Fine if nobody needs fresh numbers tomorrow morning.</template>
      </template>
    </SmartRecommendation>
  </div>
</template>

<style>
.recommendation-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .recommendation-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .recommendation-demo .ui-src { zoom: 0.7; width: 440px; max-width: none; }
</style>
