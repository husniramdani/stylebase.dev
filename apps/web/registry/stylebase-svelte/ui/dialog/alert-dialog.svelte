<!--
  AlertDialog – asks to confirm one thing, run by UI SDK's alert dialog on the same layer as Dialog: no backdrop close, the focus on the safe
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
  import { AlertDialog } from "@ui-sdk/svelte/alert-dialog";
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

  // Controlled when open is passed, its own state otherwise
  let own = $state(untrack(() => defaultOpen ?? false));
  const isOpen = $derived(open !== undefined ? open : own);
  const setOpen = (next: boolean) => {
    if (next === isOpen) return;
    if (open === undefined) own = next;
    else open = next;
    onOpenChange?.(next);
  };
  const change = (next: boolean, details: { reason: string }) => {
    // Every way out but the confirm button's action is a cancel
    if (!next && details.reason !== "action") onCancel?.();
    setOpen(next);
  };

  // UI SDK's alert dialog is always modal; contained, the page around the frame stays usable, so it is a dialog that
  // keeps the focus and says it is an alert
  const Root = $derived(contained ? Dialog : AlertDialog);
  let safe: HTMLButtonElement | null = $state(null);
</script>

{#snippet text(value: string | Snippet)}
  {#if typeof value === "function"}{@render value()}{:else}{value}{/if}
{/snippet}

{#snippet footer(busy: boolean)}
  <DialogClose>
    {#snippet render({ props })}
      <button bind:this={safe} {...props} class="ui-dlgc__btn" disabled={busy}>
        {@render text(cancelLabel)}
      </button>
    {/snippet}
  </DialogClose>
  <DialogClose value="confirm" action={() => onConfirm?.()}>
    {#snippet render({ props, state })}
      <button {...props} class="ui-dlgc__btn" data-tone={danger ? "danger" : "primary"} data-busy={state.pending || undefined}>
        <span class="ui-dlgc__btn-label">{@render text(confirmLabel)}</span>
        {#if state.pending}<span class="ui-dlgc__spin" aria-hidden="true"></span>{/if}
      </button>
    {/snippet}
  </DialogClose>
{/snippet}

<Root
  open={isOpen}
  onOpenChange={change}
  {...contained ? { modal: "trap-focus" as const, closeOnOutsidePress: false } : {}}
>
  {#if trigger}
    <DialogTrigger>
      {#snippet render({ props })}{@render trigger(props as TriggerProps)}{/snippet}
    </DialogTrigger>
  {/if}
  <Layer
    {...rest}
    role={contained ? "alertdialog" : rest.role}
    alert
    open={isOpen}
    {title}
    {description}
    {size}
    {width}
    initialFocus={initialFocus ?? safe}
    {contained}
    {footer}
    {children}
  />
</Root>
