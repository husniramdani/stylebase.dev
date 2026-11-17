<!--
  Keyboard key for tip descriptions, e.g. <Kbd>⌘K</Kbd>. Its styles come with the Tips Panel.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type KbdProps = { children?: Snippet };
</script>

<script lang="ts">
  let { children }: KbdProps = $props();
</script>

<kbd class="ui-tpc__kbd">{@render children?.()}</kbd>
