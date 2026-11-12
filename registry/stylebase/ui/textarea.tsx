import * as React from "react"
import { Field as FieldPrimitive } from "@base-ui/react/field"
import { cn } from "cn"

// Rendered through Field.Control, so a surrounding Field links its label,
// description and error to the textarea, the same way it does for Input.
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <FieldPrimitive.Control
      render={
        <textarea
          data-slot="textarea"
          className={cn(
            "flex field-sizing-content min-h-16 w-full resize-none rounded-lg bg-surface px-2.5 py-1.5 text-[13px] leading-5 text-ink shadow-card transition-[box-shadow,background-color] outline-none placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base pointer-coarse:leading-6",
            className
          )}
          {...props}
        />
      }
    />
  )
}

export { Textarea }
