import { useState, type ComponentType } from "react"

import { NumberTicker } from "../../registry/stylebase/ui/number-ticker"

// The preview: a revenue card whose total and change roll in on first view; − and + move both by a random step.

const css = `
.number-ticker-demo { -webkit-font-smoothing: antialiased; place-items: center; width: 100%; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.ntd-card { color: #171717; background: #fff; border: 1px solid #e5e5e5; border-radius: 16px; width: min(100%, 300px); padding: 20px 20px 16px; box-shadow: 0 1px 2px #0000000f; }
.ntd-head { justify-content: space-between; align-items: baseline; gap: 12px; font-size: 13px; line-height: 18px; display: flex; }
.ntd-label { font-weight: 500; }
.ntd-period { color: #8f8f8f; }
.ntd-value { letter-spacing: -0.03em; margin-top: 10px; font-size: 38px; font-weight: 600; line-height: 1; }
.ntd-meta { align-items: center; gap: 8px; margin-top: 12px; font-size: 12.5px; display: flex; }
.ntd-delta { color: #15803d; background: #e9f9ef; border-radius: 999px; align-items: center; gap: 4px; height: 22px; padding: 0 8px 0 7px; font-weight: 500; display: inline-flex; }
.ntd-delta svg { transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
.ntd-delta[data-down] { color: #c02626; background: #fdecec; }
.ntd-delta[data-down] svg { transform: rotate(180deg); }
.ntd-vs { color: #8f8f8f; }
.ntd-actions { border-top: 1px solid #f0f0f0; gap: 6px; margin-top: 18px; padding-top: 14px; display: flex; }
.ntd-btn { color: #171717; height: 30px; font: inherit; cursor: pointer; background: #fff; border: 0; border-radius: 9px; flex: 1; margin: 0; padding: 0 12px; font-size: 15px; font-weight: 500; line-height: 1; transition: background-color 0.15s; box-shadow: 0 0 0 1px #e5e5e5; }
.ntd-btn:hover { background: #f7f7f7; }
.ntd-btn:focus-visible { outline-offset: 2px; outline: 2px solid #2f6bff; }
:where(.dark, [data-theme="dark"]) .ntd-card { color: #ededed; background: #232326; border-color: #ffffff14; }
:where(.dark, [data-theme="dark"]) .ntd-delta { color: #4ade80; background: #22c55e24; }
:where(.dark, [data-theme="dark"]) .ntd-delta[data-down] { color: #f87171; background: #ef444429; }
:where(.dark, [data-theme="dark"]) .ntd-actions { border-top-color: #ffffff12; }
:where(.dark, [data-theme="dark"]) .ntd-btn { color: #ededed; background: #2c2c30; box-shadow: 0 0 0 1px #ffffff1a; }
:where(.dark, [data-theme="dark"]) .ntd-btn:hover { background: #343439; }
.doc-card__preview .number-ticker-demo { position: absolute; inset: 0; }
.doc-card__preview .number-ticker-demo .ntd-card { zoom: 0.7; }
`

const money: Intl.NumberFormatOptions = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}
const percent: Intl.NumberFormatOptions = {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
}
const between = (min: number, max: number) =>
  Math.round(min + Math.random() * (max - min))

function NumberTickerDemo() {
  const [revenue, setRevenue] = useState(48240)
  const [change, setChange] = useState(0.124)
  const step = (sign: number) => {
    setRevenue((v) => Math.max(0, v + sign * between(600, 6400)))
    setChange(
      (v) => Math.round((v + (sign * between(8, 46)) / 1000) * 1000) / 1000
    )
  }

  return (
    <div className="number-ticker-demo">
      <style href="demo-number-ticker" precedence="default">
        {css}
      </style>
      <div className="ntd-card">
        <div className="ntd-head">
          <span className="ntd-label">Revenue</span>
          <span className="ntd-period">This month</span>
        </div>
        <div className="ntd-value">
          <NumberTicker value={revenue} format={money} locale="en-US" />
        </div>
        <div className="ntd-meta">
          <span className="ntd-delta" data-down={change < 0 || undefined}>
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path
                d="M6 2.5v7M2.75 5.75 6 2.5l3.25 3.25"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <NumberTicker
              value={change}
              format={percent}
              locale="en-US"
              duration={700}
              delay={150}
            />
          </span>
          <span className="ntd-vs">vs last month</span>
        </div>
        <div className="ntd-actions">
          <button
            type="button"
            className="ntd-btn"
            aria-label="Decrease revenue"
            onClick={() => step(-1)}
          >
            −
          </button>
          <button
            type="button"
            className="ntd-btn"
            aria-label="Increase revenue"
            onClick={() => step(1)}
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}

export default { clean: NumberTickerDemo as ComponentType }
