<!--
  The preview: the illustration on its own; hovering a back tab brings it to the front.
  Mirrors src/demos/tab-overload.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { TabOverload } from "../../../registry/stylebase-svelte/ui/tab-overload/index.js";
</script>

<div class="tab-overload-demo"><TabOverload /></div>

<style>:global {
.tab-overload-demo { width: 100%; }
.stage .tab-overload-demo { width: min(100%, 560px); }
.doc-card__preview .tab-overload-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .tab-overload-demo .ui-to { width: auto; height: 100%; }
}</style>
