<!--
  AlertDialog – asks to confirm one thing, on the same layer as Dialog: no backdrop close, the focus on the safe
  action, a red confirm button for things that can't be undone. A promise from onConfirm keeps it open with a busy
  button until it settles.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { SharedProps, TriggerProps } from "./dialog-layer.svelte";

  export type AlertDialogProps = SharedProps & {
    /** More than the description – a list of what goes, a checkbox */
    children?: Snippet;
    /** The confirm button's label – say what happens, e.g. "Delete agent" */
    confirmLabel?: string | Snippet;
    /** The safe button's label – it gets the focus */
    cancelLabel?: string | Snippet;
    /** Confirmed – return a promise to keep it open with a busy button until it settles (it stays open if it fails) */
    onConfirm?: () => void | Promise<unknown>;
    /** Cancelled – by the button, Escape or the trigger again */
    onCancel?: () => void;
    /** A red confirm button – for things that can't be undone */
    danger?: boolean;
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
    size = "sm",
    width,
    initialFocus,
    contained,
    children,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    onConfirm,
    onCancel,
    danger,
    ...rest
  }: AlertDialogProps = $props();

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

  let busy = $state(false);
  let safe: HTMLButtonElement | null = $state(null);
  const cancel = () => {
    if (busy) return;
    onCancel?.();
    setOpen(false);
  };
  const confirm = async () => {
    if (busy) return;
    const result = onConfirm?.();
    if (!result || typeof (result as Promise<unknown>).then !== "function") return setOpen(false);
    busy = true;
    try {
      await result;
      setOpen(false);
    } catch {
      // Stays open, so it can be tried again
    } finally {
      busy = false;
    }
  };
</script>

{#snippet text(value: string | Snippet)}
  {#if typeof value === "function"}{@render value()}{:else}{value}{/if}
{/snippet}

{#snippet footer()}
  <button bind:this={safe} type="button" class="ui-dlgc__btn" disabled={busy} onclick={cancel}>
    {@render text(cancelLabel)}
  </button>
  <button
    type="button"
    class="ui-dlgc__btn"
    data-tone={danger ? "danger" : "primary"}
    data-busy={busy || undefined}
    aria-disabled={busy || undefined}
    onclick={confirm}
  >
    <span class="ui-dlgc__btn-label">{@render text(confirmLabel)}</span>
    {#if busy}<span class="ui-dlgc__spin" aria-hidden="true"></span>{/if}
  </button>
{/snippet}

{@render trigger?.(triggerProps)}
<Layer
  {...rest}
  alert
  open={isOpen}
  onDismiss={cancel}
  {title}
  {description}
  {size}
  {width}
  initialFocus={initialFocus ?? safe}
  {contained}
  closeOnBackdrop={false}
  {busy}
  {opener}
  {footer}
  {children}
/>
