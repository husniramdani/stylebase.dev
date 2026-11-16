<!--
  Dialog – a self-contained Svelte 5 component, clean style.
  A modal window on a dimmed backdrop: a title and a quiet line, any content, a footer for the actions and a close ×.
  UI SDK's dialog runs it: it opens in the top layer, the page behind it is inert and the focus stays inside.
  Escape and a press on the backdrop close it, the focus goes to the first control (or one you pick) and back to
  what opened it, and the page under it stops scrolling. Long content scrolls inside
  while the title and the actions stay put. On phones it becomes a sheet from the bottom.
  AlertDialog, in alert-dialog.svelte, asks to confirm one thing: no backdrop close, the focus on the safe action, a
  red confirm button for things that can't be undone. Both build on dialog-layer.svelte, which holds the styles.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { SharedProps, TriggerProps } from "./dialog-layer.svelte";

  export type DialogProps = SharedProps & {
    /** The content – it scrolls when it is taller than the window */
    children?: Snippet;
    /** The actions, aligned to the end – they stay in view while the content scrolls */
    footer?: Snippet;
    /** A press on the backdrop closes it */
    closeOnBackdrop?: boolean;
    /** Shows the close × in the corner */
    closeButton?: boolean;
    /** The ×'s accessible name and tooltip */
    closeLabel?: string;
  };
</script>

<script lang="ts">
  import { Dialog, DialogClose, DialogTrigger } from "@ui-sdk/svelte/dialog";
  import { untrack } from "svelte";

  import Layer from "./dialog-layer.svelte";

  let {
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    trigger,
    title,
    description,
    size = "md",
    width,
    initialFocus,
    contained,
    children,
    footer,
    closeOnBackdrop = true,
    closeButton = true,
    closeLabel = "Close",
    ...rest
  }: DialogProps = $props();

  // Controlled when open is passed, its own state otherwise
  let own = $state(untrack(() => defaultOpen ?? false));
  const isOpen = $derived(open !== undefined ? open : own);
  const setOpen = (next: boolean) => {
    if (next === isOpen) return;
    if (open === undefined) own = next;
    else open = next;
    onOpenChange?.(next);
  };
</script>

{#snippet close()}
  <DialogClose class="ui-dlgc__close" aria-label={closeLabel} title={closeLabel}>
    <!-- Cancel01 – Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </DialogClose>
{/snippet}

{#snippet actions()}{@render footer?.()}{/snippet}

<Dialog
  open={isOpen}
  modal={contained ? "trap-focus" : true}
  closeOnOutsidePress={false}
  onOpenChange={(next) => setOpen(next)}
>
  {#if trigger}
    <DialogTrigger>
      {#snippet render({ props })}{@render trigger(props as TriggerProps)}{/snippet}
    </DialogTrigger>
  {/if}
  <Layer
    {...rest}
    open={isOpen}
    {title}
    {description}
    {size}
    {width}
    {initialFocus}
    {contained}
    onBackdrop={closeOnBackdrop ? () => setOpen(false) : undefined}
    close={closeButton ? close : undefined}
    footer={footer ? actions : undefined}
    {children}
  />
</Dialog>
