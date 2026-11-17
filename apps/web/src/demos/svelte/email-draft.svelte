<!--
  The preview: the component with its built-in renewal email.
  Mirrors src/demos/email-draft.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { EmailDraft } from "../../../registry/stylebase-svelte/ui/email-draft/index.js";
</script>

<div class="email-draft-demo"><EmailDraft /></div>

<style>:global {
.email-draft-demo { grid-template-columns: minmax(0px, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .email-draft-demo { position: absolute; inset: 0px; }
.doc-card__preview .email-draft-demo .ui-edc { zoom: 0.54; }
@media (width >= 700px) { .stage .email-draft-demo .ui-edc { zoom: 1.0834; } }
/* The edit field grows with its text, so the stage grows with the card (phones already do) */
@media (width > 640px) { .stage:has(.email-draft-demo) { height: auto; min-height: 520px; } }
}</style>
