import clean from "../../registry/stylebase/ui/decision-inbox.tsx?raw"
import classic from "../../registry/stylebase/ui/decision-inbox-classic.tsx?raw"
import { ComponentPage } from "@/components/component-page"

export default function DecisionInboxPage() {
  return <ComponentPage name="decision-inbox" sources={{ clean, classic }} />
}
