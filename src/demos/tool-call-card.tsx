import { useEffect, useRef, useState, type ComponentType } from "react"

import {
  ToolCallCard,
  ToolCallGroup,
} from "../../registry/stylebase/ui/tool-call-card"

// The preview: a chat turn where an agent searches the web, fails to fetch a
// page and retries, then looks up deals. The group folds once all calls are
// done and the run replays, until someone opens or closes the group or a call.

const css = `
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
`

// When each step of the run starts, in ms; the last one folds the group
const STEPS = [0, 1500, 2700, 4300, 5400, 6700, 8000]
const REPLAY = 11500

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
}

const SearchIcon = () => (
  <svg viewBox="0 0 16 16">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
)
const PageIcon = () => (
  <svg viewBox="0 0 16 16">
    <path d="M4 2.75h5l3 3v7.5H4z" />
    <path d="M9 2.75v3h3M6 9h4M6 11h3" />
  </svg>
)
const DatabaseIcon = () => (
  <svg viewBox="0 0 16 16">
    <ellipse cx="8" cy="4" rx="4.75" ry="1.75" />
    <path d="M3.25 4v8c0 .97 2.13 1.75 4.75 1.75s4.75-.78 4.75-1.75V4M3.25 8c0 .97 2.13 1.75 4.75 1.75S12.75 8.97 12.75 8" />
  </svg>
)

const ToolCallCardDemo: ComponentType = () => {
  const [run, setRun] = useState(0)
  const [step, setStep] = useState(0)
  const [open, setOpen] = useState(true)
  const touched = useRef(false)
  // Opening or closing anything by hand, or a retry, stops the replay, so it stays as the visitor left it
  const touch = () => {
    touched.current = true
  }

  useEffect(() => {
    const timers = STEPS.slice(1).map((at, i) =>
      window.setTimeout(() => setStep((s) => Math.max(s, i + 1)), at)
    )
    timers.push(
      window.setTimeout(() => !touched.current && setOpen(false), STEPS[6])
    )
    timers.push(
      window.setTimeout(() => {
        if (touched.current) return
        // Start the run over: first call running, group open
        setStep(0)
        setOpen(true)
        setRun((n) => n + 1)
      }, REPLAY)
    )
    return () => timers.forEach(clearTimeout)
  }, [run])

  const fetchStatus = step === 2 ? "error" : step >= 4 ? "success" : "running"

  return (
    <div className="tc-demo">
      <style href="demo-tool-call-card" precedence="default">
        {css}
      </style>
      <div className="tc-demo__chat">
        <p className="tc-demo__you">
          Compare CRM pricing for our 10-person team and check open deals.
        </p>
        <ToolCallGroup
          key={run}
          open={open}
          onOpenChange={(next) => {
            touch()
            setOpen(next)
          }}
        >
          <ToolCallCard
            name="search_web"
            onOpenChange={touch}
            icon={<SearchIcon />}
            status={step >= 1 ? "success" : "running"}
            summary={
              step >= 1
                ? "Searched the web for 'CRM pricing 2026'"
                : "Searching the web for 'CRM pricing 2026'"
            }
            args={{
              query: "CRM pricing 2026 small sales team",
              max_results: 5,
            }}
            result={step >= 1 ? searchResult : undefined}
          />
          {step >= 1 && (
            <ToolCallCard
              name="fetch_page"
              onOpenChange={touch}
              icon={<PageIcon />}
              status={fetchStatus}
              summary={
                fetchStatus === "success"
                  ? "Read hubspot.com/pricing"
                  : "Reading hubspot.com/pricing"
              }
              args={{
                url: "https://www.hubspot.com/pricing/sales",
                timeout_ms: 8000,
              }}
              result={
                fetchStatus === "success"
                  ? { status: 200, title: "Sales Hub Pricing", words: 2140 }
                  : undefined
              }
              error="Request timed out after 8s – hubspot.com didn't respond."
              onRetry={() => {
                touch()
                setStep((s) => Math.max(s, 3))
              }}
            />
          )}
          {step >= 4 && (
            <ToolCallCard
              name="crm.list_deals"
              onOpenChange={touch}
              icon={<DatabaseIcon />}
              status={step >= 5 ? "success" : "running"}
              summary={
                step >= 5
                  ? "Found 4 open deals in negotiation"
                  : "Looking up open deals"
              }
              args={{ stage: "negotiation", owner: "me", limit: 10 }}
              result={
                step >= 5
                  ? {
                      count: 4,
                      deals: [
                        { name: "Northwind", value: 18400 },
                        { name: "Globex", value: 9600 },
                      ],
                    }
                  : undefined
              }
            />
          )}
        </ToolCallGroup>
      </div>
    </div>
  )
}

export default { clean: ToolCallCardDemo }
