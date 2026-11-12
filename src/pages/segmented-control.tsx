import {
  LayoutGridIcon,
  ListIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react"

import source from "../../registry/spindyzel/ui/segmented-control.tsx?raw"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "../../registry/spindyzel/ui/segmented-control"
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

const sizes = ["sm", "default", "lg"] as const

const previewCode = `import { LayoutGridIcon, ListIcon } from "lucide-react"

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"

export function SegmentedControlDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <SegmentedControl defaultValue="week" aria-label="Range">
        <SegmentedControlItem value="day">Day</SegmentedControlItem>
        <SegmentedControlItem value="week">Week</SegmentedControlItem>
        <SegmentedControlItem value="month">Month</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl defaultValue="list" aria-label="Layout">
        <SegmentedControlItem value="list" aria-label="List">
          <ListIcon />
        </SegmentedControlItem>
        <SegmentedControlItem value="grid" aria-label="Grid">
          <LayoutGridIcon />
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  )
}
`

const usageCode = `import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"

export function RangePicker() {
  return (
    <SegmentedControl defaultValue="week" aria-label="Range">
      <SegmentedControlItem value="day">Day</SegmentedControlItem>
      <SegmentedControlItem value="week">Week</SegmentedControlItem>
      <SegmentedControlItem value="month">Month</SegmentedControlItem>
    </SegmentedControl>
  )
}
`

const controlledCode = `import * as React from "react"

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"

export function ProjectView() {
  const [view, setView] = React.useState("board")

  return (
    <>
      <SegmentedControl value={view} onValueChange={setView} aria-label="View">
        <SegmentedControlItem value="board">Board</SegmentedControlItem>
        <SegmentedControlItem value="list">List</SegmentedControlItem>
      </SegmentedControl>
      {view === "board" ? <Board /> : <List />}
    </>
  )
}
`

const iconsCode = `<SegmentedControl size="sm" defaultValue="system" aria-label="Theme">
  <SegmentedControlItem value="light" aria-label="Light">
    <SunIcon />
  </SegmentedControlItem>
  <SegmentedControlItem value="dark" aria-label="Dark">
    <MoonIcon />
  </SegmentedControlItem>
  <SegmentedControlItem value="system" aria-label="System">
    <MonitorIcon />
  </SegmentedControlItem>
</SegmentedControl>
`

const disabledCode = `<SegmentedControl defaultValue="monthly" aria-label="Billing">
  <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
  <SegmentedControlItem value="yearly" disabled>
    Yearly
  </SegmentedControlItem>
</SegmentedControl>
`

export default function SegmentedControlPage() {
  return (
    <article>
      <ComponentHeader item="segmented-control" />

      <Preview code={previewCode}>
        <PreviewGroup label="Sizes">
          {sizes.map((size) => (
            <SegmentedControl
              key={size}
              size={size}
              defaultValue="week"
              aria-label="Range"
            >
              <SegmentedControlItem value="day">Day</SegmentedControlItem>
              <SegmentedControlItem value="week">Week</SegmentedControlItem>
              <SegmentedControlItem value="month">Month</SegmentedControlItem>
            </SegmentedControl>
          ))}
        </PreviewGroup>
        <PreviewGroup label="With icons">
          <SegmentedControl defaultValue="list" aria-label="Layout">
            <SegmentedControlItem value="list" aria-label="List">
              <ListIcon />
            </SegmentedControlItem>
            <SegmentedControlItem value="grid" aria-label="Grid">
              <LayoutGridIcon />
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl defaultValue="system" aria-label="Theme">
            <SegmentedControlItem value="light">
              <SunIcon />
              Light
            </SegmentedControlItem>
            <SegmentedControlItem value="dark">
              <MoonIcon />
              Dark
            </SegmentedControlItem>
            <SegmentedControlItem value="system">
              <MonitorIcon />
              System
            </SegmentedControlItem>
          </SegmentedControl>
        </PreviewGroup>
        <PreviewGroup label="Disabled">
          <SegmentedControl defaultValue="monthly" aria-label="Billing">
            <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
            <SegmentedControlItem value="yearly" disabled>
              Yearly
            </SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl defaultValue="week" disabled aria-label="Range">
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
            <SegmentedControlItem value="month">Month</SegmentedControlItem>
          </SegmentedControl>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To pick one of two to five short options that change what the page shows, such as a date range or a list or grid layout.",
            "When every option should stay visible and one click should switch between them.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For a long list of options, or labels that don't fit in one row. Use a Select.",
            "To turn one setting on or off, use a Switch. To pick several options at once, use checkboxes.",
            "As a form field. It has no name and doesn't send a value with the form. Use a Select there.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Segmented Control with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install
          item="segmented-control"
          source={source}
          dependencies={["@base-ui/react", "cn"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <DocText>
          Give every item a value, and set defaultValue or value so one option
          is active from the start.
        </DocText>
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Controlled</DocH3>
        <CodeFile code={controlledCode} />
        <div className="pt-3" />
        <DocH3>Icon only</DocH3>
        <CodeFile code={iconsCode} />
        <div className="pt-3" />
        <DocH3>Disabled option</DocH3>
        <CodeFile code={disabledCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>SegmentedControl</DocH3>
        <PropsTable
          rows={[
            [
              "value",
              ["string"],
              null,
              "The active option, when you control it. Use with onValueChange.",
            ],
            [
              "defaultValue",
              ["string"],
              null,
              "The option that starts active, when the control keeps its own state.",
            ],
            [
              "onValueChange",
              ["(value: string) => void"],
              null,
              "Runs with the new value when another option is picked. Pressing the active option does nothing.",
            ],
            [
              "size",
              ['"sm"', '"default"', '"lg"'],
              '"default"',
              "Items are 24, 28 or 32px tall. The small size also uses 12px text.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks every option and fades the control to 50% opacity.",
            ],
            [
              "loopFocus",
              ["boolean"],
              "true",
              "Arrow keys wrap from the last option to the first, and back.",
            ],
            [
              "...props",
              ["div attributes"],
              null,
              "Anything a div accepts, such as aria-label and className.",
            ],
          ]}
        />
        <div className="pt-6" />
        <DocH3>SegmentedControlItem</DocH3>
        <PropsTable
          rows={[
            [
              "value",
              ["string"],
              null,
              "Identifies the option. The control's value is this string when the item is active.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks this option, fades it to 40% opacity and skips it during arrow key moves.",
            ],
            [
              "...props",
              ["button attributes"],
              null,
              "Anything a native button accepts, such as aria-label, onClick and className.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [
              ["Tab"],
              "Moves focus into the control. The whole row is one tab stop, so the next Tab leaves it",
            ],
            [
              ["←", "→"],
              "Moves focus to the previous or next option, wrapping at the ends",
            ],
            [["Home"], "Moves focus to the first option"],
            [["End"], "Moves focus to the last option"],
            [["Enter", "Space"], "Makes the focused option active"],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "The control is a group of native buttons. Each option has aria-pressed, so screen readers read it as a toggle button that is pressed or not.",
            "Name the group with aria-label or aria-labelledby, so people know what the options choose.",
            "Icon-only options have no visible text: give each one an aria-label.",
            "Keyboard focus shows a 2px outline in --sui-focus inside the option. Pointer clicks don't show it.",
            "Arrow keys only move focus. The active option changes on Enter, Space or a click.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The raised chip, text color and shadow change over 100ms when the active option changes.",
            "The chip doesn't slide between options. It fades in place, so quick switches feel instant.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "Sizes stay the same on every screen. Labels never wrap and options never shrink.",
            "The control is never wider than its container, but options that don't fit spill past its edge. On narrow screens, use icon-only options or a Select.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["select", "switch"]} />
      </DocSection>
    </article>
  )
}
