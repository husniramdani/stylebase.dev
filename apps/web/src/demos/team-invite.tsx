import type { ComponentType } from "react"

import { TeamInvite } from "../../registry/stylebase/ui/team-invite"

// The preview: three teammates; the third is dragged into the empty slot and joins, on a loop.

const css = `
.team-invite-demo { width: 100%; }
.stage .team-invite-demo { width: min(100%, 560px); }
.doc-card__preview .team-invite-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; }
.doc-card__preview .team-invite-demo .ui-ti { width: auto; height: 100%; }
`

const TeamInviteDemo: ComponentType = () => (
  <div className="team-invite-demo">
    <style href="demo-team-invite" precedence="default">
      {css}
    </style>
    <TeamInvite
      avatars={[
        { src: "/avatars/mara.jpg", name: "Mara" },
        { src: "/avatars/jonas.jpg", name: "Jonas" },
        { src: "/avatars/sofia.jpg", name: "Sofia" },
      ]}
    />
  </div>
)

export default { clean: TeamInviteDemo }
