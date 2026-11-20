import { Fragment } from "react"

import source from "../../registry/stylebase/ui/combobox.tsx?raw"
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
} from "../../registry/stylebase/ui/combobox"
import {
  CodeFile,
  ComponentHeader,
  DocH3,
  DocList,
  DocSection,
  DocText,
  exampleFile,
  Install,
  KeyTable,
  Preview,
  PreviewGroup,
  PropsTable,
  Related,
  useItemFramework,
} from "@/components/component-doc"
import { isNative, type NativeFramework, type WebFramework } from "@/frameworks"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

function FrameworkList() {
  return (
    <>
      <ComboboxEmpty>No framework found.</ComboboxEmpty>
      <ComboboxList>
        {(item: string) => (
          <ComboboxItem key={item} value={item}>
            {item}
          </ComboboxItem>
        )}
      </ComboboxList>
    </>
  )
}

function SingleCombobox({
  showClear,
  defaultValue,
  disabled,
}: {
  showClear?: boolean
  defaultValue?: string
  disabled?: boolean
}) {
  return (
    <Combobox items={frameworks} defaultValue={defaultValue}>
      <ComboboxInput
        placeholder="Search frameworks"
        aria-label="Framework"
        showClear={showClear}
        disabled={disabled}
        className="w-60"
      />
      <ComboboxContent>
        <FrameworkList />
      </ComboboxContent>
    </Combobox>
  )
}

