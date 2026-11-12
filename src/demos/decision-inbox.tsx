import { useState, type ComponentType } from "react"

import { DecisionInbox as Clean } from "../../registry/stylebase/ui/decision-inbox"
import { DecisionInbox as Classic } from "../../registry/stylebase/ui/decision-inbox-classic"

const css = `
.decision-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .decision-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .decision-demo .ui-di { zoom: 0.56; width: 440px; max-width: none; }
.doc-card__preview .decision-demo .ui-dic { zoom: 0.6; width: 440px; max-width: none; }
`

const decisions = [
  {
    id: "rollout",
    title: "Roll out the new onboarding to everyone?",
    detail: "Test won with +8% activation · 2 weeks of data",
    primary: "Roll out",
    secondary: "Keep testing",
  },
  {
    id: "renewal",
    title: "Renew Figma for the design team?",
    detail: "12 seats · $1,800 per year · renews in 5 days",
    primary: "Renew",
    secondary: "Change seats",
  },
]

function demo(DecisionInbox: typeof Clean): ComponentType {
  return function DecisionInboxDemo() {
    const [key, setKey] = useState(0)
    const [remaining, setRemaining] = useState(decisions.length)
    return (
      <div className="decision-demo">
        <style href="demo-decision-inbox" precedence="default">
          {css}
        </style>
        <DecisionInbox
          key={key}
          decisions={decisions}
          onDecide={() => {
            if (remaining > 1) return setRemaining(remaining - 1)
            window.setTimeout(() => {
              setRemaining(decisions.length)
              setKey((n) => n + 1)
            }, 3200)
          }}
        />
      </div>
    )
  }
}

export default {
  clean: demo(Clean),
  classic: demo(Classic),
}
