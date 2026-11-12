import { useState, type ComponentType, type ReactNode } from "react"

import { Select as Clean } from "../../registry/stylebase/ui/select"
import { Select as Classic } from "../../registry/stylebase/ui/select-classic"

// The preview: a profile form with a role (icons and a hint), a default model (second lines and a
// disabled option) and a time zone that shows its error until one is picked.

const css = `
.sel-demo { display: grid; grid-template-columns: minmax(0, 360px); place-content: center; width: 100%; }
.sel-demo__tray { box-sizing: border-box; min-width: 0; padding: 4px; border-radius: 20px; background: rgb(240, 240, 240); }
.sel-demo__card {
  display: grid; gap: 20px; margin: 0; padding: 22px 20px; border-radius: 16px; background: rgb(255, 255, 255);
  box-shadow: rgb(236, 236, 236) 0 0 0 1px, rgba(0, 0, 0, 0.04) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .sel-demo__tray { background: rgb(17, 17, 19); }
:where(.dark, [data-theme="dark"]) .sel-demo__card {
  background: rgb(22, 22, 24); box-shadow: rgb(42, 42, 46) 0 0 0 1px, rgba(0, 0, 0, 0.2) 0 1px 2px;
}
.sel-democ {
  box-sizing: border-box; display: grid; gap: 18px; min-width: 0; margin: 0; padding: 20px; border-radius: 10px; background: rgb(255, 255, 255);
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .sel-democ {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
.stage:has(.sel-demo) { align-items: start; height: 560px; padding: 72px 24px 40px; }
@media (width <= 560px) {
  .stage:has(.sel-demo) { height: auto; min-height: 560px; padding: 120px 12px 24px; }
  .sel-democ, .sel-demo__card { padding: 16px; }
}
.doc-card__preview .sel-demo { zoom: 0.55; grid-template-columns: 360px; }
`

const icon = (d: string): ReactNode => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)

const roles = [
  { value: "design", label: "Design", icon: icon("M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4") },
  { value: "engineering", label: "Engineering", icon: icon("m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14") },
  { value: "product", label: "Product", icon: icon("M4 19V9M10 19V5M16 19v-7M21 19H3") },
  {
    value: "founder",
    label: "Founder",
    icon: icon("M12 3c3 2 5 5.5 5 9.5L15 15H9l-2-2.5C7 8.5 9 5 12 3ZM9 15l-2 4 3-1M15 15l2 4-3-1M12 9.5v.01"),
  },
  { value: "other", label: "Something else", icon: icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.6-6 8-6s8 2 8 6") },
]

const models = [
  { value: "auto", label: "Auto", description: "Picks the model for each message" },
  { value: "opus", label: "Claude Opus 5.5", description: "Best for hard, long questions" },
  { value: "sonnet", label: "Claude Sonnet 5.5", description: "Fast and strong for most work" },
  { value: "haiku", label: "Claude Haiku 5.5", description: "Quickest, for short answers" },
  { value: "custom", label: "Your own model", description: "Add an endpoint in Models first", disabled: true },
]

const zones = [
  "Pacific Time – Los Angeles",
  "Mountain Time – Denver",
  "Central Time – Chicago",
  "Eastern Time – New York",
  "Brasília Time – São Paulo",
  "Greenwich Time – London",
  "Central European Time – Berlin",
  "Central European Time – Warsaw",
  "Eastern European Time – Athens",
  "Gulf Time – Dubai",
  "India Time – Mumbai",
  "China Time – Shanghai",
  "Japan Time – Tokyo",
  "Australian Eastern Time – Sydney",
].map((label) => ({ value: label, label }))

function demo(Select: typeof Clean, classic: boolean): ComponentType {
  return function SelectDemo() {
    const [zone, setZone] = useState<string | null>(null)

    const form = (
      <form className={classic ? "sel-demo__card" : "sel-democ"} onSubmit={(e) => e.preventDefault()}>
        <Select label="Role" options={roles} defaultValue="design" hint="Helps tailor suggestions to your work." />
        <Select label="Default model" options={models} defaultValue="auto" />
        <Select
          label="Time zone"
          options={zones}
          value={zone}
          onChange={setZone}
          placeholder="Choose a time zone"
          error={zone ? undefined : "Pick one, so reminders arrive on time."}
        />
      </form>
    )

    return (
      <div className="sel-demo">
        <style href="demo-select" precedence="default">
          {css}
        </style>
        {classic ? <div className="sel-demo__tray">{form}</div> : form}
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
