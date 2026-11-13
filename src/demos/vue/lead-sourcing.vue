<script setup lang="ts">
import { LeadSourcing } from "../../../registry/stylebase-vue/ui/lead-sourcing"

// The preview: the illustration on its own, with the shine running along the line.
</script>

<template>
  <div class="lead-sourcing-demo">
    <LeadSourcing />
  </div>
</template>

<style>
.lead-sourcing-demo { width: 100%; }
.stage .lead-sourcing-demo { width: min(100%, 560px); }
.doc-card__preview .lead-sourcing-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .lead-sourcing-demo .ui-ls { width: auto; height: 100%; }
</style>
