<!--
  The preview: the tile with comets on both rings and three orbiting nodes.
  Mirrors src/demos/enrichment-orbit.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { EnrichmentOrbit } from "../../../registry/stylebase-svelte/ui/enrichment-orbit/index.js";
</script>

<div class="enrichment-orbit-demo"><EnrichmentOrbit /></div>

<style>:global {
.enrichment-orbit-demo { width: 100%; }
.stage .enrichment-orbit-demo { width: min(100%, 560px); }
.doc-card__preview .enrichment-orbit-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .enrichment-orbit-demo .ui-eo { width: auto; height: 100%; }
}</style>
