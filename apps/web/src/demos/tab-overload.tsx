import type { ComponentType } from "react"

import { TabOverload } from "../../registry/stylebase/ui/tab-overload"

// The preview: the illustration on its own; hovering a back tab brings it to the front.

const css = `
.tab-overload-demo { width: 100%; }
.stage .tab-overload-demo { width: min(100%, 560px); }
.doc-card__preview .tab-overload-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .tab-overload-demo .ui-to { width: auto; height: 100%; }
`

const TabOverloadDemo: ComponentType = () => (
  <div className="tab-overload-demo">
    <style href="demo-tab-overload" precedence="default">
      {css}
    </style>
    <TabOverload />
  </div>
)

export default { clean: TabOverloadDemo }
