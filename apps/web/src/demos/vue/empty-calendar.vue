<script setup lang="ts">
import { EmptyCalendar } from "../../../registry/stylebase-vue/ui/empty-calendar"

// The preview: the stacked calendar cards with their default label.
</script>

<template>
  <div class="empty-calendar-demo">
    <EmptyCalendar />
  </div>
</template>

<style>
.empty-calendar-demo { width: 100%; }
.stage .empty-calendar-demo { width: min(100%, 560px); }
.doc-card__preview .empty-calendar-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .empty-calendar-demo .ui-ec { width: auto; height: 100%; }
</style>
