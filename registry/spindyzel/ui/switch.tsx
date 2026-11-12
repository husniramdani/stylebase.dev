"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        "peer group/switch relative inline-flex h-5 w-8 shrink-0 items-center rounded-full bg-[color-mix(in_srgb,var(--foreground)_15%,transparent)] p-0.5 transition-colors duration-200 outline-none after:absolute after:-inset-2 hover:bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:outline-1 aria-invalid:outline-destructive data-[size=sm]:h-4 data-[size=sm]:w-[26px] data-checked:bg-primary data-checked:hover:bg-primary/85 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.18),0_0_0_0.5px_rgba(0,0,0,0.04)] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[size=sm]/switch:size-3 data-checked:translate-x-3 data-checked:bg-primary-foreground group-data-[size=sm]/switch:data-checked:translate-x-2.5 dark:data-checked:shadow-none"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
