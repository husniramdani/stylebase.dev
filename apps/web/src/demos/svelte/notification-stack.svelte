<!--
  The preview: three stacked notices. Dismissing the last one brings the
  stack back after a moment.
  Mirrors src/demos/notification-stack.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import {
    NotificationStack as Clean,
    type Notice,
  } from "../../../registry/stylebase-svelte/ui/notification-stack/index.js";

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
  ];

  let key = $state(0);
  let remaining = $state(notices.length);
</script>

<div class="notice-demo">
  {#key key}
    <Clean
      {notices}
      onDismiss={() => {
        if (remaining > 1) return void (remaining = remaining - 1);
        window.setTimeout(() => {
          remaining = notices.length;
          key += 1;
        }, 1200);
      }}
    />
  {/key}
</div>

<style>:global {
.notice-demo { grid-template-columns: minmax(0px, 380px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .notice-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .notice-demo .ui-ns, .doc-card__preview .notice-demo .ui-nsc { zoom: 0.62; width: 380px; max-width: none; }
}</style>
