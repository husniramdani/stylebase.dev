import type { ComponentType } from "react"

import { EmptyCalendar } from "../../registry/stylebase/ui/empty-calendar"

// The preview: the stacked calendar cards with their default label.

const css = `
.empty-calendar-demo { width: 100%; }
.stage .empty-calendar-demo { width: min(100%, 560px); }
.doc-card__preview .empty-calendar-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .empty-calendar-demo .ui-ec { width: auto; height: 100%; }
`

const EmptyCalendarDemo: ComponentType = () => (
  <div className="empty-calendar-demo">
    <style href="demo-empty-calendar" precedence="default">
      {css}
    </style>
    <EmptyCalendar />
  </div>
)

export default { clean: EmptyCalendarDemo }
