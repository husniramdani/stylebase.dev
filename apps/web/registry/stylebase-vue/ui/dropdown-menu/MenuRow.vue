<script setup lang="ts">
import { computed, ref, useId } from "vue"
import {
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  createMenuController,
} from "@ui-sdk/vue/menu"
import type { ChangeDetails } from "@ui-sdk/core"
import type { MenuOpenChangeReason } from "@ui-sdk/core/menu"
import type { DropdownMenuItem } from "./menu"
import MenuLevel from "./MenuLevel.vue"

const props = defineProps<{
  item: DropdownMenuItem
  index: number
  panel: () => HTMLElement | null
  onTab: () => void
}>()
const id = useId()
const row = ref<HTMLElement | null>(null)
const open = ref(false)
const controller = createMenuController()
let keyboard = false
const rowProps = computed(() => {
  const item = props.item
  const choice = item.checked !== undefined && !item.submenu
  return {
    class: "ui-dmc__item",
    tabindex: -1,
    "data-index": props.index,
    role: !choice
      ? "menuitem"
      : item.type === "checkbox"
        ? "menuitemcheckbox"
        : "menuitemradio",
    "aria-checked": choice ? Boolean(item.checked) : undefined,
    "aria-disabled": item.disabled || undefined,
    "data-danger": item.danger || undefined,
    "data-rich": item.description ? "" : undefined,
  }
})
function change(next: boolean, details: ChangeDetails<MenuOpenChangeReason>) {
  if (next) keyboard = details.event instanceof KeyboardEvent
  open.value = next
}
function click(event: MouseEvent) {
  event.preventDefault()
  if (event.detail && open.value && !keyboard) controller.close()
  else void controller.open({ focus: event.detail ? "none" : "first" })
}
const setRow = (own: unknown) => (el: unknown) => {
  row.value = el as HTMLElement | null
  if (typeof own === "function") own(el)
}
function anchor() {
  const r = row.value?.getBoundingClientRect()
  return r && new DOMRect(r.left - 4, r.top - 4, r.width + 8, r.height + 8)
}
</script>

<template>
  <div
    v-if="item.disabled"
    v-bind="rowProps"
    @pointerdown.prevent
    @pointermove="panel()?.focus({ preventScroll: true })"
  >
    <slot />
  </div>
  <MenuSub
    v-else-if="item.submenu"
    :controller="controller"
    :open="open"
    :delay="90"
    @open-change="change"
  >
    <MenuSubTrigger @pointerdown.prevent @click="click">
      <template #render="{ props: part }">
        <div
          v-bind="{ ...part, ...rowProps }"
          :ref="setRow(part.ref)"
          :data-open="open || undefined"
          :aria-controls="open ? id : undefined"
        >
          <slot />
        </div>
      </template>
    </MenuSubTrigger>
    <MenuLevel
      v-if="open"
      :id="id"
      :controller="controller"
      :items="item.submenu"
      :label="item.label"
      :on-tab="onTab"
      nested
      side="right"
      :anchor="anchor"
    />
  </MenuSub>
  <MenuItem
    v-else
    :label="item.label"
    :on-select="
      () => {
        item.onSelect?.()
      }
    "
    :close-on-select="!item.keepOpen"
    @pointerdown.prevent
  >
    <template #render="{ props: part }"
      ><div v-bind="{ ...part, ...rowProps }"><slot /></div
    ></template>
  </MenuItem>
</template>
