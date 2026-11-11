import {
  hairline,
  Page,
  TokenList,
  TokenRow,
  formatValue,
  useThemeClass,
} from "@/components/docs"
import { cn } from "@/lib/utils"

// text: "Aa" in the color. on: "Aa" in the color on --primary. border: an outlined box. fill: a solid box.
type Kind = "text" | "on" | "border" | "fill"

const groups: [string, [string, string, Kind][]][] = [
  [
    "Text",
    [
      ["Foreground", "foreground", "text"],
      ["Muted foreground", "muted-foreground", "text"],
      ["Placeholder", "placeholder", "text"],
    ],
  ],
  [
    "Surfaces",
    [
      ["Background", "background", "fill"],
      ["Card", "card", "fill"],
      ["Muted", "muted", "fill"],
      ["Popover", "popover", "fill"],
    ],
  ],
  [
    "Borders",
    [
      ["Border", "border", "border"],
      ["Border strong", "border-strong", "border"],
    ],
  ],
  [
    "Actions",
    [
      ["Primary", "primary", "fill"],
      ["Primary foreground", "primary-foreground", "on"],
      ["Ring", "ring", "fill"],
    ],
  ],
  [
    "Status",
    ["destructive", "warning", "success", "info"].flatMap((name) => {
      const label = name[0].toUpperCase() + name.slice(1)
      return [
        [label, name, "text"],
        [`${label} soft`, `${name}-soft`, "fill"],
      ] as [string, string, Kind][]
    }),
  ],
  ["Charts", [1, 2, 3, 4, 5].map((n) => [`Chart ${n}`, `chart-${n}`, "fill"])],
]

function Swatch({ name, kind }: { name: string; kind: Kind }) {
  const color = `var(--sui-${name})`
  const base =
    "grid size-8 place-items-center rounded-[8px] text-sm leading-none font-medium"

  if (kind === "text" || kind === "on")
    return (
      <div
        className={cn(
          base,
          kind === "text" ? "bg-card" : "bg-primary",
          hairline
        )}
        style={{ color }}
      >
        Aa
      </div>
    )

  if (kind === "border")
    return (
      <div
        className={cn(base, "bg-card")}
        style={{ boxShadow: `inset 0 0 0 1px ${color}` }}
      />
    )

  return <div className={cn(base, hairline)} style={{ background: color }} />
}

export default function ColorsPage() {
  useThemeClass()
  const style = getComputedStyle(document.documentElement)

  return (
    <Page title="Colors">
      <div className="flex flex-col gap-6">
        {groups.map(([title, colors]) => (
          <TokenList key={title} title={title}>
            {colors.map(([label, name, kind]) => (
              <TokenRow
                key={name}
                preview={<Swatch name={name} kind={kind} />}
                name={label}
                token={`--sui-${name}`}
                value={formatValue(style.getPropertyValue(`--sui-${name}`))}
              />
            ))}
          </TokenList>
        ))}
      </div>
    </Page>
  )
}