function MultipleCombobox() {
  const anchor = useComboboxAnchor()
  return (
    <Combobox items={frameworks} multiple defaultValue={["Vite", "Astro"]}>
      <ComboboxChips ref={anchor} className="w-72">
        <ComboboxValue>
          {(values: string[]) =>
            values.map((value) => (
              <ComboboxChip key={value} value={value}>
                {value}
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput
          placeholder="Add framework"
          aria-label="Frameworks"
        />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <FrameworkList />
      </ComboboxContent>
    </Combobox>
  )
}

const previewCode = `import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

export function ComboboxDemo() {
  return (
    <Combobox items={frameworks}>
      <ComboboxInput
        placeholder="Search frameworks"
        aria-label="Framework"
        showClear
        className="w-60"
      />
      <ComboboxContent>
        <ComboboxEmpty>No framework found.</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
`

const usageCode = `import * as React from "react"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Field, FieldLabel } from "@/components/ui/field"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

export function FrameworkField() {
  const [framework, setFramework] = React.useState<string | null>(null)

  return (
    <Field>
      <FieldLabel>Framework</FieldLabel>
      <Combobox
        items={frameworks}
        value={framework}
        onValueChange={setFramework}
      >
        <ComboboxInput placeholder="Search frameworks" className="max-w-sm" />
        <ComboboxContent>
          <ComboboxEmpty>No framework found.</ComboboxEmpty>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                {item}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  )
}
`

const multipleCode = `const anchor = useComboboxAnchor()

<Combobox items={frameworks} multiple defaultValue={["Vite"]}>
  <ComboboxChips ref={anchor} className="max-w-sm">
    <ComboboxValue>
      {(values: string[]) =>
        values.map((value) => <ComboboxChip key={value} value={value}>{value}</ComboboxChip>)
      }
    </ComboboxValue>
    <ComboboxChipsInput placeholder="Add framework" />
  </ComboboxChips>
  <ComboboxContent anchor={anchor}>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {(item: string) => (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const objectsCode = `const countries = [
  { value: "id", label: "Indonesia" },
  { value: "jp", label: "Japan" },
  { value: "nl", label: "Netherlands" },
]

<Combobox items={countries}>
  <ComboboxInput placeholder="Search countries" aria-label="Country" />
  <ComboboxContent>
    <ComboboxEmpty>No country found.</ComboboxEmpty>
    <ComboboxList>
      {(country: { value: string; label: string }) => (
        <ComboboxItem key={country.value} value={country}>
          {country.label}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const clearCode = `<Combobox items={frameworks} defaultValue="Astro">
  <ComboboxInput
    placeholder="Search frameworks"
    aria-label="Framework"
    showClear
    showTrigger={false}
  />
  <ComboboxContent>
    <ComboboxList>
      {(item: string) => (
        <ComboboxItem key={item} value={item}>
          {item}
        </ComboboxItem>
      )}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const sveltePreviewCode = `<script lang="ts">
  import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
  } from "$lib/components/ui/combobox/index.js"

  const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]
</script>

<Combobox items={frameworks}>
  <ComboboxInput
    placeholder="Search frameworks"
    aria-label="Framework"
    showClear
    class="w-60"
  />
  <ComboboxContent>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item: string)}
        <ComboboxItem value={item}>{item}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const svelteUsageCode = `<script lang="ts">
  import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
  } from "$lib/components/ui/combobox/index.js"
  import { Field, FieldLabel } from "$lib/components/ui/field/index.js"

  const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]

  let framework = $state<string | null>(null)
</script>

<Field>
  <FieldLabel>Framework</FieldLabel>
  <Combobox items={frameworks} bind:value={framework}>
    <ComboboxInput placeholder="Search frameworks" class="max-w-sm" />
    <ComboboxContent>
      <ComboboxEmpty>No framework found.</ComboboxEmpty>
      <ComboboxList>
        {#snippet children(item: string)}
          <ComboboxItem value={item}>{item}</ComboboxItem>
        {/snippet}
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</Field>
`

const svelteMultipleCode = `<script lang="ts">
  const anchor = useComboboxAnchor()
</script>

<Combobox items={frameworks} multiple defaultValue={["Vite"]}>
  <ComboboxChips bind:ref={anchor.current} class="max-w-sm">
    <ComboboxValue>
      {#snippet children(values: string[])}
        {#each values as value (value)}
          <ComboboxChip {value}>{value}</ComboboxChip>
        {/each}
      {/snippet}
    </ComboboxValue>
    <ComboboxChipsInput placeholder="Add framework" />
  </ComboboxChips>
  <ComboboxContent {anchor}>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(item: string)}
        <ComboboxItem value={item}>{item}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const svelteObjectsCode = `<script lang="ts">
  const countries = [
    { value: "id", label: "Indonesia" },
    { value: "jp", label: "Japan" },
    { value: "nl", label: "Netherlands" },
  ]
</script>

<Combobox items={countries}>
  <ComboboxInput placeholder="Search countries" aria-label="Country" />
  <ComboboxContent>
    <ComboboxEmpty>No country found.</ComboboxEmpty>
    <ComboboxList>
      {#snippet children(country: { value: string; label: string })}
        <ComboboxItem value={country}>{country.label}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const svelteClearCode = `<Combobox items={frameworks} defaultValue="Astro">
  <ComboboxInput
    placeholder="Search frameworks"
    aria-label="Framework"
    showClear
    showTrigger={false}
  />
  <ComboboxContent>
    <ComboboxList>
      {#snippet children(item: string)}
        <ComboboxItem value={item}>{item}</ComboboxItem>
      {/snippet}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const vuePreviewCode = `<script setup lang="ts">
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]
</script>

<template>
  <Combobox :items="frameworks">
    <ComboboxInput
      placeholder="Search frameworks"
      aria-label="Framework"
      show-clear
      class="w-60"
    />
    <ComboboxContent>
      <ComboboxEmpty>No framework found.</ComboboxEmpty>
      <ComboboxList v-slot="{ item }">
        <ComboboxItem :value="item">{{ item }}</ComboboxItem>
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</template>
`

const vueUsageCode = `<script setup lang="ts">
import { ref } from "vue"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { Field, FieldLabel } from "@/components/ui/field"

const frameworks = ["Next.js", "Vite", "Remix", "Astro", "SvelteKit", "Nuxt"]
const framework = ref<string | null>(null)
</script>

<template>
  <Field>
    <FieldLabel>Framework</FieldLabel>
    <Combobox v-model="framework" :items="frameworks">
      <ComboboxInput placeholder="Search frameworks" class="max-w-sm" />
      <ComboboxContent>
        <ComboboxEmpty>No framework found.</ComboboxEmpty>
        <ComboboxList v-slot="{ item }">
          <ComboboxItem :value="item">{{ item }}</ComboboxItem>
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  </Field>
</template>
`

const vueMultipleCode = `<Combobox :items="frameworks" multiple :default-value="['Vite']">
  <ComboboxChips class="max-w-sm">
    <ComboboxValue v-slot="{ value }">
      <ComboboxChip v-for="v in value" :key="v" :value="v">{{ v }}</ComboboxChip>
    </ComboboxValue>
    <ComboboxChipsInput placeholder="Add framework" />
  </ComboboxChips>
  <ComboboxContent>
    <ComboboxEmpty>No framework found.</ComboboxEmpty>
    <ComboboxList v-slot="{ item }">
      <ComboboxItem :value="item">{{ item }}</ComboboxItem>
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

const vueObjectsCode = `<script setup lang="ts">
const countries = [
  { value: "id", label: "Indonesia" },
  { value: "jp", label: "Japan" },
  { value: "nl", label: "Netherlands" },
]
</script>

<template>
  <Combobox :items="countries" by="value">
    <ComboboxInput placeholder="Search countries" aria-label="Country" />
    <ComboboxContent>
      <ComboboxEmpty>No country found.</ComboboxEmpty>
      <ComboboxList v-slot="{ item }">
        <ComboboxItem :value="item">{{ item.label }}</ComboboxItem>
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
</template>
`

const vueClearCode = `<Combobox :items="frameworks" default-value="Astro">
  <ComboboxInput
    placeholder="Search frameworks"
    aria-label="Framework"
    show-clear
    :show-trigger="false"
  />
  <ComboboxContent>
    <ComboboxList v-slot="{ item }">
      <ComboboxItem :value="item">{{ item }}</ComboboxItem>
    </ComboboxList>
  </ComboboxContent>
</Combobox>
`

type Row = [string, string[], string | null, string]

// What differs between frameworks on this page. Optional fields replace or extend React's text and rows.
type Doc = {
  cli: string
  /** Shown after the install line */
  installNote?: string
  preview: string
  usage: string
  multiple: string
  objects: string
  clear: string
  usageText: string
  multipleText: string
  /** The Object items text, when it differs from React's */
  objectsText?: string
  partsText: string
  /** value, onValueChange, inputValue and filter, placed among the shared Combobox rows */
  root?: Row[]
  /** The whole Combobox table, for a framework whose props differ more */
  rootRows?: Row[]
  input: Row[]
  /** ComboboxContent's anchor row, or null when the framework has none */
  anchor: Row | null
  /** ComboboxContent's side values, when they differ from React's */
  side?: string[]
  list: Row
  /** Extra ComboboxItem rows */
  itemRows?: Row[]
  value: Row
  /** ComboboxChip's showRemove text, when it differs from React's */
  chipText?: string
}

const vueRootRows: Row[] = [
  [
    "items",
    ["unknown[]"],
    null,
    "The full list. ComboboxList renders its slot for each one, and typing hides the ones whose text doesn't match.",
  ],
  [
    "defaultValue",
    ["Value", "Value[]", "null"],
    null,
    "The value at first render, when it's unbound. Use an array with multiple.",
  ],
  [
    "v-model",
    ["Value", "Value[]", "null"],
    null,
    "The chosen value. @update:model-value runs when the user picks, removes or clears one.",
  ],
  ["multiple", ["boolean"], "false", "Lets the user pick more than one item."],
  [
    "by",
    ["string", "(a, b) => boolean"],
    null,
    'How object items are compared, e.g. by="value".',
  ],
  [
    "ignoreFilter",
    ["boolean"],
    "false",
    "Turns filtering off, for example when the server filters.",
  ],
  [
    "autoHighlight",
    ["boolean"],
    "false",
    "Highlights the first match while the user types, so Enter picks it.",
  ],
  ["disabled", ["boolean"], "false", "Blocks all interaction."],
  ["name", ["string"], null, "The field name used when the form is sent."],
]

// What the SwiftUI and Compose pages show in place of the web's install, usage, examples, API and keys: the web's
// parts, filter, object items and form name have no native counterpart
type NativeDoc = {
  installNote: string
  usageText: string
  usage: string
  /** The view or composable, then its option type */
  api: { title: string; rows: Row[] }[]
  accessibility: string[]
  motion: string[]
  responsive: string[]
}

const swiftUsageCode = `import Stylebase
import SwiftUI

let frameworks: [StylebaseCombobox.Option] = [
  .init(value: "next", label: "Next.js"),
  .init(value: "vite", label: "Vite"),
  .init(value: "remix", label: "Remix"),
  .init(value: "astro", label: "Astro"),
  .init(value: "sveltekit", label: "SvelteKit"),
  .init(value: "nuxt", label: "Nuxt"),
]

let people: [StylebaseCombobox.Option] = [
  .init(value: "ada", label: "Ada Lovelace", group: "Design"),
  .init(value: "grace", label: "Grace Hopper", group: "Design"),
  .init(value: "linus", label: "Linus Torvalds", group: "Engineering"),
  .init(value: "margaret", label: "Margaret Hamilton", group: "Engineering"),
]

struct ProjectForm: View {
  @State private var framework: String?
  @State private var reviewers: [String] = ["ada"]

  var body: some View {
    VStack(spacing: 24) {
      // One value: picking closes the sheet
      StylebaseCombobox(
        "Framework", selection: $framework, options: frameworks,
        placeholder: "Search frameworks", clearable: true
      )
      // Several values, in the order picked, as chips: rows toggle and Done closes the sheet
      StylebaseCombobox(
        "Reviewers", selection: $reviewers, options: people,
        placeholder: "Add reviewer", hint: "They get a request to review."
      )
    }
  }
}
`

const composeUsageCode = `import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.unit.dp
import dev.stylebase.Combobox
import dev.stylebase.ComboboxOption

val frameworks = listOf(
  ComboboxOption("next", "Next.js"),
  ComboboxOption("vite", "Vite"),
  ComboboxOption("remix", "Remix"),
  ComboboxOption("astro", "Astro"),
  ComboboxOption("sveltekit", "SvelteKit"),
  ComboboxOption("nuxt", "Nuxt"),
)

val people = listOf(
  ComboboxOption("ada", "Ada Lovelace", group = "Design"),
  ComboboxOption("grace", "Grace Hopper", group = "Design"),
  ComboboxOption("linus", "Linus Torvalds", group = "Engineering"),
  ComboboxOption("margaret", "Margaret Hamilton", group = "Engineering"),
)

@Composable
fun ProjectForm() {
  var framework by remember { mutableStateOf<String?>(null) }
  var reviewers by remember { mutableStateOf(listOf("ada")) }

  Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
    // One value: picking closes the list
    Combobox(
      frameworks,
      value = framework,
      onChange = { framework = it },
      label = "Framework",
      placeholder = "Search frameworks",
      clearable = true,
    )
    // Several values, in the order picked, as chips: the list stays open for the next
    Combobox(
      people,
      values = reviewers,
      onChange = { reviewers = it },
      label = "Reviewers",
      placeholder = "Add reviewer",
      hint = "They get a request to review.",
    )
  }
}
`

// The page's code samples, text and props rows for each framework. Every framework, native ones included, needs an
// entry, so tsc fails when a port's docs are missing
const docs: Record<WebFramework, Doc> & Record<NativeFramework, NativeDoc> = {
  react: {
    cli: "shadcn",
    preview: previewCode,
    usage: usageCode,
    multiple: multipleCode,
    objects: objectsCode,
    clear: clearCode,
    usageText:
      "Pass the list to items. ComboboxList takes a function and calls it for each item that matches what the user typed.",
    multipleText:
      "With multiple, the value is an array. Use ComboboxChips in place of ComboboxInput, and pass its ref to ComboboxContent as the anchor so the list opens under the whole box.",
    partsText:
      "ComboboxChips takes a ref and standard attributes. ComboboxChipsInput takes input attributes such as placeholder. ComboboxEmpty shows its text only when nothing matches. useComboboxAnchor returns a ref for ComboboxChips.",
    root: [
      [
        "value",
        ["Value", "Value[]", "null"],
        null,
        "The chosen value, when you control it.",
      ],
      [
        "onValueChange",
        ["(value, details) => void"],
        null,
        "Runs when the user picks, removes or clears a value.",
      ],
      [
        "inputValue",
        ["string"],
        null,
        "The typed text, when you control it. Pair it with onInputValueChange.",
      ],
      [
        "filter",
        ["(item, query) => boolean", "null"],
        null,
        "Your own match rule. Pass null to turn filtering off, for example when the server filters.",
      ],
    ] as Row[],
    input: [
      [
        "className",
        ["string"],
        null,
        "Goes on the outer box, not the text field, so use it to set the width.",
      ],
      [
        "...props",
        ["input attributes"],
        null,
        "placeholder, aria-label, aria-invalid and other input attributes go to the text field.",
      ],
    ] as Row[],
    anchor: [
      "anchor",
      ["RefObject", "Element"],
      null,
      "What the list lines up with. Pass the ref from useComboboxAnchor when you use chips.",
    ] as Row,
    list: [
      "children",
      ["(item, index) => ReactNode", "ReactNode"],
      null,
      "A function that renders one ComboboxItem per matching item.",
    ] as Row,
    value: [
      "children",
      ["(value) => ReactNode", "ReactNode"],
      null,
      "Renders the current value. With multiple, map the array to chips.",
    ] as Row,
  },
  vue: {
    cli: "shadcn-vue",
    installNote:
      "The Vue version is built on @ui-sdk/vue, the same headless core as the React and Svelte versions.",
    preview: vuePreviewCode,
    usage: vueUsageCode,
    multiple: vueMultipleCode,
    objects: vueObjectsCode,
    clear: vueClearCode,
    usageText:
      "Pass the list to items. ComboboxList renders its slot once per item, and typing hides the items whose text doesn't match.",
    multipleText:
      "With multiple, the value is an array. Use ComboboxChips in place of ComboboxInput; the list opens under the whole box.",
    objectsText:
      'Items shaped like { value, label } show their label in the input and filter on it. Set by="value" so a chosen item is found again by its value.',
    partsText:
      "ComboboxChips takes standard attributes and is the list's anchor. ComboboxChipsInput takes input attributes such as placeholder. ComboboxEmpty shows its text only when nothing matches. ComboboxGroup, ComboboxLabel, ComboboxSeparator and ComboboxCollection (a group's own items) build grouped lists.",
    rootRows: vueRootRows,
    input: [
      [
        "class",
        ["string"],
        null,
        "Goes on the outer box, not the text field, so use it to set the width.",
      ],
      [
        "displayValue",
        ["(value) => string"],
        null,
        "The text the input shows for the chosen item. By default its label, or the item itself.",
      ],
      [
        "...attrs",
        ["input attributes"],
        null,
        "placeholder, aria-label, aria-invalid and other input attributes go to the text field.",
      ],
    ],
    anchor: null,
    side: ['"top"', '"bottom"', '"left"', '"right"'],
    list: [
      "default slot",
      ["{ item, index }"],
      null,
      "Renders one ComboboxItem per item. Without items on Combobox, put the items in the slot yourself.",
    ],
    itemRows: [
      [
        "textValue",
        ["string"],
        null,
        "The text typing filters by, when the slot isn't plain text.",
      ],
    ],
    value: [
      "default slot",
      ["{ value }"],
      null,
      "Renders the current value. With multiple, v-for over the array to make chips. Without a slot, it shows the label.",
    ],
    chipText:
      'Shows the × button that removes the chip, labeled "Remove" plus the value\'s label. Give each chip its value with :value.',
  },
  svelte: {
    cli: "shadcn-svelte",
    preview: sveltePreviewCode,
    usage: svelteUsageCode,
    multiple: svelteMultipleCode,
    objects: svelteObjectsCode,
    clear: svelteClearCode,
    usageText:
      "Pass the list to items. ComboboxList takes a children snippet and renders it for each item that matches what the user typed.",
    multipleText:
      "With multiple, the value is an array. Use ComboboxChips in place of ComboboxInput, bind its ref to the anchor from useComboboxAnchor, and pass that anchor to ComboboxContent so the list opens under the whole box.",
    partsText:
      "ComboboxChips takes bind:ref and standard attributes. ComboboxChipsInput takes input attributes such as placeholder. ComboboxEmpty shows its text only when nothing matches. useComboboxAnchor returns { current } to bind ComboboxChips' ref to.",
    root: [
      [
        "value",
        ["Value", "Value[]", "null"],
        null,
        "The chosen value. Use bind:value to keep it in sync with your state.",
      ],
      [
        "onValueChange",
        ["(value, details) => void"],
        null,
        "Runs when the user picks, removes or clears a value.",
      ],
      [
        "inputValue",
        ["string"],
        null,
        "The typed text. Use bind:inputValue to keep it in sync with your state.",
      ],
      [
        "filter",
        ["(item, query) => boolean", "null"],
        null,
        "Your own match rule. Pass null to turn filtering off, for example when the server filters.",
      ],
    ] as Row[],
    input: [
      [
        "class",
        ["string"],
        null,
        "Goes on the outer box, not the text field, so use it to set the width.",
      ],
      [
        "bind:ref",
        ["HTMLInputElement", "null"],
        "null",
        "The text field element.",
      ],
      [
        "...rest",
        ["input attributes"],
        null,
        "placeholder, aria-label, aria-invalid and other input attributes go to the text field.",
      ],
    ] as Row[],
    anchor: [
      "anchor",
      ["{ current: Element | null }", "Element"],
      null,
      "What the list lines up with. Pass the anchor from useComboboxAnchor when you use chips.",
    ] as Row,
    list: [
      "children",
      ["Snippet<[item, index]>"],
      null,
      "A snippet that renders one ComboboxItem per matching item.",
    ] as Row,
    value: [
      "children",
      ["Snippet<[value]>"],
      null,
      "Renders the current value. With multiple, loop over the array with {#each} to render chips.",
    ] as Row,
  },
  swiftui: {
    installNote:
      "A view, StylebaseCombobox. The field has the Stylebase look; the list opens in a system sheet with a search field, in the Stylebase Swift package. Add the package once, see Installation, then import Stylebase. Requires iOS 17.",
    usageText:
      "Bind selection to a String? for one value, or to a [String] for several, kept in the order they were picked and shown as chips. Tapping the field opens a sheet with a search field and the options, under a heading per group; typing keeps the options whose label contains the text, ignoring case and accents. With one value a pick closes the sheet; with several, rows toggle and Done closes it. Disable it with .disabled(true).",
    usage: swiftUsageCode,
    api: [
      {
        title: "StylebaseCombobox",
        rows: [
          [
            "label",
            ["String?"],
            "nil",
            "The first, unnamed argument: shown above the field",
          ],
          [
            "selection",
            ["Binding<String?>", "Binding<[String]>"],
            null,
            "The chosen value; nil shows the placeholder. An array picks several, in the order picked, as chips",
          ],
          ["options", ["[Option]"], null, "The list to pick from"],
          [
            "placeholder",
            ["String"],
            '"Search…"',
            'Shown while nothing is chosen; "Add" by default with several',
          ],
          ["hint", ["String?"], "nil", "A quiet line under the field"],
          [
            "error",
            ["String?"],
            "nil",
            "Marks the field invalid and shows this in place of the hint",
          ],
          ["optional", ["Bool"], "false", '"Optional" next to the label'],
          [
            "clearable",
            ["Bool"],
            "false",
            "An × that clears the value; one value only",
          ],
          [
            "emptyText",
            ["String"],
            '"No results"',
            "Shown in the sheet when nothing matches",
          ],
          [
            "accessibilityLabel",
            ["String?"],
            "nil",
            "Names the field for VoiceOver when there's no label",
          ],
        ],
      },
      {
        title: "StylebaseCombobox.Option",
        rows: [
          ["value", ["String"], null, "What selection holds when it's picked"],
          ["label", ["String"], null, "The text shown and searched"],
          [
            "group",
            ["String?"],
            "nil",
            "Options in a row with the same group share one heading",
          ],
          ["disabled", ["Bool"], "false", "Shows dimmed and can't be picked"],
        ],
      },
    ],
    accessibility: [
      "The field is one button named by its label (or accessibilityLabel); it reads the chosen label, or the chosen labels with several, then the hint or error, and says it opens a list to search",
      "The sheet is a system list, so VoiceOver reads the search field, the group headings and each option, with the chosen ones as selected",
      'The clear × is a button labelled "Clear" and each chip\'s × "Remove <label>", each with a 44 by 44pt touch area',
    ],
    motion: [
      "The sheet slides up and away as every iOS sheet does",
      "Chips fade and scale in and out as they are added or removed; the hint or error eases in",
      "With Reduce Motion everything switches instantly",
    ],
    responsive: [
      "Fills its container; chips wrap onto new lines, so the field grows taller",
      "The sheet opens at half height and drags to full height",
      "Text and icons grow with Dynamic Type; follows the system light or dark mode",
    ],
  },
  compose: {
    installNote:
      "A composable, Combobox, in the Stylebase module, built on Compose foundation, not Material. Add it with dev.stylebase:stylebase from Maven Central, or copy its files by hand; see Installation. Requires minSdk 24.",
    usageText:
      "Pass value and onChange for one value, or values and onChange for several, kept in the order they were picked and shown as chips. The field is editable: typing filters a list in a popup under it to the options whose label contains the text, ignoring case and accents, and groups with no match disappear. With one value a pick closes the list; with several, a pick adds a chip and keeps the list open, and Backspace in the empty input removes the last chip. Back closes the list.",
    usage: composeUsageCode,
    api: [
      {
        title: "Combobox",
        rows: [
          ["options", ["List<ComboboxOption>"], null, "The list to pick from"],
          [
            "value / values",
            ["String?", "List<String>"],
            null,
            "The chosen value; null shows the placeholder. A list picks several, in the order picked, as chips",
          ],
          [
            "onChange",
            ["(String?) -> Unit", "(List<String>) -> Unit"],
            null,
            "Called with the new value, or the new list, when the user picks, removes or clears",
          ],
          ["modifier", ["Modifier"], "Modifier", "Applied to the whole field"],
          ["label", ["String?"], "null", "Shown above the field"],
          [
            "placeholder",
            ["String"],
            '"Search…"',
            'Shown while the input is empty; "Add" by default with several',
          ],
          ["hint", ["String?"], "null", "A quiet line under the field"],
          [
            "error",
            ["String?"],
            "null",
            "Marks the field invalid and shows this in place of the hint",
          ],
          ["optional", ["Boolean"], "false", '"Optional" next to the label'],
          [
            "clearable",
            ["Boolean"],
            "false",
            "An × that clears the value; one value only",
          ],
          [
            "emptyText",
            ["String"],
            '"No results"',
            "Shown in the list when nothing matches",
          ],
          [
            "enabled",
            ["Boolean"],
            "true",
            "false dims the field and stops it opening",
          ],
          [
            "accessibilityLabel",
            ["String?"],
            "null",
            "Names the field for TalkBack; wins over the label",
          ],
        ],
      },
      {
        title: "ComboboxOption",
        rows: [
          ["value", ["String"], null, "What onChange gets when it's picked"],
          ["label", ["String"], null, "The text shown and searched"],
          [
            "group",
            ["String?"],
            "null",
            "Options in a row with the same group share one heading",
          ],
          [
            "disabled",
            ["Boolean"],
            "false",
            "Shows dimmed and can't be picked",
          ],
        ],
      },
    ],
    accessibility: [
      "The field is an edit box named by its label (or accessibilityLabel), with its expanded or collapsed state and its error",
      "Options are selectable, with their selected state; group labels are headings",
      'The clear × is a button named "Clear" and each chip\'s × "Remove <label>"; the input, the options and every × have 48dp touch areas',
    ],
    motion: [
      "The list fades in and grows from 95%, moving 4dp away from the field, and plays in reverse on close; the chevron turns half a circle",
      "Animations follow the system animation speed setting",
    ],
    responsive: [
      "Fills its container; chips wrap onto new lines, so the field grows taller",
      "The list is as wide as the field and at most 288dp tall; it opens under the field, or above it when there is no room below, keeping clear of the keyboard",
      "Text grows with the font scale; mirrors in RTL; follows the system light or dark mode through StylebaseTheme",
    ],
  },
}

export default function ComboboxPage() {
  // SwiftUI and Compose show their snapshot images and their own docs; the web frameworks the live demo and parts
  const framework = useItemFramework("combobox")
  const file = exampleFile(framework)
  return (
    <article>
      <ComponentHeader item="combobox" />

      <Preview
        item="combobox"
        code={
          isNative(framework) ? docs[framework].usage : docs[framework].preview
        }
      >
        <PreviewGroup label="Single">
          <SingleCombobox showClear />
          <SingleCombobox defaultValue="Astro" />
        </PreviewGroup>
        <PreviewGroup label="Multiple with chips">
          <MultipleCombobox />
        </PreviewGroup>
        <PreviewGroup label="Disabled">
          <SingleCombobox defaultValue="Vite" disabled />
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To pick from a long list, where typing a few letters is faster than scrolling.",
            "To pick several values from a fixed list, shown as chips.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For a short list that fits on screen, use a Select.",
            "The value must come from the list. For free-form entries, use a Tag Input or an Input.",
          ]}
        />
      </DocSection>

      {isNative(framework) ? (
        <NativeSections doc={docs[framework]} file={file} />
      ) : (
        <WebSections doc={docs[framework]} file={file} />
      )}

      <DocSection title="Related">
        <Related items={["select", "tag-input"]} />
      </DocSection>
    </article>
  )
}

