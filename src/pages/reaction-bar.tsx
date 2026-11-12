import clean from "../../registry/stylebase/ui/reaction-bar.tsx?raw"
import classic from "../../registry/stylebase/ui/reaction-bar-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function ReactionBarPage() {
  return <ComponentPage name="reaction-bar" sources={{ clean, classic }} />
}
