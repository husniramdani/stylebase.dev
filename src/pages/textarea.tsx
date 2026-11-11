import { Field, FieldLabel } from "../../registry/spindyzel/ui/field"
import { Textarea } from "../../registry/spindyzel/ui/textarea"
import { Example, Page } from "@/components/docs"

export default function TextareaPage() {
  return (
    <Page item="textarea">
      <Example title="Default" className="block">
        <Field className="max-w-md">
          <FieldLabel>Notes</FieldLabel>
          <Textarea placeholder="Write something… it grows as you type." />
        </Field>
      </Example>
      <Example title="States" className="flex-col items-stretch">
        <Textarea placeholder="Disabled" disabled className="max-w-md" />
        <Textarea defaultValue="Too short" aria-invalid className="max-w-md" />
      </Example>
    </Page>
  )
}
