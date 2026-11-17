<script setup lang="ts">
import { GhostedChat } from "../../../registry/stylebase-vue/ui/ghosted-chat"

// The preview: three unanswered messages arrive one by one and are marked read.
</script>

<template>
  <div class="ghosted-chat-demo">
    <GhostedChat />
  </div>
</template>

<style>
.ghosted-chat-demo { width: 100%; }
.stage .ghosted-chat-demo { width: min(100%, 560px); }
.doc-card__preview .ghosted-chat-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .ghosted-chat-demo .ui-gc { width: auto; height: 100%; }
</style>
