import { useState } from "react"
import { ArrowRight, Plus, Trash2 } from "lucide-react"

import { Button } from "../registry/spindyzel/ui/button"

const fonts = [
  ["Inter", "font-sans"],
  ["Plus Jakarta Sans", "font-jakarta"],
  ["Geist Pixel", "font-pixel"],
] as const

const variants = [
  "default",
  "outline",
  "secondary",
  "ghost",
  "destructive",
  "link",
] as const

const statuses = [
  ["Failed", "bg-destructive-soft text-destructive"],
  ["Waiting", "bg-warning-soft text-warning"],
  ["Done", "bg-success-soft text-success"],
  ["Running", "bg-info-soft text-info"],
] as const

const swatches = [
  "background",
  "card",
  "popover",
  "primary",
  "muted",
  "border",
  "border-strong",
  "ring",
  "destructive",
  "warning",
  "success",
  "info",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
]

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  )
}

export default function App() {
  const [font, setFont] = useState<(typeof fonts)[number][1]>("font-sans")

  return (
    <main
      className={`mx-auto flex min-h-svh max-w-3xl flex-col gap-10 px-6 py-12 text-[13px] ${font}`}
    >
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">Spindyzel Design System</h1>
        <p className="text-muted-foreground">
          shadcn/ui on Base UI. Press{" "}
          <kbd className="rounded-sm bg-muted px-1 font-mono">d</kbd> to
          toggle dark mode.
        </p>
        <div className="mt-3 flex gap-1">
          {fonts.map(([label, className]) => (
            <Button
              key={className}
              size="sm"
              variant={font === className ? "outline" : "ghost"}
              onClick={() => setFont(className)}
            >
              {label}
            </Button>
          ))}
        </div>
      </header>

      <Section title="Type">
        <div className="grid gap-4 sm:grid-cols-3">
          {fonts.map(([label, className]) => (
            <div
              key={className}
              className={`flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card ${className}`}
            >
              <span className="text-2xl">Spindyzel</span>
              <span className="text-muted-foreground">
                {label} · {className}
              </span>
              <span>0123456789 — The quick brown fox.</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Button">
        <div className="flex flex-wrap items-center gap-2">
          {variants.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="xs" variant="outline">
            xs
          </Button>
          <Button size="sm" variant="outline">
            sm
          </Button>
          <Button variant="outline">default</Button>
          <Button size="lg" variant="outline">
            lg
          </Button>
          <Button variant="outline">
            <Plus data-icon="inline-start" />
            New
          </Button>
          <Button>
            Continue
            <ArrowRight data-icon="inline-end" />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Delete">
            <Trash2 />
          </Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Status">
        <div className="flex flex-wrap gap-2">
          {statuses.map(([label, className]) => (
            <span
              key={label}
              className={`rounded-sm px-1.5 py-0.5 text-xs font-medium ${className}`}
            >
              {label}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Surfaces">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card">
            <span className="font-medium">Card</span>
            <span className="text-muted-foreground">
              bg-card · shadow-card · rounded-xl
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-popover p-4 shadow-popover">
            <span className="font-medium">Popover</span>
            <span className="text-muted-foreground">
              bg-popover · shadow-popover · rounded-xl
            </span>
          </div>
        </div>
      </Section>

      <Section title="Colors">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {swatches.map((name) => (
            <div key={name} className="flex flex-col gap-1.5">
              <div
                className="h-10 rounded-lg shadow-card"
                style={{ background: `var(--${name})` }}
              />
              <span className="font-mono text-[11px] text-muted-foreground">
                {name}
              </span>
            </div>
          ))}
        </div>
      </Section>
    </main>
  )
}
