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
  Install,
  KeyTable,
  Preview,
  PreviewGroup,
  PropsTable,
  Related,
} from "@/components/component-doc"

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
              <ComboboxChip key={value}>{value}</ComboboxChip>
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
        values.map((value) => <ComboboxChip key={value}>{value}</ComboboxChip>)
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

export default function ComboboxPage() {
  return (
    <article>
      <ComponentHeader item="combobox" />

      <Preview item="combobox" code={previewCode}>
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

      <DocSection title="Installation">
        <DocText>
          Add Combobox with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install
          item="combobox"
          source={source}
          dependencies={["@base-ui/react", "cn", "lucide-react"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <DocText>
          Pass the list to items. ComboboxList takes a function and calls it for
          each item that matches what the user typed.
        </DocText>
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Multiple with chips</DocH3>
        <DocText>
          With multiple, the value is an array. Use ComboboxChips in place of
          ComboboxInput, and pass its ref to ComboboxContent as the anchor so
          the list opens under the whole box.
        </DocText>
        <CodeFile code={multipleCode} />
        <div className="pt-3" />
        <DocH3>Object items</DocH3>
        <DocText>
          Items shaped like {"{ value, label }"} need no extra setup. The input
          shows the label and filters on it.
        </DocText>
        <CodeFile code={objectsCode} />
        <div className="pt-3" />
        <DocH3>Clear button without the chevron</DocH3>
        <CodeFile code={clearCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Combobox</DocH3>
        <PropsTable
          rows={[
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
              "multiple",
              ["boolean"],
              "false",
              "Lets the user pick more than one item.",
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
          ]}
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
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxContent</DocH3>
        <PropsTable
          rows={[
            [
              "anchor",
              ["RefObject", "Element"],
              null,
              "What the list lines up with. Pass the ref from useComboboxAnchor when you use chips.",
            ],
            [
              "side",
              [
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
        <PropsTable
          rows={[
            [
              "children",
              ["(item, index) => ReactNode", "ReactNode"],
              null,
              "A function that renders one ComboboxItem per matching item.",
            ],
          ]}
        />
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
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxValue</DocH3>
        <PropsTable
          rows={[
            [
              "children",
              ["(value) => ReactNode", "ReactNode"],
              null,
              "Renders the current value. With multiple, map the array to chips.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>ComboboxChip</DocH3>
        <PropsTable
          rows={[
            [
              "showRemove",
              ["boolean"],
              "true",
              'Shows the × button that removes the chip. When the chip\'s children are text, the button is labeled "Remove" plus that text; otherwise just "Remove".',
            ],
          ]}
        />
        <DocText>
          ComboboxChips takes a ref and standard attributes. ComboboxChipsInput
          takes input attributes such as placeholder. ComboboxEmpty shows its
          text only when nothing matches. useComboboxAnchor returns a ref for
          ComboboxChips.
        </DocText>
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
            "On touch screens, items grow to 40px tall and text to 15px. The input text goes to 16px so phones don't zoom in.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["select", "tag-input"]} />
      </DocSection>
    </article>
  )
}
