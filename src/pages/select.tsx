import source from "../../registry/stylebase/ui/select.tsx?raw"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "../../registry/stylebase/ui/select"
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

const roles = [
  { label: "Viewer", value: "viewer" },
  { label: "Editor", value: "editor" },
  { label: "Admin", value: "admin" },
]

const timezones = {
  london: "London",
  paris: "Paris",
  berlin: "Berlin",
  "new-york": "New York",
  chicago: "Chicago",
}

function RoleSelect({
  size,
  placeholder,
  disabled,
}: {
  size?: "sm" | "default" | "lg"
  placeholder?: string
  disabled?: boolean
}) {
  return (
    <Select
      items={roles}
      defaultValue={placeholder ? undefined : "editor"}
      disabled={disabled}
    >
      <SelectTrigger size={size} aria-label="Role" className="w-44">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function TimezoneSelect() {
  return (
    <Select items={timezones} defaultValue="paris">
      <SelectTrigger aria-label="Timezone" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Europe</SelectLabel>
          <SelectItem value="london">London</SelectItem>
          <SelectItem value="paris">Paris</SelectItem>
          <SelectItem value="berlin">Berlin</SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>America</SelectLabel>
          <SelectItem value="new-york">New York</SelectItem>
          <SelectItem value="chicago">Chicago</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function MultipleSelect() {
  return (
    <Select items={roles} multiple defaultValue={["viewer", "editor"]}>
      <SelectTrigger aria-label="Roles" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

const previewCode = `import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const roles = [
  { label: "Viewer", value: "viewer" },
  { label: "Editor", value: "editor" },
  { label: "Admin", value: "admin" },
]

export function SelectDemo() {
  return (
    <Select items={roles} defaultValue="editor">
      <SelectTrigger aria-label="Role" className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {roles.map((role) => (
          <SelectItem key={role.value} value={role.value}>
            {role.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
`

const usageCode = `import * as React from "react"

import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const roles = [
  { label: "Viewer", value: "viewer" },
  { label: "Editor", value: "editor" },
  { label: "Admin", value: "admin" },
]

export function RoleField() {
  const [role, setRole] = React.useState<string | null>("editor")

  return (
    <Field>
      <FieldLabel>Role</FieldLabel>
      <Select items={roles} value={role} onValueChange={setRole}>
        <SelectTrigger className="w-48">
          <SelectValue placeholder="Choose a role" />
        </SelectTrigger>
        <SelectContent>
          {roles.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
`

const groupsCode = `<Select items={timezones} defaultValue="paris">
  <SelectTrigger aria-label="Timezone" className="w-44">
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      <SelectLabel>Europe</SelectLabel>
      <SelectItem value="london">London</SelectItem>
      <SelectItem value="paris">Paris</SelectItem>
    </SelectGroup>
    <SelectSeparator />
    <SelectGroup>
      <SelectLabel>America</SelectLabel>
      <SelectItem value="new-york">New York</SelectItem>
      <SelectItem value="chicago">Chicago</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>
`

const multipleCode = `<Select items={roles} multiple defaultValue={["viewer", "editor"]}>
  <SelectTrigger aria-label="Roles" className="w-44">
    <SelectValue placeholder="Choose roles" />
  </SelectTrigger>
  <SelectContent>
    {roles.map((role) => (
      <SelectItem key={role.value} value={role.value}>
        {role.label}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
`

const sizesCode = `<Select items={roles} defaultValue="editor">
  <SelectTrigger size="sm" aria-label="Role" className="w-40">
    <SelectValue />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="viewer">Viewer</SelectItem>
    <SelectItem value="editor">Editor</SelectItem>
    <SelectItem value="admin" disabled>
      Admin
    </SelectItem>
  </SelectContent>
</Select>
`

export default function SelectPage() {
  return (
    <article>
      <ComponentHeader item="select" />

      <Preview code={previewCode}>
        <PreviewGroup label="Value and placeholder">
          <RoleSelect />
          <RoleSelect placeholder="Choose a role" />
        </PreviewGroup>
        <PreviewGroup label="Sizes">
          <RoleSelect size="sm" />
          <RoleSelect />
          <RoleSelect size="lg" />
        </PreviewGroup>
        <PreviewGroup label="Groups, multiple and disabled">
          <TimezoneSelect />
          <MultipleSelect />
          <RoleSelect disabled />
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To pick one value from a short, known list, such as a role, a status or a country.",
            "When space is tight and the options don't need to stay on screen.",
            "To pick a few values from a short list, with the multiple prop.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For long lists that people want to search, use a Combobox.",
            "For two to four options that should stay visible, use a Segmented Control.",
            "For free text, use an Input. For free-form tags, use a Tag Input.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Select with the shadcn CLI, after the setup steps in Installation.
        </DocText>
        <Install
          item="select"
          source={source}
          dependencies={["@base-ui/react", "cn", "lucide-react"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <DocText>
          Pass the list to items so the trigger shows the label of the chosen
          option, not its raw value. Put the select in a Field to give it a
          visible label.
        </DocText>
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Groups</DocH3>
        <DocText>
          Wrap related options in SelectGroup with a SelectLabel, and split
          groups with SelectSeparator.
        </DocText>
        <CodeFile code={groupsCode} />
        <div className="pt-3" />
        <DocH3>Multiple selection</DocH3>
        <DocText>
          With multiple, the value is an array. Picking an option toggles it and
          keeps the list open. The trigger shows the chosen labels, separated by
          commas.
        </DocText>
        <CodeFile code={multipleCode} />
        <div className="pt-3" />
        <DocH3>Small size and a disabled option</DocH3>
        <CodeFile code={sizesCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Select</DocH3>
        <PropsTable
          rows={[
            [
              "items",
              ["{ label, value }[]", "Record<string, ReactNode>"],
              null,
              "The options and their labels. SelectValue uses it to show the label of the chosen value.",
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
              "Runs when the user picks an option.",
            ],
            [
              "multiple",
              ["boolean"],
              "false",
              "Lets the user pick more than one option.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks all interaction and dims the trigger.",
            ],
            [
              "required",
              ["boolean"],
              "false",
              "The form can't be sent until the user picks a value.",
            ],
            [
              "name",
              ["string"],
              null,
              "The field name used when the form is sent.",
            ],
            [
              "open",
              ["boolean"],
              null,
              "Whether the list is open, when you control it. Pair it with onOpenChange.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>SelectTrigger</DocH3>
        <PropsTable
          rows={[
            [
              "size",
              ['"sm"', '"default"', '"lg"'],
              '"default"',
              "28, 32 or 36px tall.",
            ],
            [
              "...props",
              ["button attributes"],
              null,
              "Anything a native button accepts: aria-label, aria-invalid and className. The width fits the content, so set one with className.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>SelectValue</DocH3>
        <PropsTable
          rows={[
            [
              "placeholder",
              ["ReactNode"],
              null,
              "Shown in a lighter color while nothing is chosen.",
            ],
            [
              "children",
              ["ReactNode", "(value) => ReactNode"],
              null,
              "Replaces the default label. A function gets the current value.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>SelectContent</DocH3>
        <PropsTable
          rows={[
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
              "Which side of the trigger the list opens on. It flips when there is no room.",
            ],
            [
              "align",
              ['"start"', '"center"', '"end"'],
              '"start"',
              "How the list lines up with the trigger.",
            ],
            [
              "sideOffset",
              ["number"],
              "6",
              "Gap between the trigger and the list, in pixels.",
            ],
            [
              "alignOffset",
              ["number"],
              "0",
              "Shift along the trigger edge, in pixels.",
            ],
            [
              "alignItemWithTrigger",
              ["boolean"],
              "false",
              "Opens the list over the trigger with the chosen option on top of it. This turns off the open animation.",
            ],
          ]}
        />
        <div className="pt-3" />
        <DocH3>SelectItem</DocH3>
        <PropsTable
          rows={[
            ["value", ["any"], "null", "The value this option stands for."],
            [
              "disabled",
              ["boolean"],
              "false",
              "Grays the option out so it can't be picked.",
            ],
            [
              "label",
              ["string"],
              null,
              "The text matched by type-to-find. Defaults to the option's text.",
            ],
          ]}
        />
        <DocText>
          SelectGroup, SelectLabel and SelectSeparator take only standard
          attributes such as className.
        </DocText>
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [
              ["Enter", "Space"],
              "Opens the list, or picks the highlighted option",
            ],
            [
              ["ArrowDown", "ArrowUp"],
              "Opens the list, or moves the highlight",
            ],
            [["Home", "End"], "Moves to the first or last option"],
            [
              ["A–Z"],
              "Jumps to the option that starts with the typed letters. On a closed single select, it picks that option",
            ],
            [["Esc"], "Closes the list without a change"],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "The trigger is a native <button>. The list is a listbox, and each option reports whether it is selected.",
            "Every select needs a name: a FieldLabel inside a Field, or an aria-label on SelectTrigger.",
            "The chosen option has a check mark and medium weight, so it doesn't rely on color.",
            "Disabled options stay in the list but can't be picked or found by typing.",
            "aria-invalid on the trigger adds a red edge for a value with an error.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The list fades in and grows from 95% over 150ms, moving 4px away from the trigger. It plays in reverse on close.",
            "The chevron turns upside down while the list is open.",
            "The trigger edge firms up on hover and focus with a short fade.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The list matches the trigger width, with a 144px minimum. It never grows taller than the space on screen, and scrolls when it is longer.",
            "On touch screens, options grow to 40px tall and text to 15px. The trigger text goes to 16px so phones don't zoom in.",
            "The trigger fits its content and never wraps. Give it a fixed width so it doesn't jump when the value changes.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["combobox", "segmented-control"]} />
      </DocSection>
    </article>
  )
}
