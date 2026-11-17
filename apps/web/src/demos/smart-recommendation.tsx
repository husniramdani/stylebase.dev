import {
  SmartRecommendation,
  type Recommendation,
} from "../../registry/stylebase/ui/smart-recommendation"

// The preview: tonight's sync, with two alternatives to pick from instead.

const css = `
.recommendation-demo { grid-template-columns: minmax(0px, 440px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .recommendation-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .recommendation-demo .ui-src { zoom: 0.7; width: 440px; max-width: none; }
`

const options: Recommendation[] = [
  {
    id: "incremental",
    label: "Incremental sync",
    reason: (
      <>
        Only 4% of rows changed since yesterday – switching to{" "}
        <strong>Incremental sync</strong> saves about 40 minutes.
      </>
    ),
    signal: 3,
  },
  {
    id: "full",
    label: "Full refresh",
    reason: (
      <>
        A <strong>Full refresh</strong> rebuilds every table. Safest after
        schema changes, but takes about 50 minutes.
      </>
    ),
    signal: 1,
  },
  {
    id: "skip",
    label: "Skip tonight",
    reason: (
      <>
        <strong>Skip tonight</strong> keeps yesterday's data. Fine if nobody
        needs fresh numbers tomorrow morning.
      </>
    ),
    signal: 0,
  },
]

function SmartRecommendationDemo() {
  return (
    <div className="recommendation-demo">
      <style href="demo-smart-recommendation" precedence="default">
        {css}
      </style>
      <SmartRecommendation options={options} />
    </div>
  )
}

export default { clean: SmartRecommendationDemo }
