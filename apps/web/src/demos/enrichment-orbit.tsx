import type { ComponentType } from "react"

import { EnrichmentOrbit } from "../../registry/stylebase/ui/enrichment-orbit"

// The preview: the tile with comets on both rings and three orbiting nodes.

const css = `
.enrichment-orbit-demo { width: 100%; }
.stage .enrichment-orbit-demo { width: min(100%, 560px); }
.doc-card__preview .enrichment-orbit-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .enrichment-orbit-demo .ui-eo { width: auto; height: 100%; }
`

const EnrichmentOrbitDemo: ComponentType = () => (
  <div className="enrichment-orbit-demo">
    <style href="demo-enrichment-orbit" precedence="default">
      {css}
    </style>
    <EnrichmentOrbit />
  </div>
)

export default { clean: EnrichmentOrbitDemo }
