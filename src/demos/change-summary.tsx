import type { ComponentType } from "react"

import { ChangeSummary as Clean } from "../../registry/stylebase/ui/change-summary"
import { ChangeSummary as Classic } from "../../registry/stylebase/ui/change-summary-classic"

const css = `
.change-demo { grid-template-columns: minmax(0px, 480px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .change-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .change-demo .ui-cs { zoom: 0.6; width: 480px; max-width: none; }
.doc-card__preview .change-demo .ui-csc { zoom: 0.62; width: 480px; max-width: none; }
`

function demo(ChangeSummary: typeof Clean): ComponentType {
  return function ChangeSummaryDemo() {
    return (
      <div className="change-demo">
        <style href="demo-change-summary" precedence="default">
          {css}
        </style>
        <ChangeSummary
          period="This week"
          changes={[
            { label: "Active users", change: "Up 6.1% to 18.2K", tone: "good" },
            {
              label: "Activation",
              change: "Climbed to 41%, up 3 pts",
              tone: "good",
            },
            {
              label: "Churn",
              change: "Down to 2.1% from 2.6%",
              tone: "good",
              direction: "down",
            },
            {
              label: "Support tickets",
              change: "Up 14% to 312",
              tone: "bad",
              direction: "up",
            },
          ]}
        />
      </div>
    )
  }
}

export default { clean: demo(Clean), classic: demo(Classic) }
