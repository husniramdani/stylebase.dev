<script setup lang="ts">
import { ModelWheel } from "../../../registry/stylebase-vue/ui/model-wheel"

// The preview: the wheel with its built-in models, turning on its own.
</script>

<template>
  <div class="model-wheel-demo">
    <ModelWheel />
  </div>
</template>

<style>
.model-wheel-demo { width: min(100%, 360px); }
.doc-card__preview .model-wheel-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .model-wheel-demo .ui-mw { zoom: 0.8; }
</style>
