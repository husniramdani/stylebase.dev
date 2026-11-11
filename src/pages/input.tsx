import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../registry/spindyzel/ui/field"
import { Input } from "../../registry/spindyzel/ui/input"
import { Example, Page } from "@/components/docs"

export default function InputPage() {
  return (
    <Page item="input">
      <Example title="Default" className="block">
        <Field className="max-w-sm">
          <FieldLabel>Name</FieldLabel>
          <Input placeholder="Ada Lovelace" />
          <FieldDescription>Shown on your profile.</FieldDescription>
        </Field>
      </Example>
      <Example title="Sizes" className="flex-col items-stretch">
        <Input size="sm" placeholder="Small, 28px" className="max-w-sm" />
        <Input placeholder="Default, 32px" className="max-w-sm" />
        <Input size="lg" placeholder="Large, 36px" className="max-w-sm" />
      </Example>
      <Example title="States" className="flex-col items-stretch">
        <Input defaultValue="Read only" readOnly className="max-w-sm" />
        <Input placeholder="Disabled" disabled className="max-w-sm" />
        <Input defaultValue="ada@" aria-invalid className="max-w-sm" />
      </Example>
    </Page>
  )
}
