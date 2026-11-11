import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full resize-none rounded-lg bg-card px-2.5 py-1.5 text-[13px] leading-5 text-foreground shadow-card transition-[box-shadow,background-color] outline-none placeholder:text-placeholder hover:shadow-card-hover focus:shadow-card-focus read-only:bg-muted read-only:shadow-[0_0_0_0.5px_var(--border)] disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--destructive)_55%,transparent)] pointer-coarse:text-base pointer-coarse:leading-6",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
