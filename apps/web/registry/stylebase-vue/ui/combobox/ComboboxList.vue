<script setup lang="ts">
import { ComboboxList } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { useAttrs } from "vue"

import { keyOf, sourceOf } from "./context"

// The scrolling list. With items on Combobox, the slot renders each one that matches: <ComboboxList v-slot="{ item }">.
// Without them, put the items (or groups) in the slot yourself.

defineOptions({ inheritAttrs: false })

defineSlots<{ default?: (props: { item: never; index: number }) => unknown }>()

const attrs = useAttrs()
</script>

<template>
  <ComboboxList
    v-bind="attrs"
    :class="
      cn(
        'max-h-[min(18rem,var(--list-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 empty:p-0',
        attrs.class as string
      )
    "
  >
    <template #default="{ state }">
      <template v-if="state.items">
        <template v-for="(entry, index) in state.items" :key="keyOf(sourceOf(entry), index)">
          <slot :item="sourceOf(entry) as never" :index="index" />
        </template>
      </template>
      <slot v-else :item="undefined as never" :index="-1" />
    </template>
  </ComboboxList>
</template>
