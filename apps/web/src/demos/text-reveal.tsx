import { useState, type ComponentType } from "react"

import { TextReveal } from "../../registry/stylebase/ui/text-reveal"

// The preview: a headline and a sentence that arrive word by word; Replay plays them again.

const css = `
.text-reveal-demo { text-align: center; justify-items: center; gap: 28px; width: 100%; font-family: Inter, system-ui, sans-serif; display: grid; }
.text-reveal-demo__copy { gap: 14px; max-width: 460px; display: grid; }
.text-reveal-demo__title { letter-spacing: -0.03em; color: #171717; text-wrap: balance; margin: 0; font-size: clamp(30px, 5vw, 44px); font-weight: 600; line-height: 1.1; }
.text-reveal-demo__body { color: #8f8f8f; text-wrap: pretty; margin: 0; font-size: 16px; line-height: 1.55; }
.text-reveal-demo__replay { color: #171717; cursor: pointer; background: #fff; border: 0; border-radius: 9px; height: 30px; padding: 0 12px; font: 500 12.5px/1 Inter, system-ui, sans-serif; box-shadow: 0 0 0 1px #e5e5e5; }
.text-reveal-demo__replay:hover { background: #fafafa; }
.doc-card__preview .text-reveal-demo { place-content: center; padding: 0 28px; position: absolute; inset: 0; }
.doc-card__preview .text-reveal-demo__copy { gap: 8px; max-width: 280px; }
.doc-card__preview .text-reveal-demo__title { font-size: 24px; }
.doc-card__preview .text-reveal-demo__body { font-size: 12.5px; }
.doc-card__preview .text-reveal-demo__replay { display: none; }
:where(.dark, [data-theme="dark"]) .text-reveal-demo__title { color: #ededed; }
:where(.dark, [data-theme="dark"]) .text-reveal-demo__replay { color: #ededed; background: #232326; box-shadow: 0 0 0 1px #ffffff14; }
:where(.dark, [data-theme="dark"]) .text-reveal-demo__replay:hover { background: #2a2a2e; }
`

function TextRevealDemo() {
  const [run, setRun] = useState(0)
  return (
    <div className="text-reveal-demo">
      <style href="demo-text-reveal" precedence="default">
        {css}
      </style>
      <div key={run} className="text-reveal-demo__copy">
        <TextReveal
          as="h2"
          className="text-reveal-demo__title"
          text="Words that arrive one at a time."
        />
        <TextReveal
          className="text-reveal-demo__body"
          text="Each word fades in out of a soft blur and rises into place, so a sentence reads like it is being spoken."
          delay={260}
          stagger={22}
        />
      </div>
      <button
        type="button"
        className="text-reveal-demo__replay"
        onClick={() => setRun((n) => n + 1)}
      >
        Replay
      </button>
    </div>
  )
}

export default { clean: TextRevealDemo as ComponentType }
