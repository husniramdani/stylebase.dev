import { useState, type ComponentType } from "react"

import { Checkbox as Clean } from "../../registry/stylebase/ui/checkbox"
import { Checkbox as Classic } from "../../registry/stylebase/ui/checkbox-classic"

// The preview: an email settings form with a Select all over three topics, a card row and a terms box
// that shows its error until it is checked.

const css = `
.chk-demo { display: grid; grid-template-columns: minmax(0, 360px); place-content: center; width: 100%; }
.chk-demo__tray { box-sizing: border-box; min-width: 0; padding: 4px; border-radius: 20px; background: rgb(240, 240, 240); }
.chk-democ.chk-demo__card { border-radius: 16px; box-shadow: rgb(236, 236, 236) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 1px 2px; }
:where(.dark, [data-theme="dark"]) .chk-demo__tray { background: rgb(17, 17, 19); }
:where(.dark, [data-theme="dark"]) .chk-democ.chk-demo__card { background: rgb(22, 22, 24); box-shadow: rgb(42, 42, 46) 0 0 0 1px; }
.chk-democ {
  box-sizing: border-box; display: grid; gap: 18px; min-width: 0; margin: 0; padding: 20px; border-radius: 10px; background: rgb(255, 255, 255);
  font-family: Inter, InterVariable, ui-sans-serif, system-ui, sans-serif;
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
.chk-democ__group { display: grid; gap: 10px; min-width: 0; margin: 0; padding: 0; border: 0; }
.chk-democ__group legend { margin-bottom: 10px; padding: 0; color: rgba(0, 0, 0, 0.88); font-size: 13px; font-weight: 500; }
.chk-democ__children { display: grid; gap: 10px; padding-left: 26px; }
:where(.dark, [data-theme="dark"]) .chk-democ {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .chk-democ__group legend { color: rgba(255, 255, 255, 0.92); }
.stage:has(.chk-demo) { height: 560px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.chk-demo) { height: auto; min-height: 560px; padding: 120px 12px 24px; }
  .chk-democ { padding: 16px; }
}
.doc-card__preview .chk-demo { zoom: 0.55; grid-template-columns: 360px; }
`

const topics = [
  { key: "mentions", label: "Mentions", description: "Someone mentions you in a chat or a file" },
  { key: "approvals", label: "Approvals", description: "An agent waits for your OK before it acts" },
  { key: "weekly", label: "Weekly summary" },
]

function demo(Checkbox: typeof Clean, classic: boolean): ComponentType {
  return function CheckboxDemo() {
    const [picked, setPicked] = useState<Record<string, boolean>>({ mentions: true })
    const [agreed, setAgreed] = useState(false)
    const count = topics.filter((t) => picked[t.key]).length
    const all = count === topics.length

    const form = (
      <form
        className={classic ? "chk-democ chk-demo__card" : "chk-democ"}
        onSubmit={(e) => e.preventDefault()}
      >
        <fieldset className="chk-democ__group">
          <legend>Email me about</legend>
          <Checkbox
            label="Everything"
            checked={all}
            indeterminate={count > 0 && !all}
            onChange={() => setPicked(Object.fromEntries(topics.map((t) => [t.key, !all])))}
          />
          <div className="chk-democ__children">
            {topics.map((t) => (
              <Checkbox
                key={t.key}
                label={t.label}
                description={t.description}
                checked={!!picked[t.key]}
                onChange={(e) => setPicked({ ...picked, [t.key]: e.target.checked })}
              />
            ))}
          </div>
        </fieldset>
        <Checkbox
          variant="card"
          label="Keep a copy of every run"
          description="Inputs and outputs stay for 30 days, so you can replay a run."
          defaultChecked
        />
        <Checkbox
          label="I agree to the terms of service"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          error={agreed ? undefined : "Agree to the terms to continue."}
        />
      </form>
    )

    return (
      <div className="chk-demo">
        <style href="demo-checkbox" precedence="default">
          {css}
        </style>
        {classic ? <div className="chk-demo__tray">{form}</div> : form}
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
