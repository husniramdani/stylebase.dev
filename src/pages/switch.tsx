import source from "../../registry/stylebase/ui/switch.tsx?raw"
import { Switch } from "../../registry/stylebase/ui/switch"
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

const previewCode = `import { Switch } from "@/components/ui/switch"

export function SwitchDemo() {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2.5">
        <Switch defaultChecked /> Notifications
      </label>
      <label className="flex items-center gap-2.5">
        <Switch size="sm" /> Compact
      </label>
      <label className="flex items-center gap-2.5">
        <Switch disabled defaultChecked /> Disabled
      </label>
    </div>
  )
}
`

const usageCode = `import { Switch } from "@/components/ui/switch"

export function AirplaneMode() {
  return (
    <label className="flex items-center gap-2.5">
      <Switch name="airplane-mode" />
      Airplane mode
    </label>
  )
}
`

const controlledCode = `import * as React from "react"

import { Switch } from "@/components/ui/switch"

export function DarkModeToggle() {
  const [dark, setDark] = React.useState(false)

  return (
    <label className="flex items-center gap-2.5">
      <Switch checked={dark} onCheckedChange={setDark} />
      Dark mode is {dark ? "on" : "off"}
    </label>
  )
}
`

const settingsCode = `<div className="flex w-64 flex-col gap-3">
  <label className="flex items-center justify-between">
    Show previews
    <Switch size="sm" defaultChecked />
  </label>
  <label className="flex items-center justify-between">
    Play sounds
    <Switch size="sm" />
  </label>
</div>
`

const formCode = `<form action="/settings">
  <label className="flex items-center gap-2.5">
    <Switch name="digest" value="weekly" uncheckedValue="never" />
    Weekly digest
  </label>
</form>
`

export default function SwitchPage() {
  return (
    <article>
      <ComponentHeader item="switch" />

      <Preview code={previewCode}>
        <PreviewGroup label="Sizes">
          <label className="flex items-center gap-2.5">
            <Switch defaultChecked /> Notifications
          </label>
          <label className="flex items-center gap-2.5">
            <Switch size="sm" defaultChecked /> Compact
          </label>
        </PreviewGroup>
        <PreviewGroup label="States">
          <label className="flex items-center gap-2.5">
            <Switch /> Off
          </label>
          <label className="flex items-center gap-2.5">
            <Switch defaultChecked /> On
          </label>
          <label className="flex items-center gap-2.5">
            <Switch disabled /> Disabled off
          </label>
          <label className="flex items-center gap-2.5">
            <Switch disabled defaultChecked /> Disabled on
          </label>
        </PreviewGroup>
        <PreviewGroup label="Settings list">
          <div className="flex w-64 flex-col gap-3">
            <label className="flex items-center justify-between">
              Show previews
              <Switch size="sm" defaultChecked />
            </label>
            <label className="flex items-center justify-between">
              Play sounds
              <Switch size="sm" />
            </label>
          </div>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To turn one setting on or off, with the change taking effect right away.",
            "In settings lists, where each row has a label and one switch.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For choices that only count when a form is sent, or for picking several items, use a Checkbox.",
            "To pick one of two or more named options, use a Segmented Control.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Switch with the shadcn CLI, after the setup steps in Installation.
        </DocText>
        <Install
          item="switch"
          source={source}
          dependencies={["@base-ui/react", "cn"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Controlled</DocH3>
        <CodeFile code={controlledCode} />
        <div className="pt-3" />
        <DocH3>Small, in a settings list</DocH3>
        <CodeFile code={settingsCode} />
        <div className="pt-3" />
        <DocH3>In a form</DocH3>
        <CodeFile code={formCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Switch</DocH3>
        <PropsTable
          rows={[
            [
              "size",
              ['"default"', '"sm"'],
              '"default"',
              "A 32 by 20px track with a 16px thumb, or a 26 by 16px track with a 12px thumb.",
            ],
            [
              "checked",
              ["boolean"],
              null,
              "The on state when you control it. Pair it with onCheckedChange.",
            ],
            [
              "defaultChecked",
              ["boolean"],
              "false",
              "The first on state when the switch manages its own state.",
            ],
            [
              "onCheckedChange",
              ["(checked: boolean, eventDetails) => void"],
              null,
              "Called when the user turns the switch on or off.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks interaction and fades the switch to 50% opacity.",
            ],
            [
              "readOnly",
              ["boolean"],
              "false",
              "Keeps the current state. The switch can still get focus.",
            ],
            [
              "required",
              ["boolean"],
              "false",
              "The switch must be on before the form can be sent.",
            ],
            ["name", ["string"], null, "The field name sent with the form."],
            [
              "value",
              ["string"],
              '"on"',
              "The value sent with the form when the switch is on.",
            ],
            [
              "uncheckedValue",
              ["string"],
              null,
              "The value sent when the switch is off. Without it, nothing is sent.",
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
          rows={[[["Space", "Enter"], "Turns the focused switch on or off"]]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            'Renders a <span role="switch"> with aria-checked. A hidden native input next to it carries the form value.',
            "Give every switch a name: wrap it in a <label>, put it inside a FieldLabel, or add an aria-label.",
            "Keyboard focus shows a 2px outline in the ring color, 2px away from the track. Pointer clicks don't show it.",
            "aria-invalid adds a 1px red outline. readOnly and required set aria-readonly and aria-required.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The thumb slides 12px (10px when small) over 250ms with a fast start and a soft stop.",
            "The track color fades over 200ms, from a light gray to the dark primary fill.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "Sizes stay the same on every screen. An invisible layer adds 8px on each side, so the hit area is 48 by 36px, or 42 by 32px when small.",
            'Use the default size on touch screens. Keep size="sm" for dense lists on desktop.',
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["checkbox", "segmented-control"]} />
      </DocSection>
    </article>
  )
}
