import {
  createElement,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
} from "react"

import { Popover } from "../../registry/stylebase/ui/popover"

// The preview: a weekly digest row whose schedule button opens a popover with three plans,
// Cancel and Save, and an info button in the footer with a short explanation above it.
// The schedule popover starts open on the stage and closed in a related card.

// The tip's own type and padding outrank the popover card's (its style can load after this one)
const css = `
.pop-demo { --pop-demo-focus: #0060e2b3; width: 100%; font-family: var(--sb-font,"Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif); color: rgba(0, 0, 0, 0.88); -webkit-font-smoothing: antialiased; grid-template-columns: minmax(0px, 420px); place-content: center; font-size: 13px; line-height: 20px; display: grid; }
:where(.dark, [data-theme="dark"]) .pop-demo { --pop-demo-focus: #4d8dffcc; color: rgba(255, 255, 255, 0.9); }
.pop-demo__card { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.pop-demo__row { align-items: center; gap: 16px; padding: 14px 14px 14px 16px; display: flex; }
.pop-demo__text { flex: 1 1 0%; min-width: 0px; display: grid; }
.pop-demo__name { color: rgb(0, 0, 0); font-weight: 500; }
.pop-demo__meta { color: rgba(0, 0, 0, 0.45); font-size: 12px; line-height: 16px; }
.pop-demo__anchor { flex: 0 0 auto; display: inline-flex; position: relative; }
.pop-demo__foot { color: rgba(0, 0, 0, 0.45); align-items: center; gap: 4px; height: 36px; padding: 0px 16px; font-size: 12px; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px 0.5px inset; }
.pop-demo__button { height: 28px; font-style: inherit; font-variant: inherit; font-stretch: inherit; font-size: inherit; line-height: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; white-space: nowrap; color: rgb(0, 0, 0); cursor: pointer; background: rgb(255, 255, 255); border: 0px; border-radius: 6px; justify-content: center; align-items: center; gap: 6px; margin: 0px; padding: 0px 10px; font-weight: 500; display: inline-flex; box-shadow: rgba(0, 0, 0, 0.08) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.pop-demo__button:has(svg) { padding-left: 8px; }
.pop-demo__button svg { color: rgba(0, 0, 0, 0.447); }
.pop-demo__button:hover, .pop-demo__button[aria-expanded="true"] { box-shadow: rgba(0, 0, 0, 0.14) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.12) 0px 1px 1px -1px, rgba(0, 0, 0, 0.06) 0px 1px 2px; }
.pop-demo__button--primary { box-shadow: none; color: rgb(252, 252, 252); background: rgba(0, 0, 0, 0.88); }
.pop-demo__button--primary:hover { box-shadow: none; background: rgba(0, 0, 0, 0.78); }
.pop-demo__info { color: rgba(0, 0, 0, 0.4); cursor: pointer; background: 0px 0px; border: 0px; border-radius: 50%; place-items: center; width: 20px; height: 20px; margin: 0px; padding: 0px; display: grid; }
.pop-demo__info:hover, .pop-demo__info[aria-expanded="true"] { color: rgba(0, 0, 0, 0.88); }
.pop-demo :is(.pop-demo__button, .pop-demo__info):focus-visible { outline: 2px solid var(--pop-demo-focus); outline-offset: 2px; }
.pop-demo__form { gap: 14px; display: grid; }
.pop-demo__options { gap: 2px; margin: 0px -6px; display: grid; }
.pop-demo__option { cursor: pointer; border-radius: 8px; align-items: center; gap: 10px; padding: 6px; display: flex; }
.pop-demo__option:hover { background: rgba(0, 0, 0, 0.03); }
.pop-demo__option:has(:checked) { background: rgba(0, 0, 0, 0.043); }
.pop-demo__option > svg { color: rgba(0, 0, 0, 0.45); flex: 0 0 auto; }
.pop-demo__option input { opacity: 0; pointer-events: none; position: absolute; }
.pop-demo__option:has(:focus-visible) { outline: 2px solid var(--pop-demo-focus); outline-offset: -2px; }
.pop-demo__option:has(:checked)::after { content: ""; background: rgba(0, 0, 0, 0.88); border-radius: 50%; flex: 0 0 auto; width: 6px; height: 6px; margin-right: 4px; }
.pop-demo__actions { justify-content: flex-end; gap: 8px; display: flex; }
.pop-demo .ui-popc.pop-demo__tip { color: rgba(0, 0, 0, 0.61); padding: 10px 12px; font-size: 12px; line-height: 17px; }
:where(.dark, [data-theme="dark"]) .pop-demo__card { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .pop-demo__name { color: rgb(255, 255, 255); }
:where(.dark, [data-theme="dark"]) .pop-demo :is(.pop-demo__meta, .pop-demo__foot, .pop-demo__info, .pop-demo__option > svg, .pop-demo__button svg) { color: rgba(255, 255, 255, 0.46); }
:where(.dark, [data-theme="dark"]) .pop-demo__foot { box-shadow: rgba(255, 255, 255, 0.08) 0px 0.5px inset; }
:where(.dark, [data-theme="dark"]) .pop-demo__button { color: rgba(255, 255, 255, 0.9); background: rgb(31, 31, 34); box-shadow: rgba(255, 255, 255, 0.14) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .pop-demo__button--primary { box-shadow: none; color: rgb(17, 17, 19); background: rgb(244, 244, 245); }
:where(.dark, [data-theme="dark"]) .pop-demo__info:is(:hover, [aria-expanded="true"]) { color: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) .pop-demo__option:hover { background: rgba(255, 255, 255, 0.04); }
:where(.dark, [data-theme="dark"]) .pop-demo__option:has(:checked) { background: rgba(255, 255, 255, 0.07); }
:where(.dark, [data-theme="dark"]) .pop-demo__option:has(:checked)::after { background: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) .pop-demo .ui-popc.pop-demo__tip { color: rgba(255, 255, 255, 0.62); }
.stage:has(.pop-demo) { align-items: start; height: 520px; padding: 72px 24px 40px; }
@media (width <= 560px) {
  .stage:has(.pop-demo) { height: auto; min-height: 520px; padding: 120px 12px 24px; }
  .pop-demo__row { flex-wrap: wrap; }
}
@media (pointer: coarse) {
  .pop-demo__button { height: 36px; }
  .pop-demo__info { width: 32px; height: 32px; margin: -6px; }
}
.doc-card__preview .pop-demo { zoom: 0.55; grid-template-columns: 420px; }
`

