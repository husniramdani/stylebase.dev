<!--
  The preview: the map opens on the DACH region, with the region menu.
  Mirrors src/demos/region-dach.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { RegionDach } from "../../../registry/stylebase-svelte/ui/region-dach/index.js";
</script>

<div class="region-dach-demo"><RegionDach /></div>

<style>:global {
.region-dach-demo { width: 100%; }
.stage .region-dach-demo { width: min(100%, 560px); }
.doc-card__preview .region-dach-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .region-dach-demo .ui-rd { width: auto; height: 92%; }
.doc-card__preview .region-dach-demo .ui-rd-switch { top: 26px; }
}</style>
