<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import { MenuContent } from "@ui-sdk/vue/menu"
import type { MenuController, MenuContentProps } from "@ui-sdk/core/menu"
import { isHugeIcon, svgAttrs, spotOf, type DropdownMenuItem } from "./menu"
import MenuRow from "./MenuRow.vue"

defineOptions({ name: "MenuLevel", inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    id: string
    controller: MenuController
    items: DropdownMenuItem[]
    empty?: string
    labelledBy?: string
    label?: string
    panelRef?: (el: HTMLDivElement | null) => void
    anchor: () => DOMRect | undefined
    side: "top" | "bottom" | "left" | "right"
    align?: "start" | "end"
    nested?: boolean
    finalFocus?: MenuContentProps["finalFocus"]
    onTab: () => void
    menuClass?: string
    width?: number | string
  }>(),
  {
    align: "start",
    empty: undefined,
    labelledBy: undefined,
    label: undefined,
    panelRef: undefined,
    finalFocus: undefined,
    menuClass: undefined,
    width: undefined,
  }
)
defineSlots<{ header?: () => unknown; empty?: () => unknown }>()
const panel = ref<HTMLDivElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
const glow = ref<{ top: number; height: number; danger: boolean } | null>(null)
const fit = ref({ side: props.side, align: props.align })
let previousSide: typeof props.side | undefined
const at = {
  getBoundingClientRect: () => {
    const el = panel.value
    const r = props.anchor() ?? new DOMRect()
    if (!el) return r
    const spot = spotOf(el, r, props.side, props.align, props.nested ? 4 : 6)
    const style = getComputedStyle(el)
    const w = parseFloat(style.width)
    const h = parseFloat(style.height)
    const { side, align } = fit.value
    const vertical = side === "top" || side === "bottom"
    return new DOMRect(
      spot.left +
        (vertical ? (align === "end" ? w : 0) : side === "left" ? w : 0),
      spot.top +
        (vertical ? (side === "top" ? h : 0) : align === "end" ? h : 0),
      0,
      0
    )
  },
}
function update() {
  const el = panel.value
  const r = props.anchor()
  if (!el || !r) return
  const next = spotOf(el, r, props.side, props.align, props.nested ? 4 : 6)
  if (previousSide && previousSide !== next.side) el.style.animation = "none"
  previousSide = next.side
  if (next.side !== fit.value.side || next.align !== fit.value.align)
    fit.value = { side: next.side, align: next.align }
}
let ro: ResizeObserver | undefined
onMounted(() => {
  update()
  window.addEventListener("resize", update)
  window.addEventListener("scroll", update, true)
  ro = new ResizeObserver(update)
  if (panel.value) ro.observe(panel.value)
})
watch(() => [props.side, props.align], update, { flush: "post" })
onBeforeUnmount(() => {
  window.removeEventListener("resize", update)
  window.removeEventListener("scroll", update, true)
  ro?.disconnect()
})
const setPanel = (own: unknown) => (el: unknown) => {
  panel.value = el as HTMLDivElement | null
  props.panelRef?.(panel.value)
  if (typeof own === "function") own(el)
}
function keydown(event: KeyboardEvent, own: unknown) {
  if (event.key === "Tab") {
    props.onTab()
    event.stopPropagation()
  } else {
    if (
      event.target === panel.value &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      void props.controller.open({
        focus: event.key === "ArrowUp" ? "last" : "first",
      })
      event.preventDefault()
    } else if (
      event.target === panel.value &&
      (event.key === "Enter" || event.key === " ")
    )
      event.preventDefault()
    else if (typeof own === "function") own(event)
    if (
      event.defaultPrevented ||
      (event.key.length === 1 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey)
    ) {
      event.preventDefault()
      event.stopPropagation()
    }
  }
}
function focusin(event: FocusEvent, own: unknown) {
  if (typeof own === "function") own(event)
  const row = event.target as HTMLElement
  glow.value =
    row.parentElement === list.value
      ? {
          top: row.offsetTop,
          height: row.offsetHeight,
          danger: row.hasAttribute("data-danger"),
        }
      : null
}
function focusout(event: FocusEvent) {
  if ((event.relatedTarget as HTMLElement | null)?.parentElement !== list.value)
    glow.value = null
}
const px = (v: string | number) => (typeof v === "number" ? `${v}px` : v)
</script>

