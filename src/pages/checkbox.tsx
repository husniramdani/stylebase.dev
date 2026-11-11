import { Checkbox } from "../../registry/spindyzel/ui/checkbox"
import { Example, Page } from "@/components/docs"

export default function CheckboxPage() {
  return (
    <Page item="checkbox">
      <Example title="States" className="flex-col items-start">
        <label className="flex items-center gap-2.5">
          <Checkbox /> Unchecked
        </label>
        <label className="flex items-center gap-2.5">
          <Checkbox defaultChecked /> Checked
        </label>
        <label className="flex items-center gap-2.5">
          <Checkbox indeterminate /> Indeterminate
        </label>
        <label className="flex items-center gap-2.5">
          <Checkbox disabled /> Disabled
        </label>
      </Example>
    </Page>
  )
}
