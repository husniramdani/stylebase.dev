<!--
  The preview: the folder on its own; hovering it fans the documents out.
  Mirrors src/demos/side-folder.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { SideFolder } from "../../../registry/stylebase-svelte/ui/side-folder/index.js";
</script>

<div class="side-folder-demo"><SideFolder /></div>

<style>:global {
.side-folder-demo { width: 100%; }
.stage .side-folder-demo { width: min(100%, 560px); }
.doc-card__preview .side-folder-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .side-folder-demo .ui-sf { width: auto; height: 100%; }
}</style>
