import type { ComponentType } from "react"

import { AgentTeam } from "../../registry/stylebase/ui/agent-team"

// The preview: the default prompt builds a team of three agents, each with
// two tools.

const css = `
.agent-team-demo { width: 100%; }
.stage .agent-team-demo { width: min(100%, 560px); }
.doc-card__preview .agent-team-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; container-type: size; }
/* As big as the card allows on both axes, so a narrow phone card never clips the sides */
.doc-card__preview .agent-team-demo .ui-atm { width: min(100cqw, 150cqh); }
`

const AgentTeamDemo: ComponentType = () => (
  <div className="agent-team-demo">
    <style href="demo-agent-team" precedence="default">
      {css}
    </style>
    <AgentTeam
      members={[
        {
          role: "Lead Researcher",
          avatar: "/avatars/lena.jpg",
          tools: ["linkedin", "hubspot"],
        },
        {
          role: "Inbound Qualifier",
          avatar: "/avatars/theo.jpg",
          tools: ["hubspot", "slack"],
        },
        {
          role: "Outbound SDR",
          avatar: "/avatars/noah.jpg",
          tools: ["gmail", "salesforce"],
        },
      ]}
    />
  </div>
)

export default { clean: AgentTeamDemo }
