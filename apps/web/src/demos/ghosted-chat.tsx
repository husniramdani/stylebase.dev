import type { ComponentType } from "react"

import { GhostedChat } from "../../registry/stylebase/ui/ghosted-chat"

// The preview: three unanswered messages arrive one by one and are marked read.

const css = `
.ghosted-chat-demo { width: 100%; }
.stage .ghosted-chat-demo { width: min(100%, 560px); }
.doc-card__preview .ghosted-chat-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .ghosted-chat-demo .ui-gc { width: auto; height: 100%; }
`

const GhostedChatDemo: ComponentType = () => (
  <div className="ghosted-chat-demo">
    <style href="demo-ghosted-chat" precedence="default">
      {css}
    </style>
    <GhostedChat />
  </div>
)

export default { clean: GhostedChatDemo }
