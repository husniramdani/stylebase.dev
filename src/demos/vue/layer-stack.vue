<script setup lang="ts">
import { LayerStack } from "../../../registry/stylebase-vue/ui/layer-stack"

// The preview: the illustration with its five built-in entries, stepping through them on its own.
</script>

<template>
  <div class="layer-stack-demo">
    <LayerStack />
  </div>
</template>

<style>
.layer-stack-demo { width: 100%; }
.stage .layer-stack-demo { width: min(100%, 560px); }
.doc-card__preview .layer-stack-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .layer-stack-demo .ui-lyr { width: auto; height: 100%; }
</style>
