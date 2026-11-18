<script setup lang="ts">
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "../../../registry/stylebase-vue/ui/combobox"

// The page preview: two single comboboxes, one with chips, one disabled.
// The groups use the same markup as the docs' PreviewGroup.

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]
const singles = [
  { showClear: true, defaultValue: undefined },
  { showClear: false, defaultValue: "Astro" },
]
</script>

<template>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">Single</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Combobox v-for="(s, i) in singles" :key="i" :items="frameworks" :default-value="s.defaultValue">
        <ComboboxInput placeholder="Search frameworks" aria-label="Framework" :show-clear="s.showClear" class="w-60" />
        <ComboboxContent>
          <ComboboxEmpty>No framework found.</ComboboxEmpty>
          <ComboboxList v-slot="{ item }">
            <ComboboxItem :value="item">{{ item }}</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  </section>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">Multiple with chips</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Combobox :items="frameworks" multiple :default-value="['Vite', 'Astro']">
        <ComboboxChips class="w-72">
          <ComboboxValue v-slot="{ value }">
            <ComboboxChip v-for="v in value as string[]" :key="v" :value="v">{{ v }}</ComboboxChip>
          </ComboboxValue>
          <ComboboxChipsInput placeholder="Add framework" aria-label="Frameworks" />
        </ComboboxChips>
        <ComboboxContent>
          <ComboboxEmpty>No framework found.</ComboboxEmpty>
          <ComboboxList v-slot="{ item }">
            <ComboboxItem :value="item">{{ item }}</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  </section>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">Disabled</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Combobox :items="frameworks" default-value="Vite" disabled>
        <ComboboxInput placeholder="Search frameworks" aria-label="Framework" disabled class="w-60" />
        <ComboboxContent>
          <ComboboxEmpty>No framework found.</ComboboxEmpty>
          <ComboboxList v-slot="{ item }">
            <ComboboxItem :value="item">{{ item }}</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  </section>
</template>
