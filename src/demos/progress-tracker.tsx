import type { ComponentType } from "react"

import {
  ProgressTracker,
  type ProgressStep,
} from "../../registry/stylebase/ui/progress-tracker"

// The preview: a five-step checklist that ticks itself off and starts over,
// until someone clicks or types in it.

const css = `
.progress-demo { grid-template-columns: minmax(0px, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .progress-demo { position: absolute; inset: 0px; }
.doc-card__preview .progress-demo .ui-progressc { zoom: 0.6; }
.stage .progress-demo .ui-progressc { zoom: 1.12; }
@media (width <= 760px) { .stage .progress-demo:has(.ui-progressc) { margin-top: 64px; } }
`

const steps: ProgressStep[] = [
  { id: "tools", label: "Connect your tools" },
  { id: "notify", label: "Turn on notifications" },
  { id: "updates", label: "Catch up on blockers" },
  { id: "priorities", label: "Summarize priorities" },
  { id: "project", label: "Create a project", done: true },
]

const ProgressTrackerDemo: ComponentType = () => (
  <div className="progress-demo">
    <style href="demo-progress-tracker" precedence="default">
      {css}
    </style>
    <ProgressTracker steps={steps} autoPlay />
  </div>
)

export default { clean: ProgressTrackerDemo }
