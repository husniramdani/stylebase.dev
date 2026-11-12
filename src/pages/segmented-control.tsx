import clean from "../../registry/stylebase/ui/segmented-control.tsx?raw"
import classic from "../../registry/stylebase/ui/segmented-control-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function SegmentedControlPage() {
  return <ComponentPage name="segmented-control" sources={{ clean, classic }} />
}
