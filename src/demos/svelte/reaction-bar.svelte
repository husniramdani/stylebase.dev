<!--
  The preview: a Reaction Bar with likes, comments and reposts already counted.
  Mirrors src/demos/reaction-bar.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { ReactionBar as Clean } from "../../../registry/stylebase-svelte/ui/reaction-bar/index.js";

  const reactions = {
    like: { count: 128 },
    comment: { count: 24 },
    repost: { count: 9 },
  };
</script>

<div class="reaction-demo">
  <Clean {reactions} />
</div>

<style>:global {
.reaction-demo { grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .reaction-demo { position: absolute; inset: 0; }
.stage .reaction-demo .ui-rbc { zoom: 1.3; }
.doc-card__preview .reaction-demo .ui-rbc { zoom: 1.15; }
}</style>