<template>
  <MenuContent
    :anchor="at"
    :side="fit.side"
    :align="fit.align"
    :side-offset="0"
    :align-offset="0"
    :collision-padding="8"
    :final-focus="finalFocus"
  >
    <template #render="{ props: part }">
      <div
        v-bind="{
          ...part,
          onKeydown: (e: KeyboardEvent) => keydown(e, part.onKeydown),
          onFocusin: (e: FocusEvent) => focusin(e, part.onFocusin),
        }"
        :id="id"
        :ref="setPanel(part.ref)"
        :class="['ui-dmc__panel', menuClass]"
        :data-sub="nested ? '' : undefined"
        aria-orientation="vertical"
        :aria-labelledby="labelledBy"
        :aria-label="label"
        :style="[
          part.style as any,
          { outline: 'none' },
          width != null
            ? { width: px(width), maxWidth: 'calc(100vw - 16px)' }
            : undefined,
        ]"
        @focusout="focusout"
      >
        <slot name="header" />
        <div ref="list" class="ui-dmc__list">
          <span
            v-if="glow"
            class="ui-dmc__glow"
            aria-hidden="true"
            :data-danger="glow.danger || undefined"
            :style="{
              transform: `translateY(${glow.top}px)`,
              height: `${glow.height}px`,
            }"
          />
          <span v-if="items.length === 0" class="ui-dmc__empty"
            ><slot name="empty">{{ empty }}</slot></span
          >
          <template v-for="(item, i) in items" :key="`${i}-${item.label}`">
            <span
              v-if="item.divider && i > 0"
              class="ui-dmc__sep"
              role="separator"
            />
            <MenuRow
              :item="item"
              :index="i"
              :panel="() => panel"
              :on-tab="onTab"
            >
              <span
                v-if="item.logo || item.icon"
                class="ui-dmc__icon"
                :data-logo="item.logo ? '' : undefined"
                aria-hidden="true"
              >
                <component :is="item.logo" v-if="item.logo" />
                <svg
                  v-else-if="isHugeIcon(item.icon)"
                  viewBox="0 0 24 24"
                  fill="none"
                  focusable="false"
                >
                  <component
                    :is="tag"
                    v-for="([tag, attrs], k) in item.icon"
                    :key="String(attrs.key ?? k)"
                    v-bind="svgAttrs(attrs)"
                  />
                </svg>
                <component :is="item.icon" v-else />
              </span>
              <span class="ui-dmc__label">
                <span class="ui-dmc__text" :title="item.label">{{
                  item.label
                }}</span>
                <span
                  v-if="item.description"
                  class="ui-dmc__desc"
                  :title="item.description"
                  >{{ item.description }}</span
                >
              </span>
              <kbd v-if="item.shortcut" class="ui-dmc__kbd">{{
                item.shortcut
              }}</kbd>
              <span v-if="item.submenu" class="ui-dmc__more" aria-hidden="true">
                <!-- Icons: Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 6s6 4.42 6 6-6 6-6 6" />
                </svg>
              </span>
              <span
                v-if="item.checked !== undefined && !item.submenu"
                class="ui-dmc__check"
                aria-hidden="true"
              >
                <svg
                  v-if="item.checked"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path
                    class="ui-dmc__tick"
                    d="M5 14 8.5 17.5 19 6.5"
                    pathLength="1"
                  />
                </svg>
              </span>
            </MenuRow>
          </template>
        </div>
      </div>
    </template>
  </MenuContent>
</template>
