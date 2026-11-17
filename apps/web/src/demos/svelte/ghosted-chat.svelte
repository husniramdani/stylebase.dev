<!--
  The preview: three unanswered messages arrive one by one and are marked read.
  Mirrors src/demos/ghosted-chat.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { GhostedChat } from "../../../registry/stylebase-svelte/ui/ghosted-chat/index.js";
</script>

<div class="ghosted-chat-demo"><GhostedChat /></div>

<style>:global {
.ghosted-chat-demo { width: 100%; }
.stage .ghosted-chat-demo { width: min(100%, 560px); }
.doc-card__preview .ghosted-chat-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .ghosted-chat-demo .ui-gc { width: auto; height: 100%; }
}</style>
