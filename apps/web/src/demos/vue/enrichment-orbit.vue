<script setup lang="ts">
import { EnrichmentOrbit } from "../../../registry/stylebase-vue/ui/enrichment-orbit"

// The preview: the tile with comets on both rings and three orbiting nodes.
</script>

<template>
  <div class="enrichment-orbit-demo">
    <EnrichmentOrbit />
  </div>
</template>

<style>
.enrichment-orbit-demo { width: 100%; }
.stage .enrichment-orbit-demo { width: min(100%, 560px); }
.doc-card__preview .enrichment-orbit-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .enrichment-orbit-demo .ui-eo { width: auto; height: 100%; }
</style>
