import {
  SegmentedControl,
  SegmentedControlItem,
} from "../../registry/spindyzel/ui/segmented-control"
import { Example, Page } from "@/components/docs"

const sizes = ["sm", "default", "lg"] as const

export default function SegmentedControlPage() {
  return (
    <Page item="segmented-control">
      <Example title="Sizes" className="flex-col items-start">
        {sizes.map((size) => (
          <SegmentedControl key={size} size={size} defaultValue="week">
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
            <SegmentedControlItem value="month">Month</SegmentedControlItem>
          </SegmentedControl>
        ))}
      </Example>
    </Page>
  )
}
