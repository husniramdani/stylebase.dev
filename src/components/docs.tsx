import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import registry from "../../registry.json"
import { Button } from "../../registry/spindyzel/ui/button"
import { navigate } from "@/lib/router"
import { cn } from "@/lib/utils"

export function Link({ href, onClick, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (
          !href ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        event.preventDefault()
        navigate(href)
      }}
      {...props}
    />
  )
}

export function CodeBlock({ children }: { children: string }) {
  const [copied, setCopied] = React.useState(false)

  return (
    <div className="flex max-w-full items-center gap-2 rounded-lg bg-muted py-1 pr-1 pl-3 shadow-[inset_0_0_0_0.5px_var(--border)]">
      <code className="min-w-0 flex-1 overflow-x-auto font-mono text-xs whitespace-nowrap [scrollbar-width:none]">
        {children}
      </code>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Copy command"
        onClick={() => {
          navigator.clipboard.writeText(children)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  )
}

// A docs page. With `item`, the title, description and install command come from registry.json.
export function Page({
  item,
  title,
  description,
  children,
}: {
  item?: string
  title?: string
  description?: string
  children: React.ReactNode
}) {
  const meta = registry.items.find((entry) => entry.name === item)

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">
          {title ?? meta?.title}
        </h1>
        <p className="max-w-xl text-muted-foreground">
          {description ?? meta?.description}
        </p>
        {item && (
          <div className="mt-2">
            <CodeBlock>{`pnpm dlx shadcn@latest add @spindyzel/${item}`}</CodeBlock>
          </div>
        )}
      </header>
      {children}
    </article>
  )
}

export function Example({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-xs font-medium text-muted-foreground">{title}</h2>
      <div
        className={cn(
          "flex min-h-28 flex-wrap items-center gap-3 rounded-xl bg-card p-6 shadow-card",
          className
        )}
      >
        {children}
      </div>
    </section>
  )
}
