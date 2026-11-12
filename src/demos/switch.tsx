import type { ComponentType } from "react"

import { Switch as Clean } from "../../registry/stylebase/ui/switch"
import { Switch as Classic } from "../../registry/stylebase/ui/switch-classic"

// The preview: a settings card with four rows and a small switch under it.

const css = `
.sw-demo { display: grid; grid-template-columns: minmax(0, 400px); place-content: center; width: 100%; }
.sw-democ { display: grid; gap: 16px; min-width: 0; }
.sw-democ__rows {
  box-sizing: border-box; display: grid; min-width: 0; padding: 4px 16px; border-radius: 10px; background: #fff;
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
.sw-democ__rows > * { padding: 12px 0; }
.sw-democ__rows > * + * { box-shadow: rgba(0, 0, 0, 0.06) 0 0.5px inset; }
.sw-democ > :last-child { padding-left: 4px; }
:where(.dark, [data-theme="dark"]) .sw-democ__rows {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .sw-democ__rows > * + * { box-shadow: rgba(255, 255, 255, 0.08) 0 0.5px inset; }
.sw-demo--classic .sw-democ__rows { border-radius: 14px; box-shadow: rgb(236, 236, 236) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 1px 2px; }
.sw-demo--classic .sw-democ__rows > * + * { box-shadow: rgb(240, 240, 240) 0 1px inset; }
:where(.dark, [data-theme="dark"]) .sw-demo--classic .sw-democ__rows { box-shadow: rgb(42, 42, 46) 0 0 0 1px; }
:where(.dark, [data-theme="dark"]) .sw-demo--classic .sw-democ__rows > * + * { box-shadow: rgb(38, 38, 42) 0 1px inset; }
.stage:has(.sw-demo) { height: 480px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.sw-demo) { height: auto; min-height: 480px; padding: 120px 12px 24px; }
  .sw-democ__rows { padding: 4px 14px; }
}
.doc-card__preview .sw-demo { zoom: 0.55; grid-template-columns: 400px; }
`

function demo(Switch: typeof Clean, classic: boolean): ComponentType {
  return function SwitchDemo() {
    return (
      <div className="sw-demo">
        <style href="demo-switch" precedence="default">
          {css}
        </style>
        <div className={classic ? "sw-democ sw-demo--classic" : "sw-democ"}>
          <div className="sw-democ__rows">
            <Switch
              placement="end"
              label="Daily digest"
              description="Approvals waiting, runs that finished or failed"
              defaultChecked
            />
            <Switch
              placement="end"
              label="Weekly usage report"
              description="Credits spent and the busiest agents, every Monday"
            />
            <Switch
              placement="end"
              label="Hold pushes at night"
              description="Mobile pushes wait until morning"
              defaultChecked
            />
            <Switch
              placement="end"
              label="Sound on new messages"
              description="Needs the desktop app"
              disabled
            />
          </div>
          <Switch size="sm" label="Compact rows" />
        </div>
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
