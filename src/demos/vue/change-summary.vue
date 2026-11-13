<script setup lang="ts">
import { ChangeSummary } from "../../../registry/stylebase-vue/ui/change-summary"
</script>

<template>
  <div class="change-demo">
    <ChangeSummary
      period="This week"
      :changes="[
        { label: 'Active users', change: 'Up 6.1% to 18.2K', tone: 'good' },
        {
          label: 'Activation',
          change: 'Climbed to 41%, up 3 pts',
          tone: 'good',
        },
        {
          label: 'Churn',
          change: 'Down to 2.1% from 2.6%',
          tone: 'good',
          direction: 'down',
        },
        {
          label: 'Support tickets',
          change: 'Up 14% to 312',
          tone: 'bad',
          direction: 'up',
        },
      ]"
    />
  </div>
</template>

<style>
.change-demo { grid-template-columns: minmax(0px, 480px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .change-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .change-demo .ui-cs { zoom: 0.6; width: 480px; max-width: none; }
.doc-card__preview .change-demo .ui-csc { zoom: 0.62; width: 480px; max-width: none; }
</style>
