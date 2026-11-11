import { ArrowRightIcon, LinkIcon, PlusIcon, Trash2Icon } from "lucide-react"

import source from "../../registry/spindyzel/ui/button.tsx?raw"
import { Button } from "../../registry/spindyzel/ui/button"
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

const previewCode = `import { ArrowRightIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ButtonDemo() {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button>Save changes</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">
        <Trash2Icon data-icon="inline-start" />
        Delete
      </Button>
      <Button variant="outline" size="sm">
        <PlusIcon data-icon="inline-start" />
        Add item
      </Button>
      <Button>
        Continue
        <ArrowRightIcon data-icon="inline-end" />
      </Button>
    </div>
  )
}
`

const usageCode = `import { Button } from "@/components/ui/button"

export function FormActions() {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="ghost">Cancel</Button>
      <Button type="submit">Save changes</Button>
    </div>
  )
}
`

const destructiveCode = `<Button variant="destructive" onClick={removeProject}>
  <Trash2Icon data-icon="inline-start" />
  Delete project
</Button>
`

const iconsCode = `<Button>
  Continue
  <ArrowRightIcon data-icon="inline-end" />
</Button>
<Button size="icon" variant="ghost" aria-label="Copy link">
  <LinkIcon />
</Button>
`

const linkCode = `<Button variant="link" render={<a href="/pricing" />} nativeButton={false}>
  See pricing
</Button>
`

export default function ButtonPage() {
  return (
    <article>
      <ComponentHeader item="button" />

      <Preview code={previewCode}>
        <PreviewGroup label="Variants">
          <Button>Save changes</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">
            <Trash2Icon data-icon="inline-start" />
            Delete
          </Button>
        </PreviewGroup>
        <PreviewGroup label="Sizes and icons">
          <Button variant="outline" size="xs">
            Extra small
          </Button>
          <Button variant="outline" size="sm">
            <PlusIcon data-icon="inline-start" />
            Add item
          </Button>
          <Button>
            Continue
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button variant="outline" size="lg">
            Large
          </Button>
        </PreviewGroup>
        <PreviewGroup label="Icon only and states">
          <Button size="icon" variant="outline" aria-label="Copy link">
            <LinkIcon />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Delete">
            <Trash2Icon />
          </Button>
          <Button variant="link">Read the docs</Button>
          <Button variant="outline" disabled>
            Disabled
          </Button>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "To run an action on the current page: submit a form, save, delete, or open a dialog or menu.",
            "Use one default (dark) button per area for the main action, and outline or ghost for the rest.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            <>
              To go to another page, use a link. If it must look like a button,
              keep the button and render an anchor with{" "}
              <code className="font-sans text-foreground">render</code> (see the
              link example below).
            </>,
            "To switch between a few options, use a Segmented Control. To turn a setting on or off, use a Switch.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Button with the shadcn CLI, after the setup steps in Installation.
        </DocText>
        <Install
          item="button"
          source={source}
          dependencies={["@base-ui/react", "class-variance-authority", "cn"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Destructive</DocH3>
        <CodeFile code={destructiveCode} />
        <div className="pt-3" />
        <DocH3>With icons</DocH3>
        <CodeFile code={iconsCode} />
        <div className="pt-3" />
        <DocH3>As a link</DocH3>
        <CodeFile code={linkCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Button</DocH3>
        <PropsTable
          rows={[
            [
              "variant",
              [
                '"default"',
                '"outline"',
                '"secondary"',
                '"ghost"',
                '"destructive"',
                '"link"',
              ],
              '"default"',
              "Dark fill, card with a hairline edge, soft gray fill, text only, soft red fill, or an underlined text link.",
            ],
            [
              "size",
              [
                '"xs"',
                '"sm"',
                '"default"',
                '"lg"',
                '"icon"',
                '"icon-xs"',
                '"icon-sm"',
                '"icon-lg"',
              ],
              '"default"',
              "20, 24, 28 or 32px tall. The icon sizes make a square button of the same height.",
            ],
            [
              "render",
              ["ReactElement", "function"],
              null,
              "Renders another element, such as an anchor, with the button's styles and behavior.",
            ],
            [
              "nativeButton",
              ["boolean"],
              "true",
              "Set to false when render replaces the <button> with another element.",
            ],
            [
              "focusableWhenDisabled",
              ["boolean"],
              "false",
              "Keeps a disabled button in the tab order, for example while a form is submitting.",
            ],
            [
              "...props",
              ["button attributes"],
              null,
              "Anything a native button accepts: type, disabled, onClick, aria-* and className.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable rows={[[["Enter", "Space"], "Runs the button's action"]]} />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "Renders a native <button>, so focus, keyboard and form submission work without extra code.",
            "Icon-only buttons have no visible text: give each one an aria-label.",
            "Keyboard focus shows a 2px ring in --sui-ring. Pointer clicks don't show it.",
            "aria-invalid adds a red ring, for a button that triggers a form with errors.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "Pressing moves the button down 1px, so a click feels physical without scaling the text.",
            "Background, text color and shadow fade on hover instead of switching instantly.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            'Sizes stay the same on every screen. For touch-first layouts, use size="lg" for the main actions.',
            "Labels never wrap. In tight rows, use an icon-only button with an aria-label.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["segmented-control", "switch"]} />
      </DocSection>
    </article>
  )
}
