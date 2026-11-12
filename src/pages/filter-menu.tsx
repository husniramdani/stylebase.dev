import clean from "../../registry/stylebase/ui/filter-menu.tsx?raw"
import classic from "../../registry/stylebase/ui/filter-menu-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function FilterMenuPage() {
  return <ComponentPage name="filter-menu" sources={{ clean, classic }} />
}
