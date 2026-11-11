import { Field, FieldLabel } from "../../registry/spindyzel/ui/field"
import { TagInput } from "../../registry/spindyzel/ui/tag-input"
import { Example, Page } from "@/components/docs"

export default function TagInputPage() {
  return (
    <Page item="tag-input">
      <Example title="Default" className="block">
        <Field className="max-w-sm">
          <FieldLabel>Tags</FieldLabel>
          <TagInput
            defaultValue={["design", "base-ui"]}
            placeholder="Add a tag"
          />
        </Field>
      </Example>
      <Example title="With a limit of 3" className="block">
        <TagInput
          defaultValue={["one", "two"]}
          max={3}
          placeholder="Add a tag"
          className="max-w-sm"
        />
      </Example>
    </Page>
  )
}
