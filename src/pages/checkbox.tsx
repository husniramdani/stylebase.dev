import * as React from "react"

import source from "../../registry/stylebase/ui/checkbox.tsx?raw"
import { Checkbox } from "../../registry/stylebase/ui/checkbox"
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

const previewCode = `import { Checkbox } from "@/components/ui/checkbox"

export function CheckboxDemo() {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2.5">
        <Checkbox /> Unchecked
      </label>
      <label className="flex items-center gap-2.5">
        <Checkbox defaultChecked /> Checked
      </label>
      <label className="flex items-center gap-2.5">
        <Checkbox indeterminate /> Indeterminate
      </label>
      <label className="flex items-center gap-2.5">
        <Checkbox disabled /> Disabled
      </label>
      <label className="flex items-center gap-2.5">
        <Checkbox aria-invalid /> Accept the terms
      </label>
    </div>
  )
}
`

const usageCode = `import { Checkbox } from "@/components/ui/checkbox"

export function TermsCheckbox() {
  return (
    <label className="flex items-center gap-2.5">
      <Checkbox name="terms" required />
      I accept the terms
    </label>
  )
}
`

const controlledCode = `import * as React from "react"

import { Checkbox } from "@/components/ui/checkbox"

export function EmailOptIn() {
  const [checked, setChecked] = React.useState(false)

  return (
    <label className="flex items-center gap-2.5">
      <Checkbox checked={checked} onCheckedChange={setChecked} />
      Send me product news
    </label>
  )
}
`

const selectAllCode = `import * as React from "react"

import { Checkbox } from "@/components/ui/checkbox"

const files = ["invoice.pdf", "photo.png", "notes.txt"]

export function SelectAll() {
  const [selected, setSelected] = React.useState<string[]>(["photo.png"])
  const all = selected.length === files.length
  const some = selected.length > 0 && !all

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2.5 font-medium">
        <Checkbox
          checked={all}
          indeterminate={some}
          onCheckedChange={(checked) => setSelected(checked ? files : [])}
        />
        Select all
      </label>
      {files.map((file) => (
        <label key={file} className="flex items-center gap-2.5 pl-6">
          <Checkbox
            checked={selected.includes(file)}
            onCheckedChange={(checked) =>
              setSelected((current) =>
                checked
                  ? [...current, file]
                  : current.filter((item) => item !== file)
              )
            }
          />
          {file}
        </label>
      ))}
    </div>
  )
}
`

const fieldCode = `import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"

export function MarketingField() {
  return (
    <Field>
      <FieldLabel className="items-center">
        <Checkbox name="marketing" value="yes" uncheckedValue="no" />
        Marketing emails
      </FieldLabel>
      <FieldDescription>About one email a month.</FieldDescription>
    </Field>
  )
}
`

const files = ["invoice.pdf", "photo.png", "notes.txt"]

function SelectAllDemo() {
  const [selected, setSelected] = React.useState<string[]>(["photo.png"])
  const all = selected.length === files.length
  const some = selected.length > 0 && !all

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2.5 font-medium">
        <Checkbox
          checked={all}
          indeterminate={some}
          onCheckedChange={(checked) => setSelected(checked ? files : [])}
        />
        Select all
      </label>
      {files.map((file) => (
        <label key={file} className="flex items-center gap-2.5 pl-6">
          <Checkbox
            checked={selected.includes(file)}
            onCheckedChange={(checked) =>
              setSelected((current) =>
                checked
                  ? [...current, file]
                  : current.filter((item) => item !== file)
              )
            }
          />
          {file}
        </label>
      ))}
    </div>
  )
}

export default function CheckboxPage() {
  return (
    <article>
      <ComponentHeader item="checkbox" />

      <Preview code={previewCode}>
        <PreviewGroup label="States">
          <label className="flex items-center gap-2.5">
            <Checkbox /> Unchecked
          </label>
          <label className="flex items-center gap-2.5">
            <Checkbox defaultChecked /> Checked
          </label>
          <label className="flex items-center gap-2.5">
            <Checkbox indeterminate /> Indeterminate
          </label>
          <label className="flex items-center gap-2.5">
            <Checkbox disabled /> Disabled
          </label>
        </PreviewGroup>
        <PreviewGroup label="Select all">
          <SelectAllDemo />
        </PreviewGroup>
        <PreviewGroup label="Invalid">
          <label className="flex items-center gap-2.5">
            <Checkbox aria-invalid /> Accept the terms
          </label>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To pick any number of items from a list, including none.",
            "To accept a single statement before a form is sent, such as the terms of service.",
            "To select a group at once: a parent box shows the indeterminate dash when only some items are checked.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "To turn a setting on or off right away, use a Switch. A checkbox suits choices that are saved with a form.",
            "To pick exactly one of a few options, use a Segmented Control. For a longer list, use a Select.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Checkbox with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install
          item="checkbox"
          source={source}
          dependencies={["@base-ui/react", "cn", "lucide-react"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Controlled</DocH3>
        <CodeFile code={controlledCode} />
        <div className="pt-3" />
        <DocH3>Select all</DocH3>
        <CodeFile code={selectAllCode} />
        <div className="pt-3" />
        <DocH3>With Field</DocH3>
        <CodeFile code={fieldCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Checkbox</DocH3>
        <PropsTable
          rows={[
            [
              "checked",
              ["boolean"],
              null,
              "The checked state when you control it. Pair it with onCheckedChange.",
            ],
            [
              "defaultChecked",
              ["boolean"],
              "false",
              "The first checked state when the checkbox manages its own state.",
            ],
            [
              "onCheckedChange",
              ["(checked: boolean, eventDetails) => void"],
              null,
              "Called when the user checks or unchecks the box.",
            ],
            [
              "indeterminate",
              ["boolean"],
              "false",
              "Shows a dash instead of a check and sets aria-checked to mixed. You set it; a click does not clear it.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks interaction and fades the box to 50% opacity.",
            ],
            [
              "readOnly",
              ["boolean"],
              "false",
              "Keeps the current state. The box can still get focus.",
            ],
            [
              "required",
              ["boolean"],
              "false",
              "The box must be checked before the form can be sent.",
            ],
            ["name", ["string"], null, "The field name sent with the form."],
            [
              "value",
              ["string"],
              '"on"',
              "The value sent with the form when the box is checked.",
            ],
            [
              "uncheckedValue",
              ["string"],
              null,
              "The value sent when the box is unchecked. Without it, nothing is sent.",
            ],
            [
              "...props",
              ["span attributes"],
              null,
              "Anything the root <span> accepts: id, className, aria-label and aria-invalid.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [["Space"], "Checks or unchecks the focused box"],
            [
              ["Enter"],
              "Submits the form the box is in. It does not change the box",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            'Renders a <span role="checkbox"> with aria-checked set to true, false or mixed. A hidden native input next to it carries the form value.',
            "Give every box a name: wrap it in a <label>, put it inside a FieldLabel, or add an aria-label.",
            "Keyboard focus shows a 2px outline in the ring color, 2px away from the box. Pointer clicks don't show it.",
            "aria-invalid turns the edge red. readOnly and required set aria-readonly and aria-required.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "Pressing scales the box to 90%, so a click feels physical. A disabled box doesn't move.",
            "The fill and edge fade over 150ms when the state changes. The check mark itself appears at once.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The box is 16px on every screen. An invisible layer adds 8px on each side, so the hit area is 32 by 32px.",
            "Wrap the box and its text in one <label> so the whole row is a tap target on touch screens.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["switch", "field"]} />
      </DocSection>
    </article>
  )
}
