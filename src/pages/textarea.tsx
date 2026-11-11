import source from "../../registry/spindyzel/ui/textarea.tsx?raw"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../registry/spindyzel/ui/field"
import { Textarea } from "../../registry/spindyzel/ui/textarea"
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

const previewCode = `import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"

export function TextareaDemo() {
  return (
    <div className="flex w-80 flex-col gap-4">
      <Textarea placeholder="Write something. It grows as you type." />
      <Field>
        <FieldLabel htmlFor="bio">Bio</FieldLabel>
        <Textarea id="bio" placeholder="A few lines about you" />
        <FieldDescription>Shown on your public profile.</FieldDescription>
      </Field>
      <Textarea defaultValue="Read only" readOnly />
      <Textarea placeholder="Disabled" disabled />
      <Textarea defaultValue="Too short" aria-invalid />
    </div>
  )
}
`

const usageCode = `import { Textarea } from "@/components/ui/textarea"

export function FeedbackForm() {
  return (
    <form>
      <Textarea name="feedback" placeholder="Tell us what went wrong" />
    </form>
  )
}
`

const fieldCode = `<Field>
  <FieldLabel htmlFor="notes">Notes</FieldLabel>
  <Textarea id="notes" placeholder="Anything we should know?" />
  <FieldDescription>Only your team can see this.</FieldDescription>
</Field>
`

const maxHeightCode = `<Textarea
  className="max-h-40"
  placeholder="Grows up to 160px, then scrolls"
/>
`

const countCode = `export function Reply() {
  const [text, setText] = React.useState("")
  return (
    <div className="flex flex-col gap-1.5">
      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={280}
      />
      <p className="text-xs text-muted-foreground">{text.length} / 280</p>
    </div>
  )
}
`

export default function TextareaPage() {
  return (
    <article>
      <ComponentHeader item="textarea" />

      <Preview code={previewCode}>
        <PreviewGroup label="Default">
          <div className="w-80">
            <Textarea placeholder="Write something. It grows as you type." />
          </div>
        </PreviewGroup>
        <PreviewGroup label="With a label">
          <Field className="w-80">
            <FieldLabel htmlFor="textarea-demo-bio">Bio</FieldLabel>
            <Textarea
              id="textarea-demo-bio"
              placeholder="A few lines about you"
            />
            <FieldDescription>Shown on your public profile.</FieldDescription>
          </Field>
        </PreviewGroup>
        <PreviewGroup label="States">
          <div className="flex w-80 flex-col gap-2.5">
            <Textarea defaultValue="Read only" readOnly />
            <Textarea placeholder="Disabled" disabled />
            <Textarea defaultValue="Too short" aria-invalid />
          </div>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "For text that can run over one line: comments, notes, descriptions or feedback.",
            "When people may want line breaks in what they write.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "For short, single-line values such as a name or an email, use an Input.",
            "For a list of short labels or keywords, use a Tag Input.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Textarea with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install item="textarea" source={source} dependencies={["cn"]} />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>With a label and description</DocH3>
        <CodeFile code={fieldCode} />
        <div className="pt-3" />
        <DocH3>Limit the height</DocH3>
        <CodeFile code={maxHeightCode} />
        <div className="pt-3" />
        <DocH3>Controlled with a character count</DocH3>
        <CodeFile code={countCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>Textarea</DocH3>
        <DocText>
          Textarea has no props of its own. It passes everything to a native
          textarea.
        </DocText>
        <PropsTable
          rows={[
            [
              "value",
              ["string"],
              null,
              "The text, when you control it. Pair it with onChange.",
            ],
            [
              "defaultValue",
              ["string"],
              null,
              "The starting text, when the textarea keeps its own state.",
            ],
            [
              "readOnly",
              ["boolean"],
              "false",
              "Text can be read and copied but not changed. The surface turns gray.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks input and fades the textarea. It is left out of form data.",
            ],
            [
              "aria-invalid",
              ["boolean"],
              null,
              "Adds a red ring to show the value has an error.",
            ],
            [
              "className",
              ["string"],
              null,
              "Merged with the default classes. Use it to set a max height or a width.",
            ],
            [
              "...props",
              ["textarea attributes"],
              null,
              "Anything a native textarea accepts: name, placeholder, maxLength, onChange, id and aria-*.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [["Enter"], "Adds a new line"],
            [["Tab"], "Moves focus to the next control"],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "Renders a native <textarea>, so typing, selection and form submission work without extra code.",
            "Give every textarea a visible label. Inside a Field, set htmlFor on FieldLabel to the textarea's id.",
            "A placeholder is not a label. It disappears as soon as someone types.",
            "Set aria-invalid when the value has an error, and show the message in a FieldError or FieldDescription.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The edge shadow and background fade on hover and focus instead of switching instantly.",
            "The height grows with each new line right away, with no animation.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The textarea fills the width of its parent. Set a width on the parent or with className.",
            "It starts at 64px tall and grows with its content. It can't be resized by dragging.",
            "Growing uses the CSS field-sizing property. In browsers without it, the textarea keeps its height and scrolls.",
            "On touch screens the text is 16px, so mobile browsers don't zoom in on focus.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["input", "field"]} />
      </DocSection>
    </article>
  )
}
