import clean from "../../registry/stylebase/ui/profile-menu.tsx?raw"
import classic from "../../registry/stylebase/ui/profile-menu-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function ProfileMenuPage() {
  return <ComponentPage name="profile-menu" sources={{ clean, classic }} />
}
