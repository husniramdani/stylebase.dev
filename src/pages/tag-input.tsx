import clean from "../../registry/stylebase/ui/tag-input.tsx?raw"
import classic from "../../registry/stylebase/ui/tag-input-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function TagInputPage() {
  return <ComponentPage name="tag-input" sources={{ clean, classic }} />
}
