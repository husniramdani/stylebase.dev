<!--
  The preview: the wheel with its built-in models, turning on its own.
  Mirrors src/demos/model-wheel.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { ModelWheel } from "../../../registry/stylebase-svelte/ui/model-wheel/index.js";
</script>

<div class="model-wheel-demo"><ModelWheel /></div>

<style>:global {
.model-wheel-demo { width: min(100%, 360px); }
.doc-card__preview .model-wheel-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .model-wheel-demo .ui-mw { zoom: 0.8; }
}</style>