/** Installation to Responsive behavior on the web */
function WebSections({ doc, file }: { doc: Doc; file: string }) {
  return (
    <>
      <DocSection title="Installation">
        <DocText>
          Add Combobox with the {doc.cli} CLI, after the setup steps in
          Installation. {doc.installNote}
        </DocText>
        <Install
          item="combobox"
          source={source}
          dependencies={["@ui-sdk/react", "@ui-sdk/core", "cn", "lucide-react"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <DocText>{doc.usageText}</DocText>
        <CodeFile code={doc.usage} file={file} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Multiple with chips</DocH3>
        <DocText>{doc.multipleText}</DocText>
        <CodeFile code={doc.multiple} file={file} />
        <div className="pt-3" />
        <DocH3>Object items</DocH3>
        <DocText>
          {doc.objectsText ??
            "Items shaped like { value, label } need no extra setup. The input shows the label and filters on it."}
        </DocText>
        <CodeFile code={doc.objects} file={file} />
        <div className="pt-3" />
        <DocH3>Clear button without the chevron</DocH3>
        <CodeFile code={doc.clear} file={file} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Combobox</DocH3>
        <PropsTable
          rows={
            doc.rootRows ?? [
              [
                "items",
                ["any[]"],
                null,
                "The full list. The combobox filters it as the user types and passes the matches to ComboboxList.",
              ],
              [
                "defaultValue",
                ["Value", "Value[]", "null"],
                null,
                "The value at first render, when you don't control it. Use an array with multiple.",
              ],
              doc.root![0],
              doc.root![1],
              [
                "multiple",
                ["boolean"],
                "false",
                "Lets the user pick more than one item.",
              ],
              doc.root![2],
              doc.root![3],
              [
                "autoHighlight",
                ["boolean"],
                "false",
                "Highlights the first match while the user types, so Enter picks it.",
              ],
              ["disabled", ["boolean"], "false", "Blocks all interaction."],
              [
                "name",
                ["string"],
                null,
                "The field name used when the form is sent.",
              ],
            ]
          }
        />
        <div className="pt-3" />
        <DocH3>ComboboxInput</DocH3>
        <PropsTable
          rows={[
            [
              "showTrigger",
              ["boolean"],
              "true",
              "Shows the chevron button that opens the list.",
            ],
            [
              "showClear",
              ["boolean"],
              "false",
              'Shows an × button, labeled "Clear", that clears the value.',
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Dims the field and blocks the input and both buttons.",
            ],
            ...doc.input,
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxContent</DocH3>
        <PropsTable
          rows={[
            ...(doc.anchor ? [doc.anchor] : []),
            [
              "side",
              doc.side ?? [
                '"top"',
                '"bottom"',
                '"left"',
                '"right"',
                '"inline-start"',
                '"inline-end"',
              ],
              '"bottom"',
              "Which side the list opens on. It flips when there is no room.",
            ],
            [
              "align",
              ['"start"', '"center"', '"end"'],
              '"start"',
              "How the list lines up with the input.",
            ],
            [
              "sideOffset",
              ["number"],
              "6",
              "Gap between the input and the list, in pixels.",
            ],
            [
              "alignOffset",
              ["number"],
              "0",
              "Shift along the input edge, in pixels.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxList</DocH3>
        <PropsTable rows={[doc.list]} />
        <div className="pt-3" />
        <DocH3>ComboboxItem</DocH3>
        <PropsTable
          rows={[
            [
              "value",
              ["any"],
              null,
              "The value this item stands for. Pass the item itself.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Grays the item out so it can't be picked.",
            ],
            ...(doc.itemRows ?? []),
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxValue</DocH3>
        <PropsTable rows={[doc.value]} />
        <div className="pt-3" />
        <DocH3>ComboboxChip</DocH3>
        <PropsTable
          rows={[
            [
              "showRemove",
              ["boolean"],
              "true",
              doc.chipText ??
                'Shows the × button that removes the chip. When the chip\'s children are text, the button is labeled "Remove" plus that text; otherwise just "Remove".',
            ],
          ]}
        />
        <DocText>{doc.partsText}</DocText>
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [
              ["ArrowDown", "ArrowUp"],
              "Opens the list, or moves the highlight",
            ],
            [["Enter"], "Picks the highlighted item"],
            [
              ["Esc"],
              "Closes the list. If the list is already closed, clears the value",
            ],
            [["Backspace"], "In an empty chips input, removes the last chip"],
            [
              ["ArrowLeft"],
              "At the start of the chips input, moves focus to the last chip",
            ],
            [["Backspace", "Delete"], "On a focused chip, removes it"],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "The input has the combobox role. Focus stays in the input, and the highlighted item is announced as the active option.",
            "Every combobox needs a name: a FieldLabel inside a Field, or an aria-label on ComboboxInput or ComboboxChipsInput.",
            'The clear button is labeled "Clear" and each chip\'s × button "Remove" plus the chip\'s text. Neither is in the tab order, so keyboard users clear with Esc and remove chips with Backspace.',
            "The chosen item has a check mark and medium weight, so it doesn't rely on color.",
            "aria-invalid on the input adds a red edge to the whole box.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The list fades in and grows from 95% over 150ms, moving 4px away from the input. It plays in reverse on close.",
            "The chevron turns upside down while the list is open.",
            "The box edge firms up on hover and focus with a short fade.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The input fills its container. Set a max width with className.",
            "The list matches the width of the input or the chips box, and stops at 288px tall or the space left on screen, whichever is smaller.",
            "Chips wrap onto new lines, so the box grows taller instead of scrolling sideways.",
            "On touch screens, the input grows to 38px tall, chips to 32px with a 26px × and more room between them, and items to 48px tall with 15px text. The input text goes to 16px so phones don't zoom in.",
          ]}
        />
      </DocSection>
    </>
  )
}

/** Installation to Responsive behavior on iOS and Android: no web parts, keys, filter, object items or form name */
function NativeSections({ doc, file }: { doc: NativeDoc; file: string }) {
  return (
    <>
      <DocSection title="Installation">
        <DocText>{doc.installNote}</DocText>
        <Install item="combobox" source={source} dependencies={[]} />
      </DocSection>

      <DocSection title="Usage">
        <DocText>{doc.usageText}</DocText>
        <CodeFile code={doc.usage} file={file} />
      </DocSection>

      <DocSection title="API reference">
        {doc.api.map(({ title, rows }, index) => (
          <Fragment key={title}>
            {index > 0 && <div className="pt-3" />}
            <DocH3>{title}</DocH3>
            <PropsTable
              head={["Parameter", "Type", "Default", "Description"]}
              rows={rows}
            />
          </Fragment>
        ))}
      </DocSection>

      <DocSection title="Accessibility">
        <DocList items={doc.accessibility} />
      </DocSection>

      <DocSection title="Motion">
        <DocList items={doc.motion} />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList items={doc.responsive} />
      </DocSection>
    </>
  )
}
