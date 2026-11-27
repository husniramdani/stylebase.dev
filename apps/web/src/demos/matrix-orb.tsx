import { useState, type ComponentType } from "react"

import {
  MatrixOrb,
  type MatrixOrbState,
} from "../../registry/stylebase/ui/matrix-orb"
import { SegmentedControl } from "../../registry/stylebase/ui/segmented-control"

// The preview: the orb listening, with a switch under it for its three states.
// The components overview card shows the orb alone.

const css = `
.mo-demo { display: grid; justify-items: center; gap: 28px; }
.stage:has(.mo-demo) { height: 420px; }
.doc-card__preview .mo-demo { position: absolute; inset: 0px; place-content: center; }
.doc-card__preview .mo-demo__switch { display: none; }
`

const STATES: { value: MatrixOrbState; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
]

const MatrixOrbDemo: ComponentType = () => {
  const [state, setState] = useState<MatrixOrbState>("listening")
  return (
    <div className="mo-demo">
      <style href="demo-matrix-orb" precedence="default">
        {css}
      </style>
      <MatrixOrb state={state} size={200} />
      <SegmentedControl
        className="mo-demo__switch"
        aria-label="Orb state"
        size="sm"
        variant="tray"
        options={STATES}
        value={state}
        onChange={setState}
      />
    </div>
  )
}

export default { clean: MatrixOrbDemo }
