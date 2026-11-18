<!--
  The Combobox page preview: single (with a clear button, and with a value), multiple with chips, and disabled.
-->
<script lang="ts">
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
    useComboboxAnchor,
  } from "../../../registry/stylebase-svelte/ui/combobox/index.js";

  const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"];
  type Single = { showClear?: boolean; defaultValue?: string; disabled?: boolean };
  const groups: { label: string; multiple?: boolean; combos?: Single[] }[] = [
    { label: "Single", combos: [{ showClear: true }, { defaultValue: "Astro" }] },
    { label: "Multiple with chips", multiple: true },
    { label: "Disabled", combos: [{ defaultValue: "Vite", disabled: true }] },
  ];

  const anchor = useComboboxAnchor();
</script>

{#snippet frameworkList()}
  <ComboboxEmpty>No framework found.</ComboboxEmpty>
  <ComboboxList>
    {#snippet children(item: string)}
      <ComboboxItem value={item}>{item}</ComboboxItem>
    {/snippet}
  </ComboboxList>
{/snippet}

{#each groups as group (group.label)}
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">{group.label}</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      {#if group.multiple}
        <Combobox items={frameworks} multiple defaultValue={["Vite", "Astro"]}>
          <ComboboxChips bind:ref={anchor.current} class="w-72">
            <ComboboxValue>
              {#snippet children(values: string[])}
                {#each values as value (value)}
                  <ComboboxChip {value}>{value}</ComboboxChip>
                {/each}
              {/snippet}
            </ComboboxValue>
            <ComboboxChipsInput placeholder="Add framework" aria-label="Frameworks" />
          </ComboboxChips>
          <ComboboxContent {anchor}>
            {@render frameworkList()}
          </ComboboxContent>
        </Combobox>
      {:else}
        {#each group.combos ?? [] as combo, index (index)}
          <Combobox items={frameworks} defaultValue={combo.defaultValue}>
            <ComboboxInput
              placeholder="Search frameworks"
              aria-label="Framework"
              showClear={combo.showClear}
              disabled={combo.disabled}
              class="w-60"
            />
            <ComboboxContent>
              {@render frameworkList()}
            </ComboboxContent>
          </Combobox>
        {/each}
      {/if}
    </div>
  </section>
{/each}
