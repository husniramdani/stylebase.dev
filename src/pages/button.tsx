import clean from "../../registry/stylebase/ui/button.tsx?raw"
import classic from "../../registry/stylebase/ui/button-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function ButtonPage() {
  return <ComponentPage name="button" sources={{ clean, classic }} />
}
