<!--
  The preview: tonight's sync, with two alternatives to pick from instead.
  Mirrors src/demos/smart-recommendation.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import {
    SmartRecommendation,
    type Recommendation,
  } from "../../../registry/stylebase-svelte/ui/smart-recommendation/index.js";

  const options: Recommendation[] = [
    { id: "incremental", label: "Incremental sync", reason: incremental, signal: 3 },
    { id: "full", label: "Full refresh", reason: full, signal: 1 },
    { id: "skip", label: "Skip tonight", reason: skip, signal: 0 },
  ];
</script>

<!-- One line each: the reason keeps line breaks (white-space: pre-line) -->
{#snippet incremental()}Only 4% of rows changed since yesterday – switching to <strong>Incremental sync</strong> saves about 40 minutes.{/snippet}
{#snippet full()}A <strong>Full refresh</strong> rebuilds every table. Safest after schema changes, but takes about 50 minutes.{/snippet}
{#snippet skip()}<strong>Skip tonight</strong> keeps yesterday's data. Fine if nobody needs fresh numbers tomorrow morning.{/snippet}

<div class="recommendation-demo">
  <SmartRecommendation {options} />
</div>

<style>:global {
.recommendation-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .recommendation-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .recommendation-demo .ui-src { zoom: 0.7; width: 440px; max-width: none; }
}</style>