// Hugeicons glyphs, drawn the way their React icon component draws them
type Glyph = readonly (readonly [string, Record<string, string>])[]
const round = { strokeLinecap: "round", strokeLinejoin: "round" } as const
const path = (d: string) => ["path", { d, ...round }] as const

function Icon({
  icon,
  size,
  strokeWidth,
}: {
  icon: Glyph
  size: number
  strokeWidth: number
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      color="currentColor"
      className=""
      strokeWidth={strokeWidth}
      stroke="currentColor"
    >
      {icon.map(([tag, attrs], i) =>
        createElement(tag, {
          ...attrs,
          key: i,
          stroke: "currentColor",
          strokeWidth,
        })
      )}
    </svg>
  )
}

const CalendarIcon: Glyph = [
  path("M16 2V6M8 2V6"),
  path(
    "M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z"
  ),
  path("M3 10H21"),
  path(
    "M12.1258 14H12.0008M12.1258 18H12.0008M7.625 14H7.5M7.625 18H7.5M16.625 14H16.5M12.2508 14C12.2508 14.1381 12.1389 14.25 12.0008 14.25C11.8628 14.25 11.7508 14.1381 11.7508 14C11.7508 13.8619 11.8628 13.75 12.0008 13.75C12.1389 13.75 12.2508 13.8619 12.2508 14ZM12.2508 18C12.2508 18.1381 12.1389 18.25 12.0008 18.25C11.8628 18.25 11.7508 18.1381 11.7508 18C11.7508 17.8619 11.8628 17.75 12.0008 17.75C12.1389 17.75 12.2508 17.8619 12.2508 18ZM7.75 14C7.75 14.1381 7.63807 14.25 7.5 14.25C7.36193 14.25 7.25 14.1381 7.25 14C7.25 13.8619 7.36193 13.75 7.5 13.75C7.63807 13.75 7.75 13.8619 7.75 14ZM7.75 18C7.75 18.1381 7.63807 18.25 7.5 18.25C7.36193 18.25 7.25 18.1381 7.25 18C7.25 17.8619 7.36193 17.75 7.5 17.75C7.63807 17.75 7.75 17.8619 7.75 18ZM16.75 14C16.75 14.1381 16.6381 14.25 16.5 14.25C16.3619 14.25 16.25 14.1381 16.25 14C16.25 13.8619 16.3619 13.75 16.5 13.75C16.6381 13.75 16.75 13.8619 16.75 14Z"
  ),
]
const SunIcon: Glyph = [
  path(
    "M16.9991 12C16.9991 14.7614 14.7605 17 11.9991 17C9.23766 17 6.99908 14.7614 6.99908 12C6.99908 9.23858 9.23766 7 11.9991 7C14.7605 7 16.9991 9.23858 16.9991 12Z"
  ),
  path(
    "M12.1247 3.25H11.9997M12.1242 20.75H11.9992M20.75 12.125V12M3.25 12.125V12M18.2752 5.90098L18.1868 5.81259M5.90051 18.275L5.81212 18.1866M18.0987 18.2756L18.187 18.1872M5.72429 5.9012L5.81267 5.81282M12.2497 3.25C12.2497 3.38807 12.1378 3.5 11.9997 3.5C11.8616 3.5 11.7497 3.38807 11.7497 3.25C11.7497 3.11193 11.8616 3 11.9997 3C12.1378 3 12.2497 3.11193 12.2497 3.25ZM12.2492 20.75C12.2492 20.8881 12.1373 21 11.9992 21C11.8611 21 11.7492 20.8881 11.7492 20.75C11.7492 20.6119 11.8611 20.5 11.9992 20.5C12.1373 20.5 12.2492 20.6119 12.2492 20.75ZM20.75 12.25C20.6119 12.25 20.5 12.1381 20.5 12C20.5 11.8619 20.6119 11.75 20.75 11.75C20.8881 11.75 21 11.8619 21 12C21 12.1381 20.8881 12.25 20.75 12.25ZM3.25 12.25C3.11193 12.25 3 12.1381 3 12C3 11.8619 3.11193 11.75 3.25 11.75C3.38807 11.75 3.5 11.8619 3.5 12C3.5 12.1381 3.38807 12.25 3.25 12.25ZM18.3636 5.98937C18.266 6.087 18.1077 6.087 18.01 5.98937C17.9124 5.89174 17.9124 5.73345 18.01 5.63582C18.1077 5.53819 18.266 5.53819 18.3636 5.63582C18.4612 5.73345 18.4612 5.89174 18.3636 5.98937ZM5.9889 18.3634C5.89127 18.461 5.73297 18.461 5.63534 18.3634C5.53771 18.2658 5.53771 18.1075 5.63534 18.0099C5.73297 17.9122 5.89127 17.9122 5.9889 18.0099C6.08653 18.1075 6.08653 18.2658 5.9889 18.3634ZM18.0103 18.364C17.9126 18.2663 17.9126 18.108 18.0103 18.0104C18.1079 17.9128 18.2662 17.9128 18.3638 18.0104C18.4614 18.108 18.4614 18.2663 18.3638 18.364C18.2662 18.4616 18.1079 18.4616 18.0103 18.364ZM5.6359 5.98959C5.53827 5.89196 5.53827 5.73367 5.6359 5.63604C5.73353 5.53841 5.89182 5.53841 5.98945 5.63604C6.08708 5.73367 6.08708 5.89196 5.98945 5.98959C5.89182 6.08722 5.73353 6.08722 5.6359 5.98959Z"
  ),
]
const BriefcaseIcon: Glyph = [
  path(
    "M2.00127 8.5L1.99911 13.997C1.99782 17.2979 1.99717 18.9484 3.02235 19.974C4.04754 20.9996 5.69801 20.9996 8.99895 20.9997L15 20.9998C18.2994 20.9999 19.949 21 20.9741 19.9751C21.9992 18.9502 21.9996 17.3005 22.0002 14.0012L22.0013 8.5"
  ),
  path(
    "M8.49857 6.5C8.49857 5.09554 8.49857 4.39331 8.83563 3.88886C8.98154 3.67048 9.16904 3.48298 9.38743 3.33706C9.89187 3 10.5941 3 11.9986 3C13.403 3 14.1053 3 14.6097 3.33706C14.8281 3.48298 15.0156 3.67048 15.1615 3.88886C15.4986 4.39331 15.4986 5.09554 15.4986 6.5"
  ),
  path(
    "M19.998 6.50016L3.99885 6.5C2.8944 6.50007 1.99876 7.39568 1.99866 8.50013C1.99876 10.7091 3.79005 12.5004 5.99901 12.5006H17.9978C20.2068 12.5005 21.998 10.7093 21.9981 8.5003C21.998 7.39582 21.1024 6.50023 19.998 6.50016Z"
  ),
  path(
    "M9.99857 12.5V13.5C9.99857 13.965 9.99857 14.1975 10.0497 14.3882C10.1884 14.9059 10.5927 15.3102 11.1103 15.4489C11.3011 15.5 11.5336 15.5 11.9986 15.5C12.4636 15.5 12.696 15.5 12.8868 15.4489C13.4044 15.3102 13.8088 14.9059 13.9475 14.3882C13.9986 14.1975 13.9986 13.965 13.9986 13.5V12.5"
  ),
]
const MondayIcon: Glyph = [
  path("M16 2V6M8 2V6"),
  path(
    "M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z"
  ),
  path("M3 10H21"),
  path(
    "M10 18.5002L9.99999 13.8474C9.99999 13.6557 9.86325 13.5002 9.69458 13.5002H9M14 18.4983L15.4855 13.8923C15.4951 13.8626 15.5 13.8315 15.5 13.8002C15.5 13.6346 15.3657 13.5002 15.2 13.5002L13 13.5"
  ),
]
const InfoIcon: Glyph = [
  ["circle", { cx: "12", cy: "12", r: "10", ...round }],
  path("M12 16V12"),
  path(
    "M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z"
  ),
]

