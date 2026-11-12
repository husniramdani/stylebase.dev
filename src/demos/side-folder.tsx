import type { ComponentType } from "react"

import { SideFolder } from "../../registry/stylebase/ui/side-folder"

// The preview: the folder on its own; hovering it fans the documents out.

const css = `
.side-folder-demo { width: 100%; }
.stage .side-folder-demo { width: min(100%, 560px); }
.doc-card__preview .side-folder-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .side-folder-demo .ui-sf { width: auto; height: 100%; }
`

const SideFolderDemo: ComponentType = () => (
  <div className="side-folder-demo">
    <style href="demo-side-folder" precedence="default">
      {css}
    </style>
    <SideFolder />
  </div>
)

export default { clean: SideFolderDemo }
