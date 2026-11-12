import { useState, type ComponentType } from "react"

import { TextField as Clean } from "../../registry/stylebase/ui/text-field"
import { TextField as Classic } from "../../registry/stylebase/ui/text-field-classic"

const css = `
.tf-demo { display: grid; grid-template-columns: minmax(0, 360px); place-content: center; width: 100%; }
.tf-demo__tray { box-sizing: border-box; min-width: 0; padding: 4px; border-radius: 20px; background: rgb(240, 240, 240); }
.tf-demo__card {
  display: grid; gap: 18px; margin: 0; padding: 22px 20px; border-radius: 16px; background: rgb(255, 255, 255);
  box-shadow: rgb(236, 236, 236) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 1px 2px;
}
.tf-demo .tf-demo__mono, .tf-demo .tf-democ__mono { letter-spacing: -0.01em; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 12.5px; }
:where(.dark, [data-theme="dark"]) .tf-demo__tray { background: rgb(17, 17, 19); }
:where(.dark, [data-theme="dark"]) .tf-demo__card {
  background: rgb(22, 22, 24); box-shadow: rgb(42, 42, 46) 0 0 0 1px, rgba(0, 0, 0, 0.2) 0 1px 2px;
}
.tf-democ {
  box-sizing: border-box; display: grid; gap: 16px; min-width: 0; margin: 0; padding: 20px; border-radius: 10px; background: rgb(255, 255, 255);
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .tf-democ {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
.stage:has(.tf-demo) { height: 560px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.tf-demo) { height: auto; min-height: 560px; padding: 120px 12px 24px; }
  .tf-democ, .tf-demo__card { padding: 16px; }
}
.doc-card__preview .tf-demo { zoom: 0.5; grid-template-columns: 360px; }
`

function demo(TextField: typeof Clean, classic: boolean): ComponentType {
  return function TextFieldDemo() {
    const [slug, setSlug] = useState("maya-labs")
    const [email, setEmail] = useState("maya@acme")

    const form = (
      <form
        className={classic ? "tf-demo__card" : "tf-democ"}
        noValidate
        onSubmit={(e) => e.preventDefault()}
      >
        <TextField
          label="Workspace name"
          defaultValue="Maya Labs"
          maxLength={32}
          counter
          clearable
        />
        <TextField
          label="Workspace URL"
          prefix="acme.app/"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          spellCheck={false}
          autoCapitalize="none"
          hint="Lowercase letters, numbers and dashes."
          error={
            slug && !/^[a-z0-9-]+$/.test(slug)
              ? "Only lowercase letters, numbers and dashes."
              : undefined
          }
        />
        <TextField
          label="Billing email"
          type="email"
          optional
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint="Invoices go here."
          error={
            email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
              ? "Enter a full email, like maya@acme.com"
              : undefined
          }
        />
        <TextField
          label="Password"
          type="password"
          defaultValue="orbit-lantern-42"
          autoComplete="new-password"
        />
        <TextField
          label="API key"
          defaultValue="sb_demo_4f9a2c71e8b3"
          readOnly
          copyable
          inputClassName={classic ? "tf-demo__mono" : "tf-democ__mono"}
        />
      </form>
    )

    return (
      <div className="tf-demo">
        <style href="demo-text-field" precedence="default">
          {css}
        </style>
        {classic ? <div className="tf-demo__tray">{form}</div> : form}
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
