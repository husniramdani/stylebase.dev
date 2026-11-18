import { Input as InputPrimitive } from "@ui-sdk/react/input"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const inputVariants = cva(
  "w-full min-w-0 rounded-lg bg-surface text-[13px] text-main shadow-card transition-[box-shadow,background-color] outline-none file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-main placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base",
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
}: Omit<React.ComponentProps<typeof InputPrimitive>, "size" | "className"> &
  VariantProps<typeof inputVariants> & { className?: string }) {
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
