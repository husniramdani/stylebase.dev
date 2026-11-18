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
export type Kind = "text" | "on" | "border" | "fill"

export const colorGroups: [string, [string, string, Kind][]][] = [
  [
    "Text",
    [
      ["Main", "main", "text"],
      ["Muted", "muted", "text"],
      ["Placeholder", "placeholder", "text"],
    ],
  ],
  [
    "Surfaces",
    [
      ["Surface", "surface", "fill"],
      ["Subtle", "subtle", "fill"],
      ["Overlay", "overlay", "fill"],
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
      ["On primary", "on-primary", "on"],
      ["Focus", "focus", "fill"],
    ],
  ],
  [
    "Status",
    ["danger", "warning", "success", "info"].flatMap((name) => {
      const label = name[0].toUpperCase() + name.slice(1)
      return [
        [label, name, "text"],
        [`${label} soft`, `${name}-soft`, "fill"],
      ] as [string, string, Kind][]
    }),
  ],
  [
    "Palette",
    [
      "blue",
      "green",
      "amber",
      "orange",
      "red",
      "pink",
      "purple",
      "teal",
      "cyan",
    ].map((name) => [name[0].toUpperCase() + name.slice(1), name, "fill"]),
  ],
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
          kind === "text" ? "bg-surface" : "bg-primary",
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
        className={cn(base, "bg-surface")}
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
        {colorGroups.map(([title, colors]) => (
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
