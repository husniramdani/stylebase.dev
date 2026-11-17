import { createElement, type ComponentType } from "react"

import { Button } from "../../registry/stylebase/ui/button"
import {
  EmptyState,
  type HugeIcon,
} from "../../registry/stylebase/ui/empty-state"

// The preview: an empty Schedules page with its first action, and a side panel
// with nothing open – the bare, tall empty state.

const css = `
.est-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.est-democ { -webkit-font-smoothing: antialiased; gap: 12px; min-width: 0px; font-family: Inter, ui-sans-serif, system-ui, sans-serif; display: grid; }
.est-democ__label { letter-spacing: 0.5px; text-transform: uppercase; color: rgba(0, 0, 0, 0.61); align-items: center; gap: 6px; margin: 0px 0px 10px 2px; font-size: 10px; font-weight: 500; line-height: 16px; display: flex; }
.est-democ__count { color: rgba(0, 0, 0, 0.27); }
.est-democ__panel { background: rgb(255, 255, 255); border-radius: 10px; grid-template-rows: 40px 132px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.est-democ__panel-head { color: rgba(0, 0, 0, 0.88); align-items: center; padding: 0px 14px; font-size: 13px; font-weight: 500; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px -0.5px inset; }
.est-democ__panel-body { min-height: 0px; padding: 0px 16px; }
:where(.dark, [data-theme="dark"]) .est-democ__label { color: rgba(255, 255, 255, 0.62); }
:where(.dark, [data-theme="dark"]) .est-democ__count { color: rgba(255, 255, 255, 0.28); }
:where(.dark, [data-theme="dark"]) .est-democ__panel { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .est-democ__panel-head { color: rgba(255, 255, 255, 0.9); box-shadow: rgba(255, 255, 255, 0.08) 0px -0.5px inset; }
.stage:has(.est-demo) { height: 580px; padding: 32px 24px; }
@media (width <= 560px) {
  .stage:has(.est-demo) { height: auto; min-height: 580px; padding: 96px 12px 24px; }
}
.doc-card__preview .est-demo { zoom: 0.5; grid-template-columns: 440px; }
`

// Icons: Hugeicons Free (MIT), as the icon objects the empty state draws
const Calendar03Icon: HugeIcon = [
  [
    "path",
    {
      d: "M16 2V6M8 2V6",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "0",
    },
  ],
  [
    "path",
    {
      d: "M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "1",
    },
  ],
  [
    "path",
    {
      d: "M3 10H21",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "2",
    },
  ],
  [
    "path",
    {
      d: "M12.1258 14H12.0008M12.1258 18H12.0008M7.625 14H7.5M7.625 18H7.5M16.625 14H16.5M12.2508 14C12.2508 14.1381 12.1389 14.25 12.0008 14.25C11.8628 14.25 11.7508 14.1381 11.7508 14C11.7508 13.8619 11.8628 13.75 12.0008 13.75C12.1389 13.75 12.2508 13.8619 12.2508 14ZM12.2508 18C12.2508 18.1381 12.1389 18.25 12.0008 18.25C11.8628 18.25 11.7508 18.1381 11.7508 18C11.7508 17.8619 11.8628 17.75 12.0008 17.75C12.1389 17.75 12.2508 17.8619 12.2508 18ZM7.75 14C7.75 14.1381 7.63807 14.25 7.5 14.25C7.36193 14.25 7.25 14.1381 7.25 14C7.25 13.8619 7.36193 13.75 7.5 13.75C7.63807 13.75 7.75 13.8619 7.75 14ZM7.75 18C7.75 18.1381 7.63807 18.25 7.5 18.25C7.36193 18.25 7.25 18.1381 7.25 18C7.25 17.8619 7.36193 17.75 7.5 17.75C7.63807 17.75 7.75 17.8619 7.75 18ZM16.75 14C16.75 14.1381 16.6381 14.25 16.5 14.25C16.3619 14.25 16.25 14.1381 16.25 14C16.25 13.8619 16.3619 13.75 16.5 13.75C16.6381 13.75 16.75 13.8619 16.75 14Z",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "3",
    },
  ],
]
const Activity01Icon: HugeIcon = [
  [
    "path",
    {
      d: "M4.31802 19.682C3 18.364 3 16.2426 3 12C3 7.75736 3 5.63604 4.31802 4.31802C5.63604 3 7.75736 3 12 3C16.2426 3 18.364 3 19.682 4.31802C21 5.63604 21 7.75736 21 12C21 16.2426 21 18.364 19.682 19.682C18.364 21 16.2426 21 12 21C7.75736 21 5.63604 21 4.31802 19.682Z",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "0",
    },
  ],
  [
    "path",
    {
      d: "M7 14L9.79289 11.2071C10.1834 10.8166 10.8166 10.8166 11.2071 11.2071L12.7929 12.7929C13.1834 13.1834 13.8166 13.1834 14.2071 12.7929L17 10",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "1",
    },
  ],
]
const PlusSignIcon: HugeIcon = [
  [
    "path",
    {
      d: "M12 4V20M20 12H4",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      strokeWidth: "1.5",
      key: "0",
    },
  ],
]

const plus = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={15}
    height={15}
    viewBox="0 0 24 24"
    fill="none"
    color="currentColor"
    className=""
    strokeWidth={1.9}
    stroke="currentColor"
  >
    {PlusSignIcon.map(([tag, attrs]) =>
      createElement(tag, {
        ...attrs,
        strokeWidth: 1.9,
        stroke: "currentColor",
        key: attrs.key,
      })
    )}
  </svg>
)

const EmptyStateDemo: ComponentType = () => (
  <div className="est-demo">
    <style href="demo-empty-state" precedence="default">
      {css}
    </style>
    <div className="est-democ">
      <section className="est-democ__page" aria-label="Schedules">
        <h3 className="est-democ__label">
          Schedules <span className="est-democ__count">0</span>
        </h3>
        <EmptyState
          icon={Calendar03Icon}
          title="No schedules yet"
          text="Runs you ask an agent to repeat show up here, with their next time."
          action={
            <Button variant="secondary" size="sm" icon={plus}>
              New schedule
            </Button>
          }
        />
      </section>
      <aside className="est-democ__panel" aria-label="Run details">
        <div className="est-democ__panel-head">Run details</div>
        <div className="est-democ__panel-body">
          <EmptyState
            bare
            tall
            icon={Activity01Icon}
            title="Nothing open"
            text="Pick a run to see its steps, tokens and cost."
          />
        </div>
      </aside>
    </div>
  </div>
)

export default { clean: EmptyStateDemo }
