import { useState, type ComponentType } from "react"

import {
  NotificationStack as Clean,
  type Notice,
} from "../../registry/stylebase/ui/notification-stack"
import { NotificationStack as Classic } from "../../registry/stylebase/ui/notification-stack-classic"

// The preview: three stacked notices. Dismissing the last one brings the
// stack back after a moment.

const css = `
.notice-demo { grid-template-columns: minmax(0px, 380px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .notice-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .notice-demo .ui-ns, .doc-card__preview .notice-demo .ui-nsc { zoom: 0.62; width: 380px; max-width: none; }
`

const notices: Notice[] = [
  {
    id: "dark-mode",
    badge: "New",
    title: "Dark mode is here",
    text: "Every screen now follows your system theme – or pick one yourself in settings.",
    action: { label: "Try it" },
    pattern: "orbit",
  },
  {
    id: "maintenance",
    badge: "Notice",
    title: "Scheduled maintenance",
    text: "We'll be offline on Sunday from 02:00 to 03:00 UTC. Your data stays safe.",
    action: { label: "View status", href: "#", external: true },
    pattern: "grid",
  },
  {
    id: "invite",
    badge: "Invite",
    title: "Mara invited you to Design Ops",
    text: "Join the workspace to see shared projects, files and comments.",
    action: { label: "Accept invite" },
    pattern: "rays",
  },
]

function demo(NotificationStack: typeof Clean): ComponentType {
  return function NotificationStackDemo() {
    const [key, setKey] = useState(0)
    const [remaining, setRemaining] = useState(notices.length)
    return (
      <div className="notice-demo">
        <style href="demo-notification-stack" precedence="default">
          {css}
        </style>
        <NotificationStack
          key={key}
          notices={notices}
          onDismiss={() => {
            if (remaining > 1) return setRemaining(remaining - 1)
            window.setTimeout(() => {
              setRemaining(notices.length)
              setKey((n) => n + 1)
            }, 1200)
          }}
        />
      </div>
    )
  }
}

export default {
  clean: demo(Clean),
  classic: demo(Classic),
}
