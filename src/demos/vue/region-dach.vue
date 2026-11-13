<script setup lang="ts">
import { RegionDach } from "../../../registry/stylebase-vue/ui/region-dach"

// The preview: the map opens on the DACH region, with the region menu.
</script>

<template>
  <div class="region-dach-demo">
    <RegionDach />
  </div>
</template>

<style>
.region-dach-demo { width: 100%; }
.stage .region-dach-demo { width: min(100%, 560px); }
.doc-card__preview .region-dach-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .region-dach-demo .ui-rd { width: auto; height: 92%; }
.doc-card__preview .region-dach-demo .ui-rd-switch { top: 26px; }
</style>
