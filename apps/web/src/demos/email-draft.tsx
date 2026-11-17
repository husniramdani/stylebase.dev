import type { ComponentType } from "react"

import { EmailDraft } from "../../registry/stylebase/ui/email-draft"

// The preview: the component with its built-in renewal email.

const css = `
.email-draft-demo { grid-template-columns: minmax(0px, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .email-draft-demo { position: absolute; inset: 0px; }
.doc-card__preview .email-draft-demo .ui-edc { zoom: 0.54; }
@media (width >= 700px) { .stage .email-draft-demo .ui-edc { zoom: 1.0834; } }
/* The edit field grows with its text, so the stage grows with the card (phones already do) */
@media (width > 640px) { .stage:has(.email-draft-demo) { height: auto; min-height: 520px; } }
`

const EmailDraftDemo: ComponentType = () => (
  <div className="email-draft-demo">
    <style href="demo-email-draft" precedence="default">
      {css}
    </style>
    <EmailDraft />
  </div>
)

export default { clean: EmailDraftDemo }
