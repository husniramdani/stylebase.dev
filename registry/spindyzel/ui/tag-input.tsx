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
  /** Submits each tag as its own form field under this name. */
  name?: string
}

// Free-form tags: Enter or comma adds, Backspace on an empty input removes the last one.
// Typed or pasted text with commas becomes one tag per comma-separated part.
function TagInput({
  className,
  value,
  defaultValue = [],
  onValueChange,
  max,
  name,
  disabled,
  placeholder,
  onKeyDown,
  onBlur,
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

  // Adds each new, non-empty part until the limit; skips duplicates.
  function add(parts: string[]) {
    const next = [...tags]
    for (const part of parts) {
      const tag = part.trim()
      if (max !== undefined && next.length >= max) break
      if (tag && !next.includes(tag)) next.push(tag)
    }
    if (next.length !== tags.length) update(next)
  }

  function commit() {
    add([draft])
    setDraft("")
  }

  return (
    <div
      data-slot="tag-input"
      data-disabled={disabled || undefined}
      className={cn(
        "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-card px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--destructive)_55%,transparent)] data-disabled:cursor-not-allowed data-disabled:opacity-55",
        className
      )}
    >
      {name &&
        tags.map((tag) => (
          <input
            key={tag}
            type="hidden"
            name={name}
            value={tag}
            disabled={disabled}
          />
        ))}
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
        {...props}
        disabled={disabled}
        aria-disabled={full || undefined}
        placeholder={tags.length ? undefined : placeholder}
        onChange={(event) => {
          // Everything before the last comma becomes tags; the rest stays as the draft.
          const parts = event.target.value.split(",")
          setDraft(full ? "" : parts.pop()!)
          if (parts.length) add(parts)
        }}
        onBlur={(event) => {
          onBlur?.(event)
          if (!event.defaultPrevented) commit()
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.defaultPrevented) return
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault()
            commit()
          } else if (event.key === "Backspace" && !draft && tags.length) {
            update(tags.slice(0, -1))
          }
        }}
        className="h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] text-foreground outline-none placeholder:text-placeholder disabled:cursor-not-allowed aria-disabled:min-w-4 aria-disabled:caret-transparent pointer-coarse:text-base"
      />
    </div>
  )
}

export { TagInput }
