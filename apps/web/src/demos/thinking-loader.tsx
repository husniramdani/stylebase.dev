import { useEffect, useState } from "react"

import { ThinkingLoader } from "../../registry/stylebase/ui/thinking-loader"

// The preview: a question in a chat and the loader under it. It walks through five phases,
// settles on "Thought for 10s", then starts over.

const css = `
.tl-demo { grid-template-columns: minmax(0px, 420px); place-content: center; width: 100%; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.tl-demo__chat { justify-items: start; gap: 18px; min-width: 0px; display: grid; }
.tl-demo__you { color: rgb(23, 23, 23); background: rgb(240, 240, 240); border-radius: 18px 18px 6px; justify-self: end; max-width: 88%; margin: 0px; padding: 10px 14px; font-size: 14px; line-height: 1.45; }
:where(.dark, [data-theme="dark"]) .tl-demo__you { color: rgb(237, 237, 237); background: rgb(38, 38, 40); }
.doc-card__preview .tl-demo { grid-template-columns: auto; place-content: center; padding-top: 20px; position: absolute; inset: 0px; }
.doc-card__preview .tl-demo__you { display: none; }
.doc-card__preview .tl-demo__chat { zoom: 1.25; justify-items: center; }
.stage:has(.tl-demo) { height: 420px; }
@media (width <= 760px) {
  .stage:has(.tl-demo) { height: 380px; padding-left: 16px; padding-right: 16px; }
}
.tl-demo--clean .tl-demo__you { color: rgba(0, 0, 0, 0.88); background: rgba(0, 0, 0, 0.04); border-radius: 10px 10px 4px; padding: 8px 12px; font-size: 13px; line-height: 20px; }
:where(.dark, [data-theme="dark"]) .tl-demo--clean .tl-demo__you { color: rgba(255, 255, 255, 0.9); background: rgba(255, 255, 255, 0.08); }
`

const phases = [
  "Thinking",
  "Searching the web",
  "Reading 12 sources",
  "Comparing pricing",
  "Writing response",
]
const interval = 2000
// Done one interval after the last phase, then a short pause before the next run
const doneAt = phases.length * interval
const restartAt = doneAt + 2600

function Run({ onEnd }: { onEnd: () => void }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const finish = window.setTimeout(() => setDone(true), doneAt)
    const end = window.setTimeout(onEnd, restartAt)
    return () => {
      clearTimeout(finish)
      clearTimeout(end)
    }
  }, [onEnd])
  return <ThinkingLoader phases={phases} interval={interval} done={done} />
}

function ThinkingLoaderDemo() {
  const [run, setRun] = useState(0)
  const [next] = useState(() => () => setRun((r) => r + 1))
  return (
    <div className="tl-demo tl-demo--clean">
      <style href="demo-thinking-loader" precedence="default">
        {css}
      </style>
      <div className="tl-demo__chat">
        <p className="tl-demo__you">
          Which CRM fits a 10-person sales team best?
        </p>
        <Run key={run} onEnd={next} />
      </div>
    </div>
  )
}

export default { clean: ThinkingLoaderDemo }
