<!--
  The preview: the blue cloud on its sky, filling the stage.
  Mirrors src/demos/frost-cloud.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { FrostCloud } from "../../../registry/stylebase-svelte/ui/frost-cloud/index.js";
</script>

<div class="frost-cloud-demo"><FrostCloud /></div>

<style>:global {
.frost-cloud-demo { width: min(100%, 360px); display: grid; }
.stage .frost-cloud-demo, .doc-card__preview .frost-cloud-demo { width: auto; position: absolute; inset: 0px; overflow: hidden; }
.stage .frost-cloud-demo > *, .doc-card__preview .frost-cloud-demo > * { aspect-ratio: auto; height: 100%; }
.stage .frost-cloud-demo svg { max-width: min(380px, 78%); }
.doc-card__preview .frost-cloud-demo svg { width: 175px; max-width: 175px; }
}</style>
