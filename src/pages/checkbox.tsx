import clean from "../../registry/stylebase/ui/checkbox.tsx?raw"
import classic from "../../registry/stylebase/ui/checkbox-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function CheckboxPage() {
  return <ComponentPage name="checkbox" sources={{ clean, classic }} />
}
