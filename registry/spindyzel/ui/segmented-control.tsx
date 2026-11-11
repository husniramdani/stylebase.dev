"use client"

import * as React from "react"
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"
import { cn } from "cn"

type SegmentedControlProps = Omit<
  ToggleGroupPrimitive.Props,
  "value" | "defaultValue" | "onValueChange" | "multiple"
> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: "sm" | "default" | "lg"
}

// Exactly one option is always selected: pressing the active one does nothing.
function SegmentedControl({
  className,
  value,
  defaultValue,
  onValueChange,
  size = "default",
  ...props
}: SegmentedControlProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const current = value ?? uncontrolled

  return (
    <ToggleGroupPrimitive
      data-slot="segmented-control"
      data-size={size}
      value={current === undefined ? [] : [current]}
      onValueChange={(next) => {
        if (!next.length) return
        setUncontrolled(next[0])
        onValueChange?.(next[0])
      }}
      className={cn(
        "group/segmented inline-flex max-w-full items-center gap-0.5 rounded-[calc(var(--radius)+1px)] bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] p-0.5 text-[13px] font-medium data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

function SegmentedControlItem({
  className,
  ...props
}: TogglePrimitive.Props) {
  return (
    <TogglePrimitive
      data-slot="segmented-control-item"
      className={cn(
        "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-[calc(var(--radius)-1px)] px-2.5 whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] duration-100 outline-none group-data-[size=lg]/segmented:h-8 group-data-[size=lg]/segmented:px-3 group-data-[size=sm]/segmented:h-6 group-data-[size=sm]/segmented:px-2 group-data-[size=sm]/segmented:text-xs hover:not-data-pressed:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40 data-pressed:bg-card data-pressed:text-foreground data-pressed:shadow-card [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

export { SegmentedControl, SegmentedControlItem }
