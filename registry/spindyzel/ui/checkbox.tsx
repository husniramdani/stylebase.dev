"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { CheckIcon, MinusIcon } from "lucide-react"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer group/checkbox relative grid size-4 shrink-0 place-items-center rounded-[4.5px] bg-card text-primary-foreground shadow-[inset_0_0_0_1px_var(--sui-border-strong),0_1px_1px_rgba(0,0,0,0.04)] transition-[background-color,box-shadow,transform] duration-150 outline-none after:absolute after:-inset-2 hover:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_32%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-90 aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive)] data-checked:bg-primary data-checked:shadow-none data-indeterminate:bg-primary data-indeterminate:shadow-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:active:scale-100",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-items-center [&>svg]:size-3"
      >
        <CheckIcon
          strokeWidth={3.5}
          className="group-data-indeterminate/checkbox:hidden"
        />
        <MinusIcon
          strokeWidth={3.5}
          className="hidden group-data-indeterminate/checkbox:block"
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
