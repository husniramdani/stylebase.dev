import source from "../../registry/stylebase/ui/tag-input.tsx?raw"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../registry/stylebase/ui/field"
import { TagInput } from "../../registry/stylebase/ui/tag-input"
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
import { TagInput } from "@/components/ui/tag-input"

export function TagInputDemo() {
  return (
    <div className="flex w-80 flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="tags">Tags</FieldLabel>
        <TagInput
          id="tags"
          defaultValue={["design", "base-ui"]}
          placeholder="Add a tag"
        />
        <FieldDescription>Press Enter or comma to add a tag.</FieldDescription>
      </Field>
      <TagInput defaultValue={["one", "two"]} max={3} placeholder="Add a tag" />
      <TagInput defaultValue={["archived"]} disabled />
      <TagInput defaultValue={["urgent"]} aria-invalid aria-label="Labels" />
    </div>
  )
}
`

const usageCode = `import { TagInput } from "@/components/ui/tag-input"

export function TopicsField() {
  return <TagInput aria-label="Topics" placeholder="Add a topic" />
}
`

const controlledCode = `export function Keywords() {
  const [keywords, setKeywords] = React.useState(["react", "css"])
  return (
    <TagInput
      aria-label="Keywords"
      value={keywords}
      onValueChange={setKeywords}
      placeholder="Add a keyword"
    />
  )
}
`

const maxCode = `<TagInput
  aria-label="Reviewers"
  defaultValue={["ana", "budi"]}
  max={3}
  placeholder="Add up to 3"
