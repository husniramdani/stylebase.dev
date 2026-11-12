import clean from "../../registry/stylebase/ui/change-summary.tsx?raw"
import classic from "../../registry/stylebase/ui/change-summary-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function ChangeSummaryPage() {
  return <ComponentPage name="change-summary" sources={{ clean, classic }} />
}
