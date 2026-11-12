import type { ComponentType } from "react"

import { TagInput as Clean } from "../../registry/stylebase/ui/tag-input"
import { TagInput as Classic } from "../../registry/stylebase/ui/tag-input-classic"

const css = `
.tag-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.tag-demo__tray { box-sizing: border-box; background: rgb(240, 240, 240); border-radius: 20px; min-width: 0px; padding: 4px; }
.tag-democ.tag-demo__card { border-radius: 16px; gap: 20px; padding: 22px 20px; box-shadow: rgb(236, 236, 236) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .tag-demo__tray { background: rgb(17, 17, 19); }
:where(.dark, [data-theme="dark"]) .tag-democ.tag-demo__card { background: rgb(22, 22, 24); box-shadow: rgb(42, 42, 46) 0px 0px 0px 1px; }
.tag-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; gap: 18px; min-width: 0px; margin: 0px; padding: 20px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .tag-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.stage:has(.tag-demo) { height: 520px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.tag-demo) { height: auto; min-height: 520px; padding: 120px 12px 24px; }
  .tag-democ { padding: 16px; }
}
.doc-card__preview .tag-demo { zoom: 0.55; grid-template-columns: 400px; }
`

const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function demo(TagInput: typeof Clean, classic: boolean): ComponentType {
  return function TagInputDemo() {
    const form = (
      <form
        className={classic ? "tag-democ tag-demo__card" : "tag-democ"}
        onSubmit={(event) => event.preventDefault()}
      >
        <TagInput
          label="Invite people"
          hint="Paste a whole list – commas, spaces or new lines."
          defaultValue={["maya@acme.com", "jonas@acme.com"]}
          placeholder="name@company.com"
          avatar
          splitOnSpace
          max={10}
          normalize={(value) => value.trim().toLowerCase()}
          validate={(value) =>
            email.test(value)
              ? true
              : `“${value}” doesn't look like an email address.`
          }
        />
        <TagInput
          label="Labels"
          optional
          hint="Press Enter or a comma after each one."
          placeholder="Add a label"
          defaultValue={["Onboarding", "Q4 launch"]}
        />
      </form>
    )
    return (
      <div className="tag-demo">
        <style href="demo-tag-input" precedence="default">
          {css}
        </style>
        {classic ? <div className="tag-demo__tray">{form}</div> : form}
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
