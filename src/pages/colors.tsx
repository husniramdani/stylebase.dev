import { Example, Page } from "@/components/docs"

const groups = [
  ["Surfaces", ["background", "card", "popover", "muted"]],
  [
    "Text and actions",
    ["foreground", "muted-foreground", "placeholder", "primary", "ring"],
  ],
  ["Borders", ["border", "border-strong"]],
  ["Status", ["destructive", "warning", "success", "info"]],
  ["Charts", ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]],
] as const

const statuses = [
  ["Failed", "bg-destructive-soft text-destructive"],
  ["Waiting", "bg-warning-soft text-warning"],
  ["Done", "bg-success-soft text-success"],
  ["Running", "bg-info-soft text-info"],
] as const

export default function ColorsPage() {
  return (
    <Page
      title="Colors"
      description="Semantic color tokens with light and dark values. Use them as Tailwind classes, like bg-card or text-muted-foreground."
    >
      {groups.map(([title, names]) => (
        <Example
          key={title}
          title={title}
          className="grid grid-cols-3 gap-4 sm:grid-cols-5"
        >
          {names.map((name) => (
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
        </Example>
      ))}
      <Example title="Status pairs: text-* on bg-*-soft">
        {statuses.map(([label, className]) => (
          <span
            key={label}
            className={`rounded-sm px-1.5 py-0.5 text-xs font-medium ${className}`}
          >
            {label}
          </span>
        ))}
      </Example>
    </Page>
  )
}
