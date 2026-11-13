<script setup lang="ts">
import { ReactionBar } from "../../../registry/stylebase-vue/ui/reaction-bar"

const reactions = {
  like: { count: 128 },
  comment: { count: 24 },
  repost: { count: 9 },
}
</script>

<template>
  <div class="reaction-demo">
    <ReactionBar :reactions="reactions" />
  </div>
</template>

<style>
.reaction-demo { grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .reaction-demo { position: absolute; inset: 0; }
.stage .reaction-demo .ui-rbc { zoom: 1.3; }
.doc-card__preview .reaction-demo .ui-rbc { zoom: 1.15; }
</style>
