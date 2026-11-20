<script setup lang="ts">
import { XIcon } from "@lucide/vue"
import { ComboboxChip, ComboboxChipRemove } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { computed, useAttrs } from "vue"

import { chip } from "./styles"

// One chosen value in ComboboxChips: <ComboboxChip v-for="v in value" :key="v" :value="v">.
// From the input, ← moves onto the chips; ← → walk them and Backspace or Delete takes the focused one out.

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{ value: unknown; showRemove?: boolean }>(), { showRemove: true })

const attrs = useAttrs()
const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxChip :value="value" :class="cn(chip, attrs.class as string)" v-bind="rest">
    <template #default="{ state }">
      <slot>{{ state.label }}</slot>
      <ComboboxChipRemove
        v-if="showRemove"
        :aria-label="`Remove ${state.label}`"
        class="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] hover:text-main pointer-coarse:mr-[3px] pointer-coarse:size-[26px] [&_svg]:size-3"
      >
        <XIcon />
      </ComboboxChipRemove>
    </template>
  </ComboboxChip>
</template>
