<!--
  The preview: nine tips with a Close button. Close fades the panel out and brings back a fresh one.
  Mirrors src/demos/tips-panel.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { Kbd, TipsPanel, type Tip } from "../../../registry/stylebase-svelte/ui/tips-panel/index.js";

  const tips: Tip[] = [
    {
      id: "invite",
      title: "Invite your team",
      description: "Work on projects together and keep feedback in one place.",
      action: "Invite",
      doneLabel: "Invite sent",
    },
    {
      id: "search",
      title: "Quick search",
      description: search,
      action: "Try it",
      doneLabel: "Got it",
    },
    {
      id: "digest",
      title: "Weekly digest",
      description: "Get a short summary of what changed every Monday morning.",
      action: "Turn on",
      doneLabel: "Turned on",
    },
    {
      id: "slack",
      title: "Connect Slack",
      description: "Post an update to a channel when something needs your attention.",
      action: "Connect",
      doneLabel: "Connected",
    },
    {
      id: "mobile",
      title: "Mobile app",
      description: "Check activity and approve requests while you're on the go.",
      action: "Get the app",
      doneLabel: "Link sent",
    },
    {
      id: "pro",
      title: "Ready for Pro?",
      description: "Unlimited projects, priority support and advanced analytics.",
      action: "See plans",
      doneLabel: "Opened",
      primary: true,
    },
    {
      id: "dark",
      title: "Dark mode",
      description: "Switch the theme or follow your system setting automatically.",
      action: "Switch",
      doneLabel: "Switched",
    },
    {
      id: "api",
      title: "API keys",
      description: "Automate your workflow and pull data into your own tools.",
      action: "Create key",
      doneLabel: "Key created",
    },
    {
      id: "export",
      title: "Export data",
      description: "Download every project as CSV whenever you need a copy.",
      action: "Export",
      doneLabel: "Export started",
    },
  ];

  let round = $state(0);
  let closing = $state(false);
  let timer: number | undefined;
  $effect(() => () => clearTimeout(timer));
</script>

{#snippet search()}Press <Kbd>⌘K</Kbd> to jump to any page, project or setting.{/snippet}

<div class="tips-demo" data-closing={closing || undefined}
  >{#key round}<TipsPanel
      {tips}
      onClose={() => {
        closing = true;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          round += 1;
          closing = false;
        }, 900);
      }}
    />{/key}</div
>

<style>:global {
.tips-demo { grid-template-columns: minmax(0px, 720px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .tips-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.tips-demo .ui-tpc { transition: opacity 0.26s, transform 0.32s cubic-bezier(0.22, 1, 0.36, 1); }
.stage .tips-demo .ui-tpc { --ui-tpc-max-height: 330px; }
.tips-demo[data-closing] .ui-tpc { opacity: 0; transform: scale(0.98); }
.doc-card__preview .tips-demo .ui-tpc { --ui-tpc-max-height: 290px; zoom: var(--fit,.4); width: 720px; max-width: none; }
@media (width <= 760px) {
  .stage .tips-demo .ui-tpc { --ui-tpc-max-height: 256px; }
}
}</style>
