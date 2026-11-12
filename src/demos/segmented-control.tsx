import { useEffect, useId, useRef, useState, type ComponentType } from "react"

import { SegmentedControl as Clean } from "../../registry/stylebase/ui/segmented-control"
import { SegmentedControl as Classic } from "../../registry/stylebase/ui/segmented-control-classic"

// The preview: a card with three labelled rows – dashboard sections, a compact
// view switch with icons, and an underline billing switch with a badge. After
// mounting, the dashboard row walks through its sections once; touching the
// demo stops the tour.

const css = `
.seg-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.seg-demo__card {
  background: rgb(255, 255, 255); border-radius: 16px; min-width: 0px; padding: 4px 20px;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid;
  box-shadow: rgb(236, 236, 236) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px;
}
.seg-demo__row { justify-items: start; gap: 10px; min-width: 0px; padding: 18px 0px; display: grid; }
.seg-demo__row + .seg-demo__row { border-top: 1px solid rgb(236, 236, 236); }
.seg-demo__label { color: rgb(143, 143, 143); font-size: 12px; font-weight: 500; }
:where(.dark, [data-theme="dark"]) .seg-demo__card { background: rgb(25, 25, 27); box-shadow: rgb(42, 42, 46) 0px 0px 0px 1px; }
:where(.dark, [data-theme="dark"]) .seg-demo__row + .seg-demo__row { border-color: rgb(42, 42, 46); }
.doc-card__preview .seg-demo { grid-template-columns: auto; align-content: start; padding-top: 46px; position: absolute; inset: 0px; }
.doc-card__preview .seg-demo__card { zoom: 0.55; width: 440px; }
.stage:has(.seg-demo) { height: 460px; padding: 48px 32px; }
@media (width <= 760px) {
  .stage:has(.seg-demo) { height: 440px; padding: 52px 12px 16px; }
  .seg-demo__card { padding: 4px 16px; }
}
.seg-demo--clean .seg-demo__card {
  border-radius: 10px; font-family: Inter, InterVariable, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px;
}
.seg-demo--clean .seg-demo__row { gap: 8px; padding: 16px 0px; }
.seg-demo--clean .seg-demo__row + .seg-demo__row { border-top: 0.5px solid rgba(0, 0, 0, 0.06); }
.seg-demo--clean .seg-demo__label { color: rgba(0, 0, 0, 0.45); font-size: 12px; line-height: 16px; }
:where(.dark, [data-theme="dark"]) .seg-demo--clean .seg-demo__card {
  background: rgb(28, 28, 30); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px;
}
:where(.dark, [data-theme="dark"]) .seg-demo--clean .seg-demo__row + .seg-demo__row { border-color: rgba(255, 255, 255, 0.08); }
:where(.dark, [data-theme="dark"]) .seg-demo--clean .seg-demo__label { color: rgba(255, 255, 255, 0.46); }
`

function icon(d: string, strokeWidth: number) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

const LIST = "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"
const BOARD =
  "M5 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4h4a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"
const CALENDAR =
  "M8 3v3M16 3v3M4 9.5h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"

const TOUR = ["analytics", "reports", "notifications", "overview"]

function demo(
  SegmentedControl: typeof Classic,
  classic: boolean
): ComponentType {
  const stroke = classic ? 1.8 : 1.6
  return function SegmentedControlDemo() {
    const id = useId()
    const [section, setSection] = useState("overview")
    const [view, setView] = useState("board")
    const [billing, setBilling] = useState("yearly")
    const timers = useRef<number[]>([])
    const stopTour = () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
    useEffect(() => {
      timers.current = TOUR.map((v, i) =>
        window.setTimeout(() => setSection(v), 1000 + i * 1400)
      )
      return stopTour
    }, [])
    return (
      <div
        className={classic ? "seg-demo" : "seg-demo seg-demo--clean"}
        onPointerDownCapture={stopTour}
        onKeyDownCapture={stopTour}
      >
        <style href="demo-segmented-control" precedence="default">
          {css}
        </style>
        <div className="seg-demo__card">
          <div className="seg-demo__row">
            <span className="seg-demo__label" id={`${id}-section`}>
              Dashboard
            </span>
            <SegmentedControl
              aria-labelledby={`${id}-section`}
              value={section}
              onChange={setSection}
              options={[
                { value: "overview", label: "Overview" },
                { value: "analytics", label: "Analytics" },
                { value: "reports", label: "Reports" },
                { value: "notifications", label: "Notifications", count: 3 },
              ]}
            />
          </div>
          <div className="seg-demo__row">
            <span className="seg-demo__label" id={`${id}-view`}>
              Layout
            </span>
            <SegmentedControl
              aria-labelledby={`${id}-view`}
              size="sm"
              variant="tray"
              value={view}
              onChange={setView}
              options={[
                { value: "list", label: "List", icon: icon(LIST, stroke) },
                { value: "board", label: "Board", icon: icon(BOARD, stroke) },
                {
                  value: "calendar",
                  label: "Calendar",
                  icon: icon(CALENDAR, stroke),
                },
              ]}
            />
          </div>
          <div className="seg-demo__row">
            <span className="seg-demo__label" id={`${id}-billing`}>
              Billing
            </span>
            <SegmentedControl
              aria-labelledby={`${id}-billing`}
              variant="underline"
              value={billing}
              onChange={setBilling}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "yearly", label: "Yearly", badge: "Save 20%" },
              ]}
            />
          </div>
        </div>
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
