import clean from "../../registry/stylebase/ui/select.tsx?raw"
import classic from "../../registry/stylebase/ui/select-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function SelectPage() {
  return <ComponentPage name="select" sources={{ clean, classic }} />
}
