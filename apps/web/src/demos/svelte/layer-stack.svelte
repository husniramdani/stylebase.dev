<!--
  The preview: the illustration with its five built-in entries, stepping through them on its own.
  Mirrors src/demos/layer-stack.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { LayerStack } from "../../../registry/stylebase-svelte/ui/layer-stack/index.js";
</script>

<div class="layer-stack-demo"><LayerStack /></div>

<style>:global {
.layer-stack-demo { width: 100%; }
.stage .layer-stack-demo { width: min(100%, 560px); }
.doc-card__preview .layer-stack-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .layer-stack-demo .ui-lyr { width: auto; height: 100%; }
}</style>
