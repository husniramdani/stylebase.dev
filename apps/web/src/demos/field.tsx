import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../registry/stylebase/ui/field"
import { Input } from "../../registry/stylebase/ui/input"

// The overview card preview: a field with a hint and one with an error.

function FieldDemo() {
  return (
    <div className="flex [zoom:0.75] flex-col gap-5">
      <Field className="w-64">
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Ada Lovelace" />
        <FieldDescription>Shown on your profile.</FieldDescription>
      </Field>
      <Field invalid className="w-64">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue="ada@" />
        <FieldError match>This email is already in use.</FieldError>
      </Field>
    </div>
  )
}

export default {
  clean: FieldDemo,
}
