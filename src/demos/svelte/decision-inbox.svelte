<!--
  The preview: two open decisions. Answering both shows "All caught up", then the inbox comes back after a moment.
  Mirrors src/demos/decision-inbox.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { DecisionInbox as Clean } from "../../../registry/stylebase-svelte/ui/decision-inbox/index.js";

  const decisions = [
    {
      id: "rollout",
      title: "Roll out the new onboarding to everyone?",
      detail: "Test won with +8% activation · 2 weeks of data",
      primary: "Roll out",
      secondary: "Keep testing",
    },
    {
      id: "renewal",
      title: "Renew Figma for the design team?",
      detail: "12 seats · $1,800 per year · renews in 5 days",
      primary: "Renew",
      secondary: "Change seats",
    },
  ];

  let key = $state(0);
  let remaining = $state(decisions.length);
</script>

<div class="decision-demo">
  {#key key}
    <Clean
      {decisions}
      onDecide={() => {
        if (remaining > 1) return void (remaining = remaining - 1);
        window.setTimeout(() => {
          remaining = decisions.length;
          key += 1;
        }, 3200);
      }}
    />
  {/key}
</div>

<style>:global {
.decision-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .decision-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .decision-demo .ui-di { zoom: 0.56; width: 440px; max-width: none; }
.doc-card__preview .decision-demo .ui-dic { zoom: 0.6; width: 440px; max-width: none; }
}</style>
