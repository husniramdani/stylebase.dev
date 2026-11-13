<!--
  The preview: the default prompt builds a team of three agents, each with two tools.
  Mirrors src/demos/agent-team.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { AgentTeam } from "../../../registry/stylebase-svelte/ui/agent-team/index.js";
</script>

<div class="agent-team-demo"
  ><AgentTeam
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
  /></div
>

<style>:global {
.agent-team-demo { width: 100%; }
.stage .agent-team-demo { width: min(100%, 560px); }
.doc-card__preview .agent-team-demo { place-items: center; width: auto; display: grid; position: absolute; inset: 0px; container-type: size; }
/* As big as the card allows on both axes, so a narrow phone card never clips the sides */
.doc-card__preview .agent-team-demo .ui-atm { width: min(100cqw, 150cqh); }
}</style>
