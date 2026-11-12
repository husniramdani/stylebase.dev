import type { ComponentType } from "react"

import { IntegrationBeam } from "../../registry/stylebase/ui/integration-beam"

// The preview: the default tools beaming into the hub on a dotted grid that
// fades out towards the edges.

const css = `
.integration-beam-demo { width: 100%; }
.integration-beam-demo .ui-ibm { width: min(100%, 620px); margin: 0px auto; }
.stage .integration-beam-demo, .doc-card__preview .integration-beam-demo { --ib-demo-dot: #00000013; border-radius: inherit; background-image: radial-gradient(circle, var(--ib-demo-dot) 1px, transparent 1.4px); background-position: 50% center; background-size: 18px 18px; place-items: center; width: auto; padding: 52px 24px; display: grid; position: absolute; inset: 0px; overflow: hidden; }
.stage .integration-beam-demo::before, .doc-card__preview .integration-beam-demo::before { content: ""; background: radial-gradient(ellipse 70% 70% at 50% 50%, transparent 40%, var(--doc-preview) 100%); pointer-events: none; position: absolute; inset: 0px; }
:where(.dark, [data-theme="dark"]) .integration-beam-demo { --ib-demo-dot: #ffffff0f; }
.doc-card__preview .integration-beam-demo { padding: 40px 0px 8px; }
.doc-card__preview .integration-beam-demo .ui-ibm { zoom: 0.52; width: 520px; }
@media (width <= 760px) {
  .stage:has(.integration-beam-demo) { height: 460px; min-height: 0px; }
  .stage .integration-beam-demo { padding: 56px 16px 40px; }
}
`

const IntegrationBeamDemo: ComponentType = () => (
  <div className="integration-beam-demo">
    <style href="demo-integration-beam" precedence="default">
      {css}
    </style>
    <IntegrationBeam />
  </div>
)

export default { clean: IntegrationBeamDemo }
