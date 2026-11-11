import * as React from "react"
import { OTPField as OTPFieldPrimitive } from "@base-ui/react/otp-field"
import { cn } from "cn"

// Renders `length` slots on its own; pass children to lay them out yourself.
function OTPField({
  className,
  length,
  children,
  ...props
}: OTPFieldPrimitive.Root.Props) {
  return (
    <OTPFieldPrimitive.Root
      data-slot="otp-field"
      length={length}
      className={cn(
        "flex items-center gap-2 data-disabled:opacity-55",
        className
      )}
      {...props}
    >
      {children ??
        Array.from({ length }, (_, index) => <OTPFieldInput key={index} />)}
    </OTPFieldPrimitive.Root>
  )
}

function OTPFieldInput({ className, ...props }: OTPFieldPrimitive.Input.Props) {
  return (
    <OTPFieldPrimitive.Input
      data-slot="otp-field-input"
      className={cn(
        "size-10 h-11 rounded-lg bg-card text-center text-[15px] font-medium text-foreground tabular-nums caret-ring shadow-card transition-[box-shadow,background-color,color] duration-200 outline-none hover:shadow-card-hover focus:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)] disabled:cursor-not-allowed data-invalid:bg-destructive-soft data-invalid:text-destructive data-invalid:shadow-none",
        className
      )}
      {...props}
    />
  )
}

function OTPFieldSeparator({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      role="separator"
      data-slot="otp-field-separator"
      className={cn("h-px w-2 rounded-full bg-placeholder", className)}
      {...props}
    />
  )
}

export { OTPField, OTPFieldInput, OTPFieldSeparator }
