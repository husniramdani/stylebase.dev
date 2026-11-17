<!--
  Text that changes without a jump: the old one fades out underneath while the new one fades in.
  Used inside Message Actions and MessageText. When `id` changes, a copy of the old content (taken before the DOM
  updates) stays on screen for 300ms while the new content fades in on top.
-->
<script lang="ts">
  import { untrack, type Snippet } from "svelte";

  let { id, children, class: className }: { id: string; children: Snippet; class?: string } = $props();

  let root: HTMLSpanElement | null = $state(null);
  let shownId = untrack(() => id);
  let out = $state<{ id: string; nodes: Node[] } | null>(null);

  // Runs before the DOM updates, so the item on screen still shows the old content
  $effect.pre(() => {
    const next = id;
    if (next === shownId) return;
    const item = untrack(() => root)?.lastElementChild;
    const nodes = item ? [...item.childNodes].filter((n) => n.nodeType !== 8).map((n) => n.cloneNode(true)) : [];
    out = { id: shownId, nodes };
    shownId = next;
  });
  $effect(() => {
    if (!out) return;
    const timer = window.setTimeout(() => (out = null), 300);
    return () => window.clearTimeout(timer);
  });
</script>

<span bind:this={root} class={["ui-mac__swap", className]}
  >{#if out}{#key out}<span
        class="ui-mac__swap-item"
        data-out=""
        aria-hidden="true"
        {@attach (el) => untrack(() => out && el.append(...out.nodes))}
      ></span>{/key}{/if}{#key id}<span class="ui-mac__swap-item">{@render children()}</span>{/key}</span
>
