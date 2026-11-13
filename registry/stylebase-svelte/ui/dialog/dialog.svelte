<!--
  Dialog – a self-contained Svelte 5 component, clean style.
  A modal window on a dimmed backdrop: a title and a quiet line, any content, a footer for the actions and a close ×.
  It is a native <dialog> opened with showModal(), so it sits in the top layer, the page behind it is inert and the
  browser keeps the focus inside. Escape and a press on the backdrop close it, the focus goes to the first control
  (or one you pick) and back to what opened it, and the page under it stops scrolling. Long content scrolls inside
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

  // Controlled when open is passed, its own state otherwise; opener remembers the trigger for the way back
  let own = $state(untrack(() => defaultOpen ?? false));
  const isOpen = $derived(open !== undefined ? open : own);
  const opener: { current: HTMLElement | null } = { current: null };
  const setOpen = (next: boolean) => {
    if (next === isOpen) return;
    if (open === undefined) own = next;
    else open = next;
    onOpenChange?.(next);
  };

  // The trigger's click opens it – the trigger is remembered, so the focus comes back to it even in Safari
  const triggerProps: TriggerProps = $derived({
    "aria-haspopup": "dialog",
    "aria-expanded": isOpen,
    onclick: (e) => {
      if (e.defaultPrevented) return;
      opener.current = e.currentTarget;
      setOpen(true);
    },
  });
</script>

{@render trigger?.(triggerProps)}
<Layer
  {...rest}
  open={isOpen}
  onDismiss={() => setOpen(false)}
  {title}
  {description}
  {size}
  {width}
  {initialFocus}
  {contained}
  {closeOnBackdrop}
  {opener}
  close={closeButton ? { label: closeLabel, onClick: () => setOpen(false) } : undefined}
  {footer}
  {children}
/>
