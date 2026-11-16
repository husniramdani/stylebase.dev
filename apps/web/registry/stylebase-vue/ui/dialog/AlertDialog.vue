<script setup lang="ts">
/*
 * AlertDialog – clean style.
 * Asks to confirm one thing: no backdrop close, the focus on the safe action, a red confirm button for things that
 * can't be undone. UI SDK's alert dialog runs it, on the same layer as Dialog; the styles are in DialogLayer.vue's
 * <style> block.
 */
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogTrigger,
} from "@ui-sdk/vue/alert-dialog"
import { Dialog, DialogClose, DialogTrigger } from "@ui-sdk/vue/dialog"
import { computed, ref, type VNode } from "vue"

import DialogLayer, { type InitialFocus } from "./DialogLayer.vue"
import { TriggerElement, useOpenState } from "./open-state"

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
const safe = ref<HTMLButtonElement | null>(null)
// UI SDK's alert dialog is always modal; contained, the page around the frame stays usable, so it is a dialog that
// keeps the focus and says it is an alert
const Root = computed(() => (props.contained ? Dialog : AlertDialog))
const Trigger = computed(() =>
  props.contained ? DialogTrigger : AlertDialogTrigger
)
const Close = computed(() => (props.contained ? DialogClose : AlertDialogClose))

function change(next: boolean, details: { reason: string }) {
  // Every way out but the confirm button's action is a cancel
  if (!next && details.reason !== "action") emit("cancel")
  state.set(next)
}
</script>

<template>
  <component
    :is="Root"
    :open="state.value()"
    v-bind="
      contained ? { modal: 'trap-focus', closeOnOutsidePress: false } : {}
    "
    @open-change="change"
  >
    <component :is="Trigger" v-if="$slots.trigger">
      <template #render="{ props: part }">
        <TriggerElement :part="part"><slot name="trigger" /></TriggerElement>
      </template>
    </component>
    <DialogLayer
      v-bind="$attrs"
      :role="contained ? 'alertdialog' : ($attrs.role as string | undefined)"
      :kind="contained ? 'dialog' : 'alert'"
      alert
      :open="state.value()"
      :title="title"
      :description="description"
      :size="size"
      :width="width"
      :initial-focus="initialFocus ?? (() => safe)"
      :contained="contained"
    >
      <template v-if="$slots.title" #title><slot name="title" /></template>
      <template v-if="$slots.description" #description>
        <slot name="description" />
      </template>
      <template v-if="$slots.default" #default><slot /></template>
      <template #footer="{ busy }">
        <component :is="Close">
          <template #render="{ props: part }">
            <button
              v-bind="part"
              ref="safe"
              class="ui-dlgc__btn"
              :disabled="busy"
            >
              {{ cancelLabel }}
            </button>
          </template>
        </component>
        <component :is="Close" value="confirm" :action="() => onConfirm?.()">
          <template #render="{ props: part, state: close }">
            <button
              v-bind="part"
              class="ui-dlgc__btn"
              :data-tone="danger ? 'danger' : 'primary'"
              :data-busy="close.pending || undefined"
            >
              <span class="ui-dlgc__btn-label">{{ confirmLabel }}</span>
              <span
                v-if="close.pending"
                class="ui-dlgc__spin"
                aria-hidden="true"
              />
            </button>
          </template>
        </component>
      </template>
    </DialogLayer>
  </component>
</template>
