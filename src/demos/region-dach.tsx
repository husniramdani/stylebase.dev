import type { ComponentType } from "react"

import { RegionDach } from "../../registry/stylebase/ui/region-dach"

// The preview: the map opens on the DACH region, with the region menu.

const css = `
.region-dach-demo { width: 100%; }
.stage .region-dach-demo { width: min(100%, 560px); }
.doc-card__preview .region-dach-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .region-dach-demo .ui-rd { width: auto; height: 92%; }
.doc-card__preview .region-dach-demo .ui-rd-switch { top: 26px; }
`

const RegionDachDemo: ComponentType = () => (
  <div className="region-dach-demo">
    <style href="demo-region-dach" precedence="default">
      {css}
    </style>
    <RegionDach />
  </div>
)

export default { clean: RegionDachDemo }
