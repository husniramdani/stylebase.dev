import type { ComponentType } from "react"

import { CoverFlow } from "../../registry/stylebase/ui/cover-flow"

// The preview: ten soft gradients, opening on the fifth.

const css = `
.cf-demo { grid-template-columns: minmax(0px, 1fr); width: 100%; max-width: 980px; margin: 0px auto; display: grid; }
.cf-demo__gradient { width: 100%; height: 100%; }
.doc-card__preview .cf-demo { place-content: center; max-width: none; padding-top: 26px; position: absolute; inset: 0px; }
.doc-card__preview .cf-demo .ui-cf { zoom: 0.62; pointer-events: none; }
.doc-card__preview .cf-demo .ui-cf__footer { display: none; }
.stage:has(.cf-demo) { height: 580px; padding-left: 0px; padding-right: 0px; }
@media (width <= 760px) { .stage:has(.cf-demo) { height: 520px; } }
`

const items = (
  [
    ["Stone", "#f4f4f5", "#d4d4d8"],
    ["Mint", "#f0fbf7", "#b6e4d3"],
    ["Sky", "#eff6ff", "#bcd6fb"],
    ["Sage", "#f0f7f2", "#bfdcc8"],
    ["Blush", "#fdf2f8", "#f5b5d6"],
    ["Sand", "#fdfaf3", "#ead9b8"],
    ["Lilac", "#f5f3ff", "#cdc3f5"],
    ["Ice", "#f0faff", "#b8e0f0"],
    ["Peach", "#fff7ed", "#f6c9a4"],
    ["Mist", "#f8fafc", "#cbd5e1"],
  ] as const
).map(([title, from, to]) => ({
  id: title,
  title,
  subtitle: `${from} → ${to}`.toUpperCase(),
  cover: (
    <div
      className="cf-demo__gradient"
      style={{ background: `linear-gradient(160deg, ${from}, ${to})` }}
    />
  ),
}))

const CoverFlowDemo: ComponentType = () => (
  <div className="cf-demo">
    <style href="demo-cover-flow" precedence="default">
      {css}
    </style>
    <CoverFlow
      items={items}
      defaultIndex={4}
      itemWidth={240}
      itemHeight={320}
      aria-label="Gradient collection"
    />
  </div>
)

export default { clean: CoverFlowDemo }
