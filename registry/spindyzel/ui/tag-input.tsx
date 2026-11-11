"use client"

import * as React from "react"
import { cn } from "cn"
import { XIcon } from "lucide-react"

type TagInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange"
> & {
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  max?: number
}

// Free-form tags: Enter or comma adds, Backspace on an empty input removes the last one.
function TagInput({
  className,
  value,
  defaultValue = [],
  onValueChange,
  max,
  disabled,
  placeholder,
  ...props
}: TagInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const [draft, setDraft] = React.useState("")
  const tags = value ?? uncontrolled
  const full = max !== undefined && tags.length >= max

  function update(next: string[]) {
    setUncontrolled(next)
    onValueChange?.(next)
  }

  function commit() {
    const tag = draft.trim()
    setDraft("")
    if (tag && !full && !tags.includes(tag)) update([...tags, tag])
  }

  return (
    <div
      data-slot="tag-input"
      data-disabled={disabled || undefined}
      className={cn(
        "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-card px-1 py-[3px] text-[13px] shadow-card transition-shadow hover:shadow-card-hover focus-within:shadow-card-focus has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--destructive)_55%,transparent)] data-disabled:cursor-not-allowed data-disabled:opacity-55",
        className
      )}
    >
      {tags.map((tag) => (
        <span
          key={tag}
          data-slot="tag-input-tag"
          className="flex h-6 max-w-full items-center gap-1 rounded-sm bg-[color-mix(in_srgb,var(--foreground)_4.5%,transparent)] pl-2 text-[12.5px] text-foreground shadow-[inset_0_0_0_0.5px_var(--border)]"
        >
          <span className="truncate">{tag}</span>
          <button
            type="button"
            disabled={disabled}
            aria-label={`Remove ${tag}`}
            onClick={() => update(tags.filter((t) => t !== tag))}
            className="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted-foreground transition-colors outline-none hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-3"
          >
            <XIcon />
          </button>
        </span>
      ))}
      <input
        data-slot="tag-input-input"
        value={draft}
        disabled={disabled || full}
        placeholder={tags.length ? undefined : placeholder}
        onChange={(event) => setDraft(event.target.value.replace(",", ""))}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault()
            commit()
          } else if (event.key === "Backspace" && !draft && tags.length) {
            update(tags.slice(0, -1))
          }
        }}
        className="h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] text-foreground outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
        {...props}
      />
    </div>
  )
}

export { TagInput }
