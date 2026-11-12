import { useState, type ComponentType, type CSSProperties } from "react"

import { Loading, Skeleton } from "../../registry/stylebase/ui/skeleton"

// The preview: a "Recent runs" card with a Data / Loading switch. Loading (the default) shows five
// skeleton rows in the exact size of the runs; Data shows the runs with their generated marks.

const css = `
.skd-demo { --skd-ink: #000000e0; --skd-muted: #00000073; --skd-faint: #00000059; --skd-line: #0000000f; --skd-focus: #0060e2b3; -webkit-font-smoothing: antialiased; grid-template-columns: minmax(0px, 420px); place-content: center; width: 100%; font-family: Inter, InterVariable, ui-sans-serif, system-ui, sans-serif; display: grid; }
:where(.dark, [data-theme="dark"]) .skd-demo { --skd-ink: #ffffffe6; --skd-muted: #ffffff75; --skd-faint: #ffffff57; --skd-line: #ffffff14; --skd-focus: #4d8dffcc; }
.skd-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .skd-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.skd-democ__head { height: 48px; box-shadow: inset 0 -.5px 0 var(--skd-line); justify-content: space-between; align-items: center; gap: 12px; padding: 0px 10px 0px 16px; display: flex; }
.skd-democ__head h3 { color: var(--skd-ink); margin: 0px; font-size: 13px; font-weight: 500; line-height: 20px; }
.skd-toggle { background: rgba(0, 0, 0, 0.04); border-radius: 8px; gap: 2px; padding: 2px; display: flex; }
.skd-toggle__opt { height: 24px; font-style: inherit; font-variant: inherit; font-stretch: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; color: var(--skd-muted); cursor: pointer; -webkit-tap-highlight-color: transparent; background: 0px 0px; border: 0px; border-radius: 6px; padding: 0px 10px; font-size: 12px; font-weight: 500; line-height: 16px; }
.skd-toggle__opt:hover { color: var(--skd-ink); }
.skd-toggle__opt[aria-pressed="true"] { color: var(--skd-ink); background: rgb(255, 255, 255); box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.08) 0px 1px 2px; }
.skd-toggle__opt:focus-visible { outline: 2px solid var(--skd-focus); outline-offset: 2px; }
:where(.dark, [data-theme="dark"]) .skd-toggle { background: rgba(255, 255, 255, 0.06); }
:where(.dark, [data-theme="dark"]) .skd-toggle__opt[aria-pressed="true"] { box-shadow: none; background: rgba(255, 255, 255, 0.12); }
.skd-list { padding: 4px 0px; display: grid; }
.skd-row { box-sizing: border-box; grid-template-columns: 16px minmax(0px, 1fr) auto; column-gap: 12px; height: 56px; padding: 10px 16px; display: grid; }
.skd-row + .skd-row { box-shadow: inset 0 .5px 0 var(--skd-line); }
.skd-row__mark { place-items: center; width: 16px; height: 16px; margin-top: 2px; display: grid; }
.skd-row__text { min-width: 0px; display: grid; }
.skd-row__title { color: var(--skd-ink); text-overflow: ellipsis; white-space: nowrap; font-size: 13px; line-height: 20px; overflow: hidden; }
.skd-row__meta { color: var(--skd-muted); text-overflow: ellipsis; white-space: nowrap; font-size: 12px; line-height: 16px; overflow: hidden; }
.skd-row__time { min-width: 24px; color: var(--skd-faint); font-variant-numeric: tabular-nums; justify-content: flex-end; padding-top: 2px; font-size: 12px; line-height: 16px; display: flex; }
.skd-mark { grid-template-columns: repeat(3, 3px); grid-auto-rows: 3px; place-content: center; gap: 1.5px; width: 16px; height: 16px; display: grid; }
.skd-mark i { background: var(--skd-mark); opacity: 0; border-radius: 0.75px; }
.skd-mark i[data-on] { opacity: 1; }
@media (pointer: coarse) {
  .skd-toggle__opt { height: 32px; padding: 0px 14px; }
}
.stage:has(.skd-demo) { height: 480px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.skd-demo) { height: auto; min-height: 480px; padding: 96px 12px 24px; }
}
.doc-card__preview .skd-demo { zoom: 0.55; grid-template-columns: 420px; }
`

