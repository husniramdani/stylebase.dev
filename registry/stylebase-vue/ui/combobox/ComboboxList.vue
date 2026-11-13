<script setup lang="ts">
import { cn } from "cn"
import { inject, useAttrs } from "vue"

import { ITEMS, keyOf } from "./context"

// The scrolling list. With items on Combobox, the slot renders each one: <ComboboxList v-slot="{ item }">.
// Without them, put the items (or groups) in the slot yourself.

defineOptions({ inheritAttrs: false })

defineSlots<{ default?: (props: { item: never; index: number }) => unknown }>()

const attrs = useAttrs()
const items = inject(ITEMS, undefined)
</script>

<template>
  <div
    v-bind="attrs"
    data-slot="combobox-list"
    :class="
      cn(
        'max-h-[min(18rem,var(--reka-combobox-content-available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 group-data-empty/combobox-content:p-0',
        attrs.class as string
      )
    "
  >
    <template v-if="items">
      <template v-for="(item, index) in items" :key="keyOf(item, index)">
        <slot :item="item as never" :index="index" />
      </template>
    </template>
    <slot v-else :item="undefined as never" :index="-1" />
  </div>
</template>
