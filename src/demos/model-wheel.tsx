import type { ComponentType } from "react"

import { ModelWheel } from "../../registry/stylebase/ui/model-wheel"

// The preview: the wheel with its built-in models, turning on its own.

const css = `
.model-wheel-demo { width: min(100%, 360px); }
.doc-card__preview .model-wheel-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .model-wheel-demo .ui-mw { zoom: 0.8; }
`

const ModelWheelDemo: ComponentType = () => (
  <div className="model-wheel-demo">
    <style href="demo-model-wheel" precedence="default">
      {css}
    </style>
    <ModelWheel />
  </div>
)

export default { clean: ModelWheelDemo }
