import clean from "../../registry/stylebase/ui/switch.tsx?raw"
import classic from "../../registry/stylebase/ui/switch-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function SwitchPage() {
  return <ComponentPage name="switch" sources={{ clean, classic }} />
}
