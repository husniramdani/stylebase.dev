import type { ComponentType } from "react"

import { LogoCluster } from "../../registry/stylebase/ui/logo-cluster"

// The preview: the illustration on its own; the logos bounce out when it comes into view.

const css = `
.logo-cluster-demo { place-items: center; width: min(100%, 380px); display: grid; }
.doc-card__preview .logo-cluster-demo { width: auto; position: absolute; inset: 0px; }
.doc-card__preview .logo-cluster-demo .ui-lc { width: auto; height: 92%; }
`

const LogoClusterDemo: ComponentType = () => (
  <div className="logo-cluster-demo">
    <style href="demo-logo-cluster" precedence="default">
      {css}
    </style>
    <LogoCluster />
  </div>
)

export default { clean: LogoClusterDemo }
