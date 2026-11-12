import clean from "../../registry/stylebase/ui/notification-stack.tsx?raw"
import classic from "../../registry/stylebase/ui/notification-stack-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function NotificationStackPage() {
  return (
    <ComponentPage name="notification-stack" sources={{ clean, classic }} />
  )
}
