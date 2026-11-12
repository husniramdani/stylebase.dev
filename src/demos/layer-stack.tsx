import type { ComponentType } from "react"

import { LayerStack } from "../../registry/stylebase/ui/layer-stack"

// The preview: the illustration with its five built-in entries, stepping through them on its own.

const css = `
.layer-stack-demo { width: 100%; }
.stage .layer-stack-demo { width: min(100%, 560px); }
.doc-card__preview .layer-stack-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .layer-stack-demo .ui-lyr { width: auto; height: 100%; }
`

const LayerStackDemo: ComponentType = () => (
  <div className="layer-stack-demo">
    <style href="demo-layer-stack" precedence="default">
      {css}
    </style>
    <LayerStack />
  </div>
)

export default { clean: LayerStackDemo }
