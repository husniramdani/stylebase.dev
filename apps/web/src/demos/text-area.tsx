import { useState, type ComponentType } from "react"

import { TextArea as Clean } from "../../registry/stylebase/ui/text-area"

const css = `
.ta-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.ta-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; gap: 18px; min-width: 0px; margin: 0px; padding: 20px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .ta-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.stage:has(.ta-demo) { height: 600px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.ta-demo) { height: auto; min-height: 600px; padding: 120px 12px 24px; }
  .ta-democ { padding: 16px; }
}
.doc-card__preview .ta-demo { zoom: 0.5; grid-template-columns: 400px; }
`

// Apple keyboards say ⌘, others Ctrl
const sendHint = /Mac|iP(hone|ad|od)/.test(navigator.platform) ? "⌘ Enter to send" : "Ctrl Enter to send"

const context = `We're Acme, a 40-person B2B company selling scheduling software to clinics in Germany and Austria.
Common terms: MRR, churn, onboarding call, practice (= customer).
Answer in English unless someone writes in German.`

function demo(TextArea: typeof Clean): ComponentType {
  return function TextAreaDemo() {
    const [note, setNote] = useState("")
    const [sent, setSent] = useState(false)
    const form = (
      <form className="ta-democ" onSubmit={(event) => event.preventDefault()}>
        <TextArea
          label="Company context"
          hint="Added to every chat in this workspace."
          defaultValue={context}
          maxLength={2000}
          counter
          expandable
          expandedRows={12}
        />
        <TextArea
          label="Note for the reviewer"
          optional
          placeholder="What should they look at first?"
          minRows={2}
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setSent(false)
          }}
          hint={sent ? "Sent – thanks!" : sendHint}
          onSubmitShortcut={(value) => {
            if (!value.trim()) return
            setNote("")
            setSent(true)
          }}
        />
      </form>
    )
    return (
      <div className="ta-demo">
        <style href="demo-text-area" precedence="default">
          {css}
        </style>
        {form}
      </div>
    )
  }
}

export default {
  clean: demo(Clean),
}
