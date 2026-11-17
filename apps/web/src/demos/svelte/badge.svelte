<!--
  The preview: an agent's runs, each with its state as a badge, counts in the
  header and a Beta tag in the footer.
  Mirrors src/demos/badge.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { Badge, type BadgeProps, type HugeIcon } from "../../../registry/stylebase-svelte/ui/badge/index.js";

  // Icons: Hugeicons Free (MIT) – Clock01 and Pause, as the icon objects the badge draws
  const Clock01Icon: HugeIcon = [
    [
      "circle",
      {
        cx: "12",
        cy: "12",
        r: "10",
        stroke: "currentColor",
        strokeWidth: "1.5",
        key: "0",
      },
    ],
    [
      "path",
      {
        d: "M12 8V12L14 14",
        stroke: "currentColor",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        strokeWidth: "1.5",
        key: "1",
      },
    ],
  ];
  const PauseIcon: HugeIcon = [
    [
      "path",
      {
        d: "M4 7C4 5.58579 4 4.87868 4.43934 4.43934C4.87868 4 5.58579 4 7 4C8.41421 4 9.12132 4 9.56066 4.43934C10 4.87868 10 5.58579 10 7V17C10 18.4142 10 19.1213 9.56066 19.5607C9.12132 20 8.41421 20 7 20C5.58579 20 4.87868 20 4.43934 19.5607C4 19.1213 4 18.4142 4 17V7Z",
        stroke: "currentColor",
        strokeWidth: "1.5",
        key: "0",
      },
    ],
    [
      "path",
      {
        d: "M14 7C14 5.58579 14 4.87868 14.4393 4.43934C14.8787 4 15.5858 4 17 4C18.4142 4 19.1213 4 19.5607 4.43934C20 4.87868 20 5.58579 20 7V17C20 18.4142 20 19.1213 19.5607 19.5607C19.1213 20 18.4142 20 17 20C15.5858 20 14.8787 20 14.4393 19.5607C14 19.1213 14 18.4142 14 17V7Z",
        stroke: "currentColor",
        strokeWidth: "1.5",
        key: "1",
      },
    ],
  ];

  const runs: { title: string; meta: string; badge: BadgeProps; label: string }[] = [
    { title: "Sync invoices to billing-api", meta: "Started 2 min ago", badge: { tone: "info", live: true }, label: "Running" },
    { title: "Draft replies for 14 tickets", meta: "Waiting since 10:42", badge: { tone: "warning", dot: true }, label: "Needs you" },
    { title: "Weekly usage report", meta: "Finished in 3m 12s", badge: { tone: "success" }, label: "Done" },
    { title: "Migrate webhooks to v2", meta: "Rate limited by GitHub", badge: { tone: "danger" }, label: "Failed" },
    { title: "Re-index the help center", meta: "Tomorrow at 06:00", badge: { icon: Clock01Icon }, label: "Scheduled" },
    { title: "Clean up stale branches", meta: "Paused by Mara", badge: { icon: PauseIcon }, label: "Paused" },
  ];
</script>

<div class="bdg-demo">
  <div class="bdg-demo__card">
    <div class="bdg-demo__head">
      <span class="bdg-demo__title">Runs <Badge count={6} /></span>
      <span class="bdg-demo__inbox">Needs you <Badge tone="warning" count={128} aria-label="128 waiting" /></span>
    </div>
    <ul class="bdg-demo__list">
      {#each runs as run (run.title)}
        <li class="bdg-demo__row">
          <span class="bdg-demo__text">
            <span class="bdg-demo__name">{run.title}</span>
            <span class="bdg-demo__meta">{run.meta}</span>
          </span>
          <Badge {...run.badge}>{run.label}</Badge>
        </li>
      {/each}
    </ul>
    <div class="bdg-demo__foot">
      <span class="bdg-demo__agent">Triage agent</span>
      <Badge tone="purple" size="md">Beta</Badge>
    </div>
  </div>
</div>

<style>:global {
.bdg-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.bdg-demo__card { box-sizing: border-box; -webkit-font-smoothing: antialiased; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; font-family: Inter, ui-sans-serif, system-ui, sans-serif; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.bdg-demo__head { justify-content: space-between; align-items: center; gap: 12px; height: 44px; padding: 0px 16px; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px -0.5px inset; }
.bdg-demo__title { letter-spacing: 0.5px; text-transform: uppercase; color: rgba(0, 0, 0, 0.61); align-items: center; gap: 6px; font-size: 10px; font-weight: 500; line-height: 16px; display: flex; }
.bdg-demo__inbox { color: rgba(0, 0, 0, 0.45); align-items: center; gap: 6px; font-size: 12px; line-height: 16px; display: flex; }
.bdg-demo__list { margin: 0px; padding: 4px 0px; list-style: none; }
.bdg-demo__row { align-items: center; gap: 12px; height: 48px; padding: 0px 16px; display: flex; }
.bdg-demo__text { flex: 1 1 0%; min-width: 0px; display: grid; }
.bdg-demo__name, .bdg-demo__meta { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.bdg-demo__name { color: rgba(0, 0, 0, 0.88); font-size: 13px; font-weight: 500; line-height: 20px; }
.bdg-demo__meta { color: rgba(0, 0, 0, 0.45); font-size: 12px; line-height: 16px; }
.bdg-demo__foot { color: rgba(0, 0, 0, 0.45); align-items: center; gap: 8px; height: 44px; padding: 0px 16px; font-size: 12px; line-height: 16px; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px 0.5px inset; }
:where(.dark, [data-theme="dark"]) .bdg-demo__card { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .bdg-demo__head { box-shadow: rgba(255, 255, 255, 0.08) 0px -0.5px inset; }
:where(.dark, [data-theme="dark"]) .bdg-demo__foot { box-shadow: rgba(255, 255, 255, 0.08) 0px 0.5px inset; }
:where(.dark, [data-theme="dark"]) .bdg-demo__title { color: rgba(255, 255, 255, 0.62); }
:where(.dark, [data-theme="dark"]) .bdg-demo__name { color: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) :is(.bdg-demo__meta, .bdg-demo__inbox, .bdg-demo__foot) { color: rgba(255, 255, 255, 0.45); }
.stage:has(.bdg-demo) { height: 520px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.bdg-demo) { height: auto; min-height: 520px; padding: 24px 12px; }
}
.doc-card__preview .bdg-demo { zoom: 0.56; grid-template-columns: 400px; }
}</style>
