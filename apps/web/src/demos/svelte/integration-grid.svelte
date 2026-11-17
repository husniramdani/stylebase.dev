<!--
  The preview: the illustration with its built-in logos and product mark.
  Mirrors src/demos/integration-grid.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { IntegrationGrid } from "../../../registry/stylebase-svelte/ui/integration-grid/index.js";
</script>

<div class="integration-grid-demo"><IntegrationGrid /></div>

<style>:global {
.integration-grid-demo { width: 100%; }
.stage .integration-grid-demo { width: min(100%, 760px); }
.doc-card__preview .integration-grid-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .integration-grid-demo .ui-ig { width: 100%; }
}</style>
