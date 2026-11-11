import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const inputVariants = cva(
  "w-full min-w-0 rounded-lg bg-card text-[13px] text-foreground shadow-card transition-[box-shadow,background-color] outline-none placeholder:text-placeholder hover:shadow-card-hover focus:shadow-card-focus read-only:bg-muted read-only:shadow-[0_0_0_0.5px_var(--border)] disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--destructive)_55%,transparent)] file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-foreground pointer-coarse:text-base",
  {
    variants: {
      size: {
        sm: "h-7 rounded-[calc(var(--radius)-1px)] px-2",
        default: "h-8 px-2.5",
        lg: "h-9 rounded-[calc(var(--radius)+1px)] px-3 text-sm",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

function Input({
  className,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      data-slot="input"
      data-size={size}
      className={cn(inputVariants({ size, className }))}
      {...props}
    />
  )
}

export { Input, inputVariants }
