<!--
  The preview: the illustration on its own; the logos bounce out when it comes into view.
  Mirrors src/demos/logo-cluster.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { LogoCluster } from "../../../registry/stylebase-svelte/ui/logo-cluster/index.js";
</script>

<div class="logo-cluster-demo"><LogoCluster /></div>

<style>:global {
.logo-cluster-demo { place-items: center; width: min(100%, 380px); display: grid; }
.doc-card__preview .logo-cluster-demo { width: auto; position: absolute; inset: 0px; }
.doc-card__preview .logo-cluster-demo .ui-lc { width: auto; height: 92%; }
}</style>
