import clean from "../../registry/stylebase/ui/text-area.tsx?raw"
import classic from "../../registry/stylebase/ui/text-area-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function TextAreaPage() {
  return <ComponentPage name="text-area" sources={{ clean, classic }} />
}
