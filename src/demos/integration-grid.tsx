import type { ComponentType } from "react"

import { IntegrationGrid } from "../../registry/stylebase/ui/integration-grid"

// The preview: the illustration with its built-in logos and product mark.

const css = `
.integration-grid-demo { width: 100%; }
.stage .integration-grid-demo { width: min(100%, 760px); }
.doc-card__preview .integration-grid-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .integration-grid-demo .ui-ig { width: 100%; }
`

const IntegrationGridDemo: ComponentType = () => (
  <div className="integration-grid-demo">
    <style href="demo-integration-grid" precedence="default">
      {css}
    </style>
    <IntegrationGrid />
  </div>
)

export default { clean: IntegrationGridDemo }
