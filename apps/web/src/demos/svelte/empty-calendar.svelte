<!--
  The preview: the stacked calendar cards with their default label.
  Mirrors src/demos/empty-calendar.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { EmptyCalendar } from "../../../registry/stylebase-svelte/ui/empty-calendar/index.js";
</script>

<div class="empty-calendar-demo"><EmptyCalendar /></div>

<style>:global {
.empty-calendar-demo { width: 100%; }
.stage .empty-calendar-demo { width: min(100%, 560px); }
.doc-card__preview .empty-calendar-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .empty-calendar-demo .ui-ec { width: auto; height: 100%; }
}</style>
