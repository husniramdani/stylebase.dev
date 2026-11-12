import source from "../../registry/stylebase/ui/input.tsx?raw"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../registry/stylebase/ui/field"
import { Input } from "../../registry/stylebase/ui/input"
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

const previewCode = `import { Input } from "@/components/ui/input"

export function InputDemo() {
  return (
    <div className="flex w-72 flex-col gap-2.5">
      <Input size="sm" placeholder="Small, 28px" />
      <Input placeholder="Default, 32px" />
      <Input size="lg" placeholder="Large, 36px" />
      <Input defaultValue="Read only" readOnly />
      <Input placeholder="Disabled" disabled />
      <Input defaultValue="ada@" aria-invalid />
    </div>
  )
}
`

const usageCode = `import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function NameInput() {
  return (
    <Field name="name">
      <FieldLabel>Name</FieldLabel>
      <Input placeholder="Ada Lovelace" />
      <FieldDescription>Shown on your profile.</FieldDescription>
    </Field>
  )
}
`

const controlledCode = `import * as React from "react"

import { Input } from "@/components/ui/input"

export function ProjectSearch() {
  const [query, setQuery] = React.useState("")
  return (
    <Input
      type="search"
      aria-label="Search projects"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
    />
  )
}
`

const sizesCode = `<Input size="sm" placeholder="Filter" />
<Input placeholder="Email" type="email" />
<Input size="lg" placeholder="Project name" />
`

const fileCode = `<Field>
  <FieldLabel>Avatar</FieldLabel>
  <Input type="file" accept="image/*" />
</Field>
`

export default function InputPage() {
  return (
    <article>
      <ComponentHeader item="input" />

      <Preview code={previewCode}>
        <PreviewGroup label="With a field">
          <Field className="w-72">
            <FieldLabel>Name</FieldLabel>
            <Input placeholder="Ada Lovelace" />
            <FieldDescription>Shown on your profile.</FieldDescription>
          </Field>
        </PreviewGroup>
        <PreviewGroup label="Sizes">
          <div className="flex w-72 flex-col gap-2.5">
            <Input size="sm" placeholder="Small, 28px" />
            <Input placeholder="Default, 32px" />
            <Input size="lg" placeholder="Large, 36px" />
          </div>
        </PreviewGroup>
        <PreviewGroup label="States">
          <div className="flex w-72 flex-col gap-2.5">
            <Input defaultValue="Read only" readOnly />
            <Input placeholder="Disabled" disabled />
            <Input defaultValue="ada@" aria-invalid />
          </div>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "For short, single-line text: a name, an email, a URL, a number or a search term.",
            "Wrap it in a Field when it needs a visible label, a hint or an error message.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For text that can run over one line, such as a comment or a bio. Use a Textarea.",
            "To pick from a fixed list of options. Use a Select or a Combobox.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Input with the shadcn CLI, after the setup steps in Installation.
        </DocText>
        <Install
          item="input"
          source={source}
          dependencies={["@base-ui/react", "cn", "class-variance-authority"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Controlled</DocH3>
        <CodeFile code={controlledCode} />
        <div className="pt-3" />
        <DocH3>Sizes</DocH3>
        <CodeFile code={sizesCode} />
        <div className="pt-3" />
        <DocH3>File picker</DocH3>
        <CodeFile code={fileCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Input</DocH3>
        <PropsTable
          rows={[
            [
              "size",
              ['"sm"', '"default"', '"lg"'],
              '"default"',
              "28, 32 or 36px tall. The large size also uses 14px text.",
            ],
            [
              "value",
              ["string", "number", "string[]"],
              null,
              "The current text. Use it with onChange to control the input.",
            ],
            [
              "defaultValue",
              ["string", "number", "string[]"],
              null,
              "The starting text when you don't control the input.",
            ],
            [
              "readOnly",
              ["boolean"],
              "false",
              "Keeps the text selectable but not editable, on a gray surface.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks input and fades the control. Inside a Field, the field's disabled wins.",
            ],
            [
              "aria-invalid",
              ["boolean"],
              null,
              "Shows a red edge. Inside a Field, it is set for you when the field is invalid.",
            ],
            [
              "onValueChange",
              ["(value: string) => void"],
              null,
              "Called with the new text on every change. An easier alternative to onChange.",
            ],
            [
              "render",
              ["ReactElement", "function"],
              null,
              "Renders another element with the input's styles and behavior.",
            ],
            [
              "...props",
              ["input attributes"],
              null,
              "Anything a native input accepts except the HTML size: type, name, placeholder, onChange and className.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [["Tab"], "Moves focus into the input"],
            [["Shift+Tab"], "Moves focus to the previous control"],
            [["Enter"], "Submits the form the input is in"],
          ]}
        />
        <DocText>
          All other keys work as in a native input, because it is one.
        </DocText>
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "Renders a native <input>, so typing, selection, autofill and form submission work as usual.",
            "Every input needs a label. Use FieldLabel inside a Field, or an aria-label when there is no visible label.",
            "Focus firms up the edge to a 1px ring, for keyboard and pointer alike.",
            "aria-invalid adds a red edge. Pair it with an error message, so color is not the only signal.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The edge and background fade on hover and focus instead of switching instantly.",
            "Nothing moves or scales, so typing always stays steady.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The input fills the width of its container. Set a width on the wrapper, not on the input.",
            "On touch screens the text grows to 16px, so phones don't zoom in on focus.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["field", "textarea"]} />
      </DocSection>
    </article>
  )
}
