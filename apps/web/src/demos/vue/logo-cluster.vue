<script setup lang="ts">
import { LogoCluster } from "../../../registry/stylebase-vue/ui/logo-cluster"

// The preview: the illustration on its own; the logos bounce out when it comes into view.
</script>

<template>
  <div class="logo-cluster-demo">
    <LogoCluster />
  </div>
</template>

<style>
.logo-cluster-demo { place-items: center; width: min(100%, 380px); display: grid; }
.doc-card__preview .logo-cluster-demo { width: auto; position: absolute; inset: 0px; }
.doc-card__preview .logo-cluster-demo .ui-lc { width: auto; height: 92%; }
</style>
