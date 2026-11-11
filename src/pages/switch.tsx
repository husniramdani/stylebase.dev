import { Switch } from "../../registry/spindyzel/ui/switch"
import { Example, Page } from "@/components/docs"

export default function SwitchPage() {
  return (
    <Page item="switch">
      <Example title="Sizes" className="flex-col items-start">
        <label className="flex items-center gap-2.5">
          <Switch defaultChecked /> Notifications
        </label>
        <label className="flex items-center gap-2.5">
          <Switch size="sm" /> Compact
        </label>
      </Example>
      <Example title="Disabled" className="flex-col items-start">
        <label className="flex items-center gap-2.5">
          <Switch disabled /> Off
        </label>
        <label className="flex items-center gap-2.5">
          <Switch disabled defaultChecked /> On
        </label>
      </Example>
    </Page>
  )
}
