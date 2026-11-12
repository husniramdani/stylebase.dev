import clean from "../../registry/stylebase/ui/text-field.tsx?raw"
import classic from "../../registry/stylebase/ui/text-field-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function TextFieldPage() {
  return <ComponentPage name="text-field" sources={{ clean, classic }} />
}
