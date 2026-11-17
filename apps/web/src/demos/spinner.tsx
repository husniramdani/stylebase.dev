import { useEffect, useState, type ComponentType } from "react"

import { Spinner } from "../../registry/stylebase/ui/spinner"

// The preview: a "Checks" card whose four checks finish one by one (spinner → tick), a Running
// button that turns into Re-run, and the four sizes under it. The run starts over after 7.6s.

const css = `
.spd-demo { --spd-ink: #000000e0; --spd-muted: #00000073; --spd-faint: #00000059; --spd-line: #0000000f; --spd-icon: #00000073; --spd-focus: #0060e2b3; -webkit-font-smoothing: antialiased; grid-template-columns: minmax(0px, 360px); place-content: center; gap: 20px; width: 100%; font-family: Inter, InterVariable, ui-sans-serif, system-ui, sans-serif; display: grid; }
:where(.dark, [data-theme="dark"]) .spd-demo { --spd-ink: #ffffffe6; --spd-muted: #ffffff75; --spd-faint: #ffffff57; --spd-line: #ffffff14; --spd-icon: #ffffff80; --spd-focus: #4d8dffcc; }
.spd-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .spd-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.spd-democ__head { height: 48px; box-shadow: inset 0 -.5px 0 var(--spd-line); justify-content: space-between; align-items: center; gap: 12px; padding: 0px 10px 0px 16px; display: flex; }
.spd-democ__title { align-items: baseline; gap: 8px; font-size: 13px; line-height: 20px; display: flex; }
.spd-democ__title b { color: var(--spd-ink); font-weight: 500; }
.spd-democ__title span { color: var(--spd-muted); font-variant-numeric: tabular-nums; font-size: 12px; }
.spd-btn { box-sizing: border-box; width: 92px; height: 28px; font-style: inherit; font-variant: inherit; font-stretch: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; color: var(--spd-ink); cursor: pointer; -webkit-tap-highlight-color: transparent; background: rgb(255, 255, 255); border: 0px; border-radius: 6px; align-items: center; gap: 6px; padding: 0px 10px 0px 8px; font-size: 13px; font-weight: 500; line-height: 20px; display: inline-flex; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.spd-btn:hover:not([aria-disabled]) { background: rgb(250, 250, 250); }
.spd-btn[aria-disabled] { color: var(--spd-muted); cursor: default; }
.spd-btn:focus-visible { outline: 2px solid var(--spd-focus); outline-offset: 2px; }
.spd-btn__icon { width: 16px; height: 16px; color: var(--spd-icon); place-items: center; display: grid; }
:where(.dark, [data-theme="dark"]) .spd-btn { background: rgba(255, 255, 255, 0.06); box-shadow: rgba(255, 255, 255, 0.12) 0px 0px 0px 0.5px; }
:where(.dark, [data-theme="dark"]) .spd-btn:hover:not([aria-disabled]) { background: rgba(255, 255, 255, 0.1); }
.spd-list { margin: 0px; padding: 4px 0px; list-style: none; display: grid; }
.spd-row { grid-template-columns: 16px minmax(0px, 1fr) auto; align-items: center; column-gap: 10px; height: 40px; padding: 0px 16px; font-size: 13px; line-height: 20px; display: grid; }
.spd-row + .spd-row { box-shadow: inset 0 .5px 0 var(--spd-line); }
.spd-row__icon { width: 16px; height: 16px; color: var(--spd-icon); place-items: center; display: grid; }
.spd-row__name { color: var(--spd-ink); text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
.spd-row__took { min-width: 48px; color: var(--spd-faint); text-align: right; font-variant-numeric: tabular-nums; font-size: 12px; }
.spd-tick { color: var(--spd-icon); animation: 0.24s cubic-bezier(0.22, 1, 0.36, 1) 0s 1 normal both running spd-in; }
@keyframes spd-in { 0% { opacity: 0; scale: 0.6; } }
.spd-sizes { color: var(--spd-muted); justify-content: center; gap: 28px; display: flex; }
.spd-size { justify-items: center; gap: 6px; display: grid; }
.spd-size__box { place-items: center; width: 24px; height: 24px; display: grid; }
.spd-size small { color: var(--spd-faint); font-variant-numeric: tabular-nums; font-size: 11px; line-height: 16px; }
@media (pointer: coarse) {
  .spd-btn { width: 104px; height: 36px; font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) {
  .spd-tick { animation: auto ease 0s 1 normal none running none; }
}
.stage:has(.spd-demo) { height: 480px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.spd-demo) { height: auto; min-height: 480px; padding: 96px 12px 24px; }
}
.doc-card__preview .spd-demo { zoom: 0.6; grid-template-columns: 360px; }
`

// Each check finishes `at` ms into the run
const checks = [
  { name: "Type check", took: "12s", at: 1100 },
  { name: "Lint", took: "8s", at: 1900 },
  { name: "Unit tests", took: "41s", at: 3200 },
  { name: "Eval suite", took: "1m 04s", at: 4300 },
]

function Tick() {
  return (
    <svg
      className="spd-tick"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-label="Passed"
      role="img"
    >
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const SpinnerDemo: ComponentType = () => {
  const [run, setRun] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const timer = window.setInterval(() => {
      const ms = performance.now() - start
      setElapsed(ms)
      if (ms > 7600) {
        setElapsed(0)
        setRun((n) => n + 1)
      }
    }, 100)
    return () => window.clearInterval(timer)
  }, [run])

  const done = checks.filter((check) => elapsed >= check.at).length
  const running = done < checks.length

  return (
    <div className="spd-demo">
      <style href="demo-spinner" precedence="default">
        {css}
      </style>
      <section className="spd-democ" aria-label="Checks">
        <header className="spd-democ__head">
          <span className="spd-democ__title">
            <b>Checks</b>
            <span>
              {done}/{checks.length}
            </span>
          </span>
          <button
            type="button"
            className="spd-btn"
            aria-disabled={running || undefined}
            onClick={() => {
              if (running) return
              setElapsed(0)
              setRun((n) => n + 1)
            }}
          >
            <span className="spd-btn__icon">
              {running ? (
                <Spinner />
              ) : (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
                  <path
                    d="M13 8a5 5 0 1 1-1.5-3.55M13 3v2.5h-2.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </span>
            {running ? "Running" : "Re-run"}
          </button>
        </header>
        <ul className="spd-list">
          {checks.map((check) => {
            const passed = elapsed >= check.at
            return (
              <li
                key={check.name}
                className="spd-row"
                data-done={passed || undefined}
              >
                <span className="spd-row__icon">
                  {passed ? (
                    <Tick />
                  ) : (
                    <Spinner label={`${check.name} running`} />
                  )}
                </span>
                <span className="spd-row__name">{check.name}</span>
                <span className="spd-row__took">
                  {passed ? check.took : ""}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
      <div className="spd-sizes" aria-label="Sizes">
        {[12, 14, 16, 20].map((size) => (
          <span key={size} className="spd-size">
            <span className="spd-size__box">
              <Spinner size={size} />
            </span>
            <small>{size}</small>
          </span>
        ))}
      </div>
    </div>
  )
}

export default { clean: SpinnerDemo }
