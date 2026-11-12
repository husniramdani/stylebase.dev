import { useEffect, useRef, useState } from "react"

import {
  MessageActions,
  MessageText,
} from "../../registry/stylebase/ui/message-actions"

// The preview: an AI answer whose action bar plays itself – copy, a thumbs down with a reason, a regenerate
// and a walk through the versions – until the visitor points at it or focuses it, then it is theirs.

const css = `
.ma-demo {
  display: grid; grid-template-columns: min(400px, 100%); place-content: start center; width: 100%; height: 330px;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.mac-demo__card {
  border-radius: 10px; background: rgb(255, 255, 255); color: rgba(0, 0, 0, 0.88); font-size: 13px; line-height: 20px;
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
.mac-demo__body { padding: 16px 16px 14px; }
.mac-demo__ask {
  width: fit-content; max-width: 85%; margin: 0 0 14px auto; padding: 6px 10px; border-radius: 8px;
  background: rgba(0, 0, 0, 0.03); color: rgba(0, 0, 0, 0.88); box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px inset;
}
.mac-demo__who { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; color: rgba(0, 0, 0, 0.45); font-size: 12px; line-height: 16px; }
.mac-demo__dot { width: 8px; height: 8px; border-radius: 2px; background: rgb(217, 119, 87); }
.mac-demo__answer { color: rgba(0, 0, 0, 0.88); transition: opacity 0.3s; }
.mac-demo__answer[data-writing] { animation: ma-demo-writing 1s ease-in-out infinite; }
@keyframes ma-demo-writing { 50% { opacity: 0.4; } }
.mac-demo__foot { padding: 8px; border-top: 0.5px solid rgba(0, 0, 0, 0.06); }
:where(.dark, [data-theme="dark"]) .mac-demo__card {
  background: rgb(28, 28, 30); color: rgba(255, 255, 255, 0.9);
  box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .mac-demo__ask {
  background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.9); box-shadow: rgba(255, 255, 255, 0.08) 0 0 0 0.5px inset;
}
:where(.dark, [data-theme="dark"]) .mac-demo__who { color: rgba(255, 255, 255, 0.46); }
:where(.dark, [data-theme="dark"]) .mac-demo__answer { color: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) .mac-demo__foot { border-top-color: rgba(255, 255, 255, 0.08); }
@media (prefers-reduced-motion: reduce) {
  .mac-demo__answer[data-writing] { opacity: 0.5; animation: none; }
}

.doc-card__preview .ma-demo { position: absolute; inset: 44px 0 0; grid-template-columns: auto; height: auto; }
.doc-card__preview .mac-demo__card { zoom: 0.58; width: 400px; }
.stage:has(.ma-demo) { height: 480px; }
@media (width <= 760px) {
  .ma-demo { height: auto; min-height: 340px; }
  .stage:has(.ma-demo) { align-items: start; height: 560px; padding: 120px 16px 24px; }
}
`

const answers = [
  "Version 2.4 adds shared workspaces, cuts sync time in half and fixes the export bug on Windows.",
  "Shared workspaces arrive in 2.4, sync is twice as fast, and exports on Windows work again.",
  "In short: teams can now share a workspace, syncing takes half as long and Windows exports are fixed.",
]
const ask = "Summarize the 2.4 release notes in one sentence."

function MessageActionsDemo() {
  const root = useRef<HTMLDivElement>(null)
  const [round, setRound] = useState(0)
  const [count, setCount] = useState(1)
  const [version, setVersion] = useState(0)
  const [writing, setWriting] = useState(false)
  const [live, setLive] = useState(false)
  const stopped = useRef(false)

  const regenerate = () => {
    if (writing) return
    setWriting(true)
    window.setTimeout(() => {
      setWriting(false)
      setCount((n) => Math.min(answers.length, n + 1))
    }, 1000)
  }

  // A new version is shown as soon as it arrives
  const [seen, setSeen] = useState(count)
  if (seen !== count) {
    setSeen(count)
    setVersion(count - 1)
  }

  // The scripted tour: each step clicks a part of the bar, then the round starts over
  useEffect(() => {
    const click = (selector: string) => () =>
      root.current?.querySelector<HTMLElement>(selector)?.click()
    const steps: [number, () => void][] = [
      [700, click(".ui-mac__btn--copy")],
      [1000, click(".ui-mac__btn--down")],
      [700, click(".ui-mac__chip:nth-child(2)")],
      [900, click(".ui-mac__send")],
      [2600, click(".ui-mac__btn--regenerate")],
      [2800, click(".ui-mac__step[data-dir='prev']")],
      [2000, click(".ui-mac__step[data-dir='next']")],
      [
        3000,
        () => {
          setCount(1)
          setVersion(0)
          setRound((r) => r + 1)
        },
      ],
    ]
    let i = 0
    let timer = 0
    const next = () => {
      if (stopped.current || i >= steps.length) return
      timer = window.setTimeout(() => {
        if (stopped.current) return
        steps[i][1]()
        i++
        next()
      }, steps[i][0])
    }
    next()
    return () => window.clearTimeout(timer)
  }, [round])

  // The visitor takes over: the tour stops and Copy copies for real
  const takeOver = () => {
    stopped.current = true
    setLive(true)
  }
  const text = answers[version]

  return (
    <div
      ref={root}
      className="ma-demo ma-demo--clean"
      onPointerEnter={takeOver}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
      onFocusCapture={takeOver}
    >
      <style href="demo-message-actions" precedence="default">
        {css}
      </style>
      <div className="mac-demo__card" data-ui-message="">
        <div className="mac-demo__body">
          <p className="mac-demo__ask">{ask}</p>
          <div className="mac-demo__who">
            <span className="mac-demo__dot" aria-hidden="true" />
            Sonnet 5.5
          </div>
          <div
            className="mac-demo__answer"
            data-writing={writing ? "" : undefined}
          >
            <MessageText version={version}>{text}</MessageText>
          </div>
        </div>
        <div className="mac-demo__foot">
          <MessageActions
            key={round}
            text={live ? text : undefined}
            versions={count}
            version={version}
            onVersionChange={setVersion}
            onRegenerate={regenerate}
            regenerating={writing}
          />
        </div>
      </div>
    </div>
  )
}

export default { clean: MessageActionsDemo }
