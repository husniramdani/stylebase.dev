<!--
  AvatarGroup – avatars that overlap, each cut out of the one before by a ring in the background color, ending in +N.
  Each Avatar inside tells the group about itself, so the group knows how many there are and which show. They count in
  the order they were created: an Avatar added in front of the others later counts as the last one.
  Its styles are in avatar.svelte, which this file imports.
-->
<script lang="ts" module>
  import { setContext } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import { GROUP, SIZES, type AvatarSize, type GroupContext, type GroupItem } from "./avatar.svelte";

  export type AvatarGroupProps = HTMLAttributes<HTMLDivElement> & {
    /** How many avatars show before the rest becomes +N */
    max?: number;
    /** The size of every avatar in the group and of the +N */
    size?: AvatarSize;
    /** How many there are in all, when you pass only the first few – +N counts from it */
    total?: number;
    /** The underlying <div> */
    ref?: HTMLDivElement | null;
  };
</script>

<script lang="ts">
  let {
    max = 4,
    size = 32,
    total,
    class: className,
    children,
    ref = $bindable(null),
    ...rest
  }: AvatarGroupProps = $props();

  // The avatars inside, in the order they were created – only Avatars count, not other elements
  let items = $state.raw<GroupItem[]>([]);

  const scale = $derived((SIZES.includes(size) ? size : 32) as AvatarSize);
  const limit = $derived(Math.max(1, Math.floor(Number.isFinite(max) ? max : 4)));
  const all = $derived(Math.max(items.length, Math.floor(Number.isFinite(total) ? (total as number) : 0)));
  const shown = $derived(items.slice(0, limit));
  const more = $derived(all - shown.length);
  // The +N takes the last avatar's shape – one it can draw, as the avatar itself does
  const last = $derived.by(() => {
    const item = shown[shown.length - 1];
    return item?.shape === "circle" || item?.shape === "square" ? item.shape : item?.kind === "agent" ? "square" : "circle";
  });

  setContext<GroupContext>(GROUP, {
    get size() {
      return scale;
    },
    add(item) {
      items = [...items, item];
      return () => (items = items.filter((other) => other !== item));
    },
    shows: (item) => shown.includes(item),
  });
</script>

<div bind:this={ref} role="group" class={["ui-avtc__group", className]} data-size={scale} {...rest}>
  {@render children?.()}
  {#if more > 0}
    <span
      class="ui-avtc__more"
      data-shape={last}
      role="img"
      aria-label={`${new Intl.NumberFormat().format(more)} more`}
    >
      {more > 99 ? "99+" : `+${more}`}
    </span>
  {/if}
</div>
