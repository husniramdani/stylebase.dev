import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../registry/spindyzel/ui/field"
import { Input } from "../../registry/spindyzel/ui/input"
import { Example, Page } from "@/components/docs"

export default function FieldPage() {
  return (
    <Page item="field">
      <Example title="Label and description" className="block">
        <Field className="max-w-sm">
          <FieldLabel>Name</FieldLabel>
          <Input placeholder="Ada Lovelace" />
          <FieldDescription>Shown on your profile.</FieldDescription>
        </Field>
      </Example>
      <Example title="Error" className="block">
        <Field invalid className="max-w-sm">
          <FieldLabel>Email</FieldLabel>
          <Input defaultValue="ada@" aria-invalid />
          <FieldError match>Enter a full email address.</FieldError>
        </Field>
      </Example>
    </Page>
  )
}
