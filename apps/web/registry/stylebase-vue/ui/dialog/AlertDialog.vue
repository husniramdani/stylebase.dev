<script setup lang="ts">
/*
 * AlertDialog – clean style.
 * Asks to confirm one thing: no backdrop close, the focus on the safe action, a red confirm button for things that
 * can't be undone. Built on the same layer as Dialog; the styles are in DialogLayer.vue's <style> block.
 */
import { ref, type VNode } from "vue"

import DialogLayer, { type InitialFocus } from "./DialogLayer.vue"
import { DialogTrigger, useOpenState } from "./open-state"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Shows it – bind it with v-model:open to control it, or leave it out and use the #trigger slot */
    open?: boolean
    /** Open from the start when it isn't controlled */
    defaultOpen?: boolean
    /** The heading – it also names the dialog. Or the #title slot */
    title?: string
    /** A quiet line under the title – read out with it. Or the #description slot */
    description?: string
    /** sm: 400px · md: 480px · lg: 720px – never wider than the window */
    size?: "sm" | "md" | "lg"
    /** Any width instead of a size, e.g. 560 or "40rem" */
    width?: number | string
    /** The control that gets the focus on open – the safe button unless set */
    initialFocus?: InitialFocus
    /** Stays inside its nearest positioned parent (an app frame, a preview) instead of covering the window */
    contained?: boolean
    /** The confirm button's label – say what happens, e.g. "Delete agent" */
    confirmLabel?: string
    /** The safe button's label – it gets the focus */
    cancelLabel?: string
    /** Confirmed – return a promise to keep it open with a busy button until it settles (it stays open if it fails) */
    onConfirm?: () => void | Promise<unknown>
    /** A red confirm button – for things that can't be undone */
    danger?: boolean
  }>(),
  {
    open: undefined,
    defaultOpen: false,
    title: undefined,
    description: undefined,
    size: "sm",
    width: undefined,
    initialFocus: undefined,
    confirmLabel: "Confirm",
    cancelLabel: "Cancel",
    onConfirm: undefined,
  }
)

const emit = defineEmits<{
  /** false when it closes – Escape, a button – and true from the trigger */
  "update:open": [open: boolean]
  /** Cancelled – by the button, Escape or the trigger again */
  cancel: []
}>()

defineSlots<{
  /** A button that opens it – it gets the click, aria-haspopup and aria-expanded, and the focus back on close */
  trigger?: () => VNode[]
  title?: () => VNode[]
  description?: () => VNode[]
  /** More than the description – a list of what goes, a checkbox */
  default?: () => VNode[]
}>()

const state = useOpenState(props, emit)
const busy = ref(false)
const safe = ref<HTMLButtonElement | null>(null)

function cancel() {
  if (busy.value) return
  emit("cancel")
  state.set(false)
}
async function confirm() {
  if (busy.value) return
  const result = props.onConfirm?.()
  if (!result || typeof (result as Promise<unknown>).then !== "function")
    return state.set(false)
  busy.value = true
  try {
    await result
    state.set(false)
  } catch {
    // Stays open, so it can be tried again
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <DialogTrigger
    :open="state.value()"
    @open="(el: HTMLElement) => ((state.opener.current = el), state.set(true))"
  >
    <slot name="trigger" />
  </DialogTrigger>
  <DialogLayer
    v-bind="$attrs"
    alert
    :open="state.value()"
    :title="title"
    :description="description"
    :size="size"
    :width="width"
    :initial-focus="initialFocus ?? (() => safe)"
    :contained="contained"
    :close-on-backdrop="false"
    :busy="busy"
    :opener="state.opener"
    @dismiss="cancel"
  >
    <template v-if="$slots.title" #title><slot name="title" /></template>
    <template v-if="$slots.description" #description>
      <slot name="description" />
    </template>
    <template v-if="$slots.default" #default><slot /></template>
    <template #footer>
      <button
        ref="safe"
        type="button"
        class="ui-dlgc__btn"
        :disabled="busy"
        @click="cancel"
      >
        {{ cancelLabel }}
      </button>
      <button
        type="button"
        class="ui-dlgc__btn"
        :data-tone="danger ? 'danger' : 'primary'"
        :data-busy="busy || undefined"
        :aria-disabled="busy || undefined"
        @click="confirm"
      >
        <span class="ui-dlgc__btn-label">{{ confirmLabel }}</span>
        <span v-if="busy" class="ui-dlgc__spin" aria-hidden="true" />
      </button>
    </template>
  </DialogLayer>
</template>
