import type { ComponentType } from "react"

import { GridBackground } from "../../registry/stylebase/ui/grid-background"

// The preview: a hero panel on the drifting grid, uncovered from the center on first view.

const css = `
.grid-background-demo { -webkit-font-smoothing: antialiased; width: 100%; font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; }
.grid-background-demo__panel { background: #fff; border-radius: 20px; height: 360px; box-shadow: inset 0 0 0 1px #e5e5e5, 0 1px 2px #0000000a; }
.grid-background-demo__inner { text-align: center; flex-direction: column; justify-content: center; align-items: center; height: 100%; padding: 24px; display: flex; }
.grid-background-demo__pill { color: #171717; background: #fff; border-radius: 999px; padding: 4px 11px; font-size: 12px; font-weight: 500; line-height: 16px; box-shadow: inset 0 0 0 1px #e5e5e5, 0 1px 2px #0000000a; }
.grid-background-demo__title { letter-spacing: -0.03em; color: #171717; text-wrap: balance; margin: 16px 0 0; font-size: 32px; font-weight: 600; line-height: 1.15; }
.grid-background-demo__sub { color: #8f8f8f; text-wrap: balance; max-width: 340px; margin: 10px 0 0; font-size: 15px; line-height: 1.5; }
@media (width <= 520px) { .grid-background-demo__title { font-size: 26px; } }
.doc-card__preview .grid-background-demo { position: absolute; inset: 0; }
.doc-card__preview .grid-background-demo__panel { height: 100%; box-shadow: none; background: 0 0; border-radius: 0; }
.doc-card__preview .grid-background-demo__inner { zoom: 0.78; }
:where(.dark, [data-theme="dark"]) .grid-background-demo__panel { background: #1a1a1c; box-shadow: inset 0 0 0 1px #ffffff14; }
:where(.dark, [data-theme="dark"]) .doc-card__preview .grid-background-demo__panel { box-shadow: none; background: 0 0; }
:where(.dark, [data-theme="dark"]) .grid-background-demo__pill { color: #ededed; background: #232326; box-shadow: inset 0 0 0 1px #ffffff14; }
:where(.dark, [data-theme="dark"]) .grid-background-demo__title { color: #ededed; }
`

const GridBackgroundDemo: ComponentType = () => (
  <div className="grid-background-demo">
    <style href="demo-grid-background" precedence="default">
      {css}
    </style>
    <GridBackground className="grid-background-demo__panel">
      <div className="grid-background-demo__inner">
        <span className="grid-background-demo__pill">New</span>
        <h3 className="grid-background-demo__title">Build on a steady grid</h3>
        <p className="grid-background-demo__sub">
          A quiet backdrop that keeps moving, so your hero never feels static.
        </p>
      </div>
    </GridBackground>
  </div>
)

export default { clean: GridBackgroundDemo }
