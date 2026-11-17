import type { ComponentType } from "react"

import { LeadSourcing } from "../../registry/stylebase/ui/lead-sourcing"

// The preview: the illustration on its own, with the shine running along the line.

const css = `
.lead-sourcing-demo { width: 100%; }
.stage .lead-sourcing-demo { width: min(100%, 560px); }
.doc-card__preview .lead-sourcing-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .lead-sourcing-demo .ui-ls { width: auto; height: 100%; }
`

const LeadSourcingDemo: ComponentType = () => (
  <div className="lead-sourcing-demo">
    <style href="demo-lead-sourcing" precedence="default">
      {css}
    </style>
    <LeadSourcing />
  </div>
)

export default { clean: LeadSourcingDemo }