const plans = [
  { id: "daily", label: "Every day", hint: "At 9:00", icon: SunIcon },
  {
    id: "weekdays",
    label: "Weekdays",
    hint: "Monday to Friday, 9:00",
    icon: BriefcaseIcon,
  },
  {
    id: "weekly",
    label: "Every Monday",
    hint: "Covers the week before",
    icon: MondayIcon,
  },
]

const PopoverDemo: ComponentType = () => {
  const root = useRef<HTMLDivElement>(null)
  const [saved, setSaved] = useState("weekly")
  const [draft, setDraft] = useState("weekly")
  const [open, setOpen] = useState(true)
  const [tip, setTip] = useState(false)

  // A related card shows the row closed
  useLayoutEffect(() => {
    if (root.current?.closest(".doc-card__preview")) setOpen(false)
  }, [])

  const plan = plans.find((p) => p.id === saved) ?? plans[0]
  const cancel = () => {
    setOpen(false)
    setDraft(saved)
  }

  return (
    <div ref={root} className="pop-demo">
      <style href="demo-popover" precedence="default">
        {css}
      </style>
      <section className="pop-demo__card" aria-label="Weekly digest">
        <div className="pop-demo__row">
          <span className="pop-demo__text">
            <span className="pop-demo__name">Weekly digest</span>
            <span className="pop-demo__meta">
              Sums up merged pull requests and posts them to #eng-updates
            </span>
          </span>
          <span className="pop-demo__anchor">
            <button
              type="button"
              className="pop-demo__button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => (open ? cancel() : setOpen(true))}
            >
              <Icon icon={CalendarIcon} size={16} strokeWidth={1.5} />
              {plan.label}
            </button>
            <Popover
              open={open}
              onClose={cancel}
              align="end"
              width={280}
              title="Schedule"
              description="The digest runs on its own and posts when it's done."
            >
              <form
                className="pop-demo__form"
                onSubmit={(e) => {
                  e.preventDefault()
                  setSaved(draft)
                  setOpen(false)
                }}
              >
                <div
                  className="pop-demo__options"
                  role="radiogroup"
                  aria-label="How often"
                >
                  {plans.map((p) => (
                    <label key={p.id} className="pop-demo__option">
                      <input
                        type="radio"
                        name="pop-demo-plan"
                        value={p.id}
                        checked={draft === p.id}
                        onChange={() => setDraft(p.id)}
                      />
                      <Icon icon={p.icon} size={16} strokeWidth={1.5} />
                      <span className="pop-demo__text">
                        <span>{p.label}</span>
                        <span className="pop-demo__meta">{p.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="pop-demo__actions">
                  <button
                    type="button"
                    className="pop-demo__button"
                    onClick={cancel}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="pop-demo__button pop-demo__button--primary"
                  >
                    Save
                  </button>
                </div>
              </form>
            </Popover>
          </span>
        </div>
        <div className="pop-demo__foot">
          <span>About 40 credits a run</span>
          <span className="pop-demo__anchor">
            <button
              type="button"
              className="pop-demo__info"
              aria-label="How credits are counted"
              aria-haspopup="dialog"
              aria-expanded={tip}
              onClick={() => setTip((on) => !on)}
            >
              <Icon icon={InfoIcon} size={14} strokeWidth={1.6} />
            </button>
            <Popover
              open={tip}
              onClose={() => setTip(false)}
              side="top"
              align="center"
              width={240}
              aria-label="How credits are counted"
              className="pop-demo__tip"
            >
              A run costs what its model reads and writes. Longer weeks with
              more pull requests cost a little more.
            </Popover>
          </span>
        </div>
      </section>
    </div>
  )
}

export default { clean: PopoverDemo }