const runs = [
  {
    id: "research",
    title: "Summarize competitor pricing pages",
    meta: "Research agent · 14 sources",
    time: "2m",
    color: "rgba(0, 96, 226, 0.78)",
  },
  {
    id: "triage",
    title: "Triage new support tickets",
    meta: "Support agent · 23 tickets",
    time: "8m",
    color: "rgba(166, 81, 240, 0.85)",
  },
  {
    id: "review",
    title: "Review pull request #482",
    meta: "Code agent · 6 files",
    time: "21m",
    color: "rgba(19, 179, 160, 0.9)",
  },
  {
    id: "digest",
    title: "Draft the weekly product digest",
    meta: "Writer agent · 1 draft",
    time: "1h",
    color: "rgba(242, 138, 46, 0.9)",
  },
  {
    id: "sync",
    title: "Sync CRM contacts",
    meta: "Ops agent · 312 records",
    time: "3h",
    color: "rgba(95, 200, 138, 0.95)",
  },
]

// Title and meta widths of the skeleton rows, close to the runs they stand in for
const widths = [
  [212, 136],
  [164, 124],
  [176, 104],
  [196, 112],
  [128, 128],
]

// A mirrored 3 × 3 dot pattern seeded from the id, with at least five dots on
function pattern(id: string) {
  let seed = 0
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0
  for (let i = 0; i < 64; i++) {
    const bits = (seed >> (i % 26)) & 63
    const cells = [0, 1, 2].flatMap((row) => {
      const side = (bits >> (row * 2)) & 1
      return [side, (bits >> (row * 2 + 1)) & 1, side]
    })
    if (cells.filter(Boolean).length >= 5) return cells
    seed = (seed * 1103515245 + 12345) >>> 0
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1]
}

function Mark({ id, color }: { id: string; color: string }) {
  return (
    <span
      className="skd-mark"
      style={{ "--skd-mark": color } as CSSProperties}
      aria-hidden
    >
      {pattern(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} />
      ))}
    </span>
  )
}

const SkeletonDemo: ComponentType = () => {
  const [loading, setLoading] = useState(true)

  return (
    <div className="skd-demo">
      <style href="demo-skeleton" precedence="default">
        {css}
      </style>
      <section className="skd-democ" aria-label="Recent runs">
        <header className="skd-democ__head">
          <h3>Recent runs</h3>
          <div className="skd-toggle" role="group" aria-label="Preview state">
            {["Data", "Loading"].map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={(option === "Loading") === loading}
                className="skd-toggle__opt"
                onClick={() => setLoading(option === "Loading")}
              >
                {option}
              </button>
            ))}
          </div>
        </header>
        {loading ? (
          <Loading label="Loading runs" className="skd-list">
            {widths.map(([title, meta], i) => (
              <div key={i} className="skd-row">
                <Skeleton
                  width={16}
                  height={16}
                  radius={4}
                  className="skd-row__mark"
                />
                <span className="skd-row__text">
                  <span className="skd-row__title">
                    <Skeleton line width={title} height={10} />
                  </span>
                  <span className="skd-row__meta">
                    <Skeleton line width={meta} height={8} />
                  </span>
                </span>
                <span className="skd-row__time">
                  <Skeleton line width={20} height={8} />
                </span>
              </div>
            ))}
          </Loading>
        ) : (
          <div className="skd-list">
            {runs.map((run) => (
              <div key={run.id} className="skd-row">
                <span className="skd-row__mark">
                  <Mark id={run.id} color={run.color} />
                </span>
                <span className="skd-row__text">
                  <span className="skd-row__title">{run.title}</span>
                  <span className="skd-row__meta">{run.meta}</span>
                </span>
                <span className="skd-row__time">{run.time}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default { clean: SkeletonDemo }
