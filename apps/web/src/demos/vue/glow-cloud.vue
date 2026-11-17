<script setup lang="ts">
import { GlowCloud } from "../../../registry/stylebase-vue/ui/glow-cloud"

// The preview: the red-orange cloud on its sky, filling the stage.
</script>

<template>
  <div class="glow-cloud-demo">
    <GlowCloud />
  </div>
</template>

<style>
.glow-cloud-demo { width: min(100%, 360px); display: grid; }
.stage .glow-cloud-demo, .doc-card__preview .glow-cloud-demo { width: auto; position: absolute; inset: 0px; overflow: hidden; }
.stage .glow-cloud-demo > *, .doc-card__preview .glow-cloud-demo > * { aspect-ratio: auto; height: 100%; }
.stage .glow-cloud-demo svg { max-width: min(380px, 78%); }
.doc-card__preview .glow-cloud-demo svg { width: 175px; max-width: 175px; }
</style>