/>
`

const formCode = `export function PostForm() {
  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const tags = new FormData(event.currentTarget).getAll("tags")
    // ["design", "react"]
  }
  return (
    <form onSubmit={onSubmit}>
      <TagInput aria-label="Tags" name="tags" defaultValue={["design"]} />
      <button type="submit">Save</button>
    </form>
  )
}
`

export default function TagInputPage() {
  return (
    <article>
      <ComponentHeader item="tag-input" />

      <Preview code={previewCode}>
        <PreviewGroup label="Default">
          <Field className="w-80">
            <FieldLabel htmlFor="tag-input-demo">Tags</FieldLabel>
            <TagInput
              id="tag-input-demo"
              defaultValue={["design", "base-ui"]}
              placeholder="Add a tag"
            />
            <FieldDescription>
              Press Enter or comma to add a tag.
            </FieldDescription>
          </Field>
        </PreviewGroup>
        <PreviewGroup label="With a limit of 3">
          <div className="w-80">
            <TagInput
              aria-label="Tags, up to 3"
              defaultValue={["one", "two"]}
              max={3}
              placeholder="Add a tag"
            />
          </div>
        </PreviewGroup>
        <PreviewGroup label="States">
          <div className="flex w-80 flex-col gap-2.5">
            <TagInput
              aria-label="Disabled tags"
              defaultValue={["archived"]}
              disabled
            />
            <TagInput
              aria-label="Labels"
              defaultValue={["urgent"]}
              aria-invalid
            />
          </div>
        </PreviewGroup>
      </Preview>

      <DocSection title="When to use">
        <DocList
          items={[
            "When people type their own short values: keywords, topics, labels or email addresses.",
            "When the list of values is open and there is no fixed set to choose from.",
          ]}
        />
      </DocSection>

      <DocSection title="When not to use">
        <DocList
          items={[
            "To pick several items from a known list, use a Combobox with multiple selection.",
            "For one value, use an Input. For long text, use a Textarea.",
          ]}
        />
      </DocSection>

      <DocSection title="Installation">
        <DocText>
          Add Tag Input with the shadcn CLI, after the setup steps in
          Installation.
        </DocText>
        <Install
          item="tag-input"
          source={source}
          dependencies={["cn", "lucide-react"]}
        />
      </DocSection>

      <DocSection title="Usage">
        <CodeFile code={usageCode} />
      </DocSection>

      <DocSection title="Examples">
        <DocH3>Controlled</DocH3>
        <CodeFile code={controlledCode} />
        <div className="pt-3" />
        <DocH3>With a limit</DocH3>
        <DocText>
          At the limit, new text is ignored but the input keeps focus, so
          Backspace still removes the last tag.
        </DocText>
        <CodeFile code={maxCode} />
        <div className="pt-3" />
        <DocH3>In a form</DocH3>
        <DocText>
          Give it a name and each tag is sent as its own form field under that
          name, like a group of checkboxes. Read them with FormData.getAll().
          Text still being typed is added as a tag when the input loses focus,
          so it is sent too.
        </DocText>
        <CodeFile code={formCode} />
      </DocSection>

      <DocSection title="API reference">
        <DocH3>TagInput</DocH3>
        <PropsTable
          rows={[
            [
              "value",
              ["string[]"],
              null,
              "The tags, when you control them. Pair it with onValueChange.",
            ],
            [
              "defaultValue",
              ["string[]"],
              "[]",
              "The starting tags, when the component keeps its own state.",
            ],
            [
              "onValueChange",
              ["(value: string[]) => void"],
              null,
              "Called with the new list each time a tag is added or removed.",
            ],
            [
              "max",
              ["number"],
              null,
              "The most tags allowed. At the limit, typing adds nothing and the input is marked aria-disabled; Backspace and the remove buttons still work.",
            ],
            [
              "name",
              ["string"],
              null,
              "Sends each tag with the form as its own field under this name. The text being typed is not sent.",
            ],
            [
              "disabled",
              ["boolean"],
              "false",
              "Blocks typing and the remove buttons, fades the whole field, and leaves the tags out of the form data.",
            ],
            [
              "placeholder",
              ["string"],
              null,
              "Shown only while there are no tags.",
            ],
            [
              "aria-invalid",
              ["boolean"],
              null,
              "Adds a red ring around the whole field to show an error.",
            ],
            [
              "className",
              ["string"],
              null,
              "Goes on the outer wrapper, not on the text input.",
            ],
            [
              "...props",
              ["input attributes"],
              null,
              "Passed to the text input: id, aria-label, autoFocus, onKeyDown, onBlur and more. Your onKeyDown and onBlur run first; call preventDefault() to skip the built-in behavior.",
            ],
          ]}
        />
      </DocSection>

      <DocSection title="Keyboard interactions">
        <KeyTable
          rows={[
            [
              ["Enter", ","],
              "Adds the typed text as a tag. Empty text, a duplicate, or a tag past the limit is not added",
            ],
            [
              ["Backspace"],
              "When the text input is empty, removes the last tag",
            ],
            [
              ["Tab"],
              "Moves focus through the remove buttons and the text input. Leaving the text input adds what was typed",
            ],
            [["Enter", "Space"], "On a remove button, removes that tag"],
          ]}
        />
      </DocSection>

      <DocSection title="Accessibility">
        <DocList
          items={[
            "The text input is a native <input>. Give it a label: an aria-label, or a FieldLabel with htmlFor set to its id.",
            'Each tag has a real remove button with an aria-label such as "Remove design".',
            "Text is trimmed before it becomes a tag. Tags are unique and case-sensitive.",
            'Typed or pasted text with commas becomes one tag per part, such as "design, tokens" into two tags.',
            "Set aria-invalid on the component to add a red ring around the whole field.",
          ]}
        />
      </DocSection>

      <DocSection title="Motion">
        <DocList
          items={[
            "The edge shadow fades on hover and while the text input has focus.",
            "Remove buttons fade their background and color on hover.",
            "Tags appear and disappear right away, with no animation.",
          ]}
        />
      </DocSection>

      <DocSection title="Responsive behavior">
        <DocList
          items={[
            "The field fills the width of its parent. Tags wrap onto new lines as you add more.",
            "A tag that is too long for the row is cut off with an ellipsis.",
            "On touch screens the text input uses 16px text, so mobile browsers don't zoom in on focus.",
          ]}
        />
      </DocSection>

      <DocSection title="Related">
        <Related items={["combobox", "input"]} />
      </DocSection>
    </article>
  )
}
