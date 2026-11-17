<script setup lang="ts">
import { IntegrationGrid } from "../../../registry/stylebase-vue/ui/integration-grid"

// The preview: the illustration with its built-in logos and product mark.
</script>

<template>
  <div class="integration-grid-demo">
    <IntegrationGrid />
  </div>
</template>

<style>
.integration-grid-demo { width: 100%; }
.stage .integration-grid-demo { width: min(100%, 760px); }
.doc-card__preview .integration-grid-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .integration-grid-demo .ui-ig { width: 100%; }
</style>
