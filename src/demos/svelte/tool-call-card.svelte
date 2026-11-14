<!--
  The preview: a chat turn where an agent searches the web, fails to fetch a
  page and retries, then looks up deals. The group folds once all calls are
  done and the run replays, until someone opens or closes the group or a call.
  Mirrors src/demos/tool-call-card.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { ToolCallCard, ToolCallGroup } from "../../../registry/stylebase-svelte/ui/tool-call-card/index.js";

  // When each step of the run starts, in ms; the last one folds the group
  const STEPS = [0, 1500, 2700, 4300, 5400, 6700, 8000];
  const REPLAY = 11500;

  const searchResult = {
    results: [
      {
        title: "HubSpot Sales Hub pricing",
        url: "https://www.hubspot.com/pricing/sales",
        price_per_seat: 90,
      },
      {
        title: "Pipedrive plans and pricing",
        url: "https://www.pipedrive.com/en/pricing",
        price_per_seat: 49,
      },
      {
        title: "Attio pricing",
        url: "https://attio.com/pricing",
        price_per_seat: 59,
      },
      {
        title: "Salesforce Starter Suite",
        url: "https://www.salesforce.com/sales/pricing",
        price_per_seat: 25,
      },
      {
        title: "Close CRM pricing",
        url: "https://www.close.com/pricing",
        price_per_seat: 49,
      },
    ],
    total: 5,
    cached: false,
  };

  let run = $state(0);
  let step = $state(0);
  let open = $state(true);
  let touched = false;
  // Opening or closing anything by hand, or a retry, stops the replay, so it stays as the visitor left it
  const touch = () => {
    touched = true;
  };

  $effect(() => {
    void run;
    const timers = STEPS.slice(1).map((at, i) => window.setTimeout(() => (step = Math.max(step, i + 1)), at));
    timers.push(window.setTimeout(() => !touched && (open = false), STEPS[6]));
    timers.push(
      window.setTimeout(() => {
        if (touched) return;
        // Start the run over: first call running, group open
        step = 0;
        open = true;
        run += 1;
      }, REPLAY),
    );
    return () => timers.forEach(clearTimeout);
  });

  const fetchStatus = $derived(step === 2 ? "error" : step >= 4 ? "success" : "running");
</script>

{#snippet SearchIcon()}<svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.25" /><path d="m10.25 10.25 3 3" /></svg
  >{/snippet}
{#snippet PageIcon()}<svg viewBox="0 0 16 16"><path d="M4 2.75h5l3 3v7.5H4z" /><path d="M9 2.75v3h3M6 9h4M6 11h3" /></svg
  >{/snippet}
{#snippet DatabaseIcon()}<svg viewBox="0 0 16 16"
    ><ellipse cx="8" cy="4" rx="4.75" ry="1.75" /><path
      d="M3.25 4v8c0 .97 2.13 1.75 4.75 1.75s4.75-.78 4.75-1.75V4M3.25 8c0 .97 2.13 1.75 4.75 1.75S12.75 8.97 12.75 8"
    /></svg
  >{/snippet}

<div class="tc-demo">
  <div class="tc-demo__chat">
    <p class="tc-demo__you">Compare CRM pricing for our 10-person team and check open deals.</p>
    {#key run}
      <ToolCallGroup
        {open}
        onOpenChange={(next) => {
          touch();
          open = next;
        }}
      >
        <ToolCallCard
          name="search_web"
          onOpenChange={touch}
          icon={SearchIcon}
          status={step >= 1 ? "success" : "running"}
          summary={step >= 1 ? "Searched the web for 'CRM pricing 2026'" : "Searching the web for 'CRM pricing 2026'"}
          args={{
            query: "CRM pricing 2026 small sales team",
            max_results: 5,
          }}
          result={step >= 1 ? searchResult : undefined}
        />
        {#if step >= 1}
          <ToolCallCard
            name="fetch_page"
            onOpenChange={touch}
            icon={PageIcon}
            status={fetchStatus}
            summary={fetchStatus === "success" ? "Read hubspot.com/pricing" : "Reading hubspot.com/pricing"}
            args={{
              url: "https://www.hubspot.com/pricing/sales",
              timeout_ms: 8000,
            }}
            result={fetchStatus === "success" ? { status: 200, title: "Sales Hub Pricing", words: 2140 } : undefined}
            error="Request timed out after 8s – hubspot.com didn't respond."
            onRetry={() => {
              touch();
              step = Math.max(step, 3);
            }}
          />
        {/if}
        {#if step >= 4}
          <ToolCallCard
            name="crm.list_deals"
            onOpenChange={touch}
            icon={DatabaseIcon}
            status={step >= 5 ? "success" : "running"}
            summary={step >= 5 ? "Found 4 open deals in negotiation" : "Looking up open deals"}
            args={{ stage: "negotiation", owner: "me", limit: 10 }}
            result={step >= 5
              ? {
                  count: 4,
                  deals: [
                    { name: "Northwind", value: 18400 },
                    { name: "Globex", value: 9600 },
                  ],
                }
              : undefined}
          />
        {/if}
      </ToolCallGroup>
    {/key}
  </div>
</div>

<style>:global {
.tc-demo { grid-template-columns: minmax(0px, 460px); place-content: start center; align-self: stretch; width: 100%; padding-top: 56px; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.tc-demo__chat { gap: 18px; min-width: 0px; display: grid; }
.tc-demo__you { color: rgb(23, 23, 23); background: rgb(240, 240, 240); border-radius: 18px 18px 6px; justify-self: end; max-width: 88%; margin: 0px; padding: 10px 14px; font-size: 14px; line-height: 1.45; }
:where(.dark, [data-theme="dark"]) .tc-demo__you { color: rgb(237, 237, 237); background: rgb(38, 38, 40); }
.doc-card__preview .tc-demo { grid-template-columns: auto; padding: 44px 20px 0px; position: absolute; inset: 0px; }
.doc-card__preview .tc-demo__you { display: none; }
.doc-card__preview .tc-demo__chat { zoom: 0.7; width: 420px; }
.stage:has(.tc-demo) { height: 580px; }
@media (width <= 760px) {
  .stage:has(.tc-demo) { height: 680px; padding-left: 16px; padding-right: 16px; }
  .tc-demo { padding-top: 70px; }
}
/* A call opened by hand can run past the stage, so the stage grows with it. The replay only opens the
   failed call, which fits, so the stage keeps its height while the run plays on its own. */
.stage:has(.tc-demo .ui-tclc[data-open]:not([data-status="error"])) { height: auto; min-height: 580px; }
@media (width <= 760px) {
  .stage:has(.tc-demo .ui-tclc[data-open]:not([data-status="error"])) { min-height: 680px; }
}
.doc-card__preview .tc-demo:has(.ui-tclc-group) { padding-top: 48px; }
.doc-card__preview .tc-demo__chat:has(.ui-tclc-group) { zoom: 0.7; }
.stage .tc-demo .ui-tclc-group { zoom: 1.08; }
}</style>
