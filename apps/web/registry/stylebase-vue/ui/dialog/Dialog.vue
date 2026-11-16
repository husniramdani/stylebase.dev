<script setup lang="ts">
/*
 * Dialog – clean style.
 * A modal window on a dimmed backdrop: a title and a quiet line, any content, a footer for the actions and a close ×.
 * UI SDK's dialog runs it: it opens in the top layer, the page behind it is inert and the focus stays inside.
 * Escape and a press on the backdrop close it, the focus goes to the first control (or one you pick) and back to
 * what opened it, and the page under it stops scrolling. Long content scrolls inside
 * while the title and the actions stay put. On phones it becomes a sheet from the bottom.
 * AlertDialog, in the same folder, asks to confirm one thing.
 * The styles are in DialogLayer.vue's <style> block, so no extra files are needed.
 */
import { Dialog as Root, DialogClose, DialogTrigger } from "@ui-sdk/vue/dialog"
import type { VNode } from "vue"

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
    /** The control that gets the focus on open – by default one with data-autofocus, else the first one in the content, then in the footer */
    initialFocus?: InitialFocus
    /** Stays inside its nearest positioned parent (an app frame, a preview) instead of covering the window */
    contained?: boolean
    /** A press on the backdrop closes it */
    closeOnBackdrop?: boolean
    /** Shows the close × in the corner */
    closeButton?: boolean
    /** The ×'s accessible name and tooltip */
    closeLabel?: string
  }>(),
  {
    open: undefined,
    defaultOpen: false,
    title: undefined,
    description: undefined,
    size: "md",
    width: undefined,
    initialFocus: undefined,
    closeOnBackdrop: true,
    closeButton: true,
    closeLabel: "Close",
  }
)

const emit = defineEmits<{
  /** false on Escape, a backdrop press or the × – and true from the trigger */
  "update:open": [open: boolean]
}>()

defineSlots<{
  /** A button that opens it – it gets the click, aria-haspopup and aria-expanded, and the focus back on close */
  trigger?: () => VNode[]
  title?: () => VNode[]
  description?: () => VNode[]
  /** The content – it scrolls when it is taller than the window */
  default?: () => VNode[]
  /** The actions, aligned to the end – they stay in view while the content scrolls */
  footer?: () => VNode[]
}>()

const state = useOpenState(props, emit)
</script>

<template>
  <Root
    :open="state.value()"
    :modal="contained ? 'trap-focus' : true"
    :close-on-outside-press="false"
    @open-change="(next: boolean) => state.set(next)"
  >
    <DialogTrigger v-if="$slots.trigger">
      <template #render="{ props: part }">
        <TriggerElement :part="part"><slot name="trigger" /></TriggerElement>
      </template>
    </DialogTrigger>
    <DialogLayer
      v-bind="$attrs"
      kind="dialog"
      :open="state.value()"
      :title="title"
      :description="description"
      :size="size"
      :width="width"
      :initial-focus="initialFocus"
      :contained="contained"
      :on-backdrop="closeOnBackdrop ? () => state.set(false) : undefined"
    >
      <template v-if="$slots.title" #title><slot name="title" /></template>
      <template v-if="$slots.description" #description>
        <slot name="description" />
      </template>
      <template v-if="closeButton" #close>
        <DialogClose
          class="ui-dlgc__close"
          :aria-label="closeLabel"
          :title="closeLabel"
        >
          <!-- Cancel01 – Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </DialogClose>
      </template>
      <template v-if="$slots.default" #default><slot /></template>
      <template v-if="$slots.footer" #footer><slot name="footer" /></template>
    </DialogLayer>
  </Root>
</template>
