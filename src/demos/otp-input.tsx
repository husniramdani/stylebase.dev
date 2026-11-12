import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react"

import {
  OtpInput as Clean,
  type OtpStatus,
} from "../../registry/stylebase/ui/otp-input"
import { OtpInput as Classic } from "../../registry/stylebase/ui/otp-input-classic"

const css = `
.otp-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.otp-demo__tray { box-sizing: border-box; -webkit-font-smoothing: antialiased; background: rgb(240, 240, 240); border-radius: 20px; min-width: 0px; padding: 4px; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.otp-demo__card { text-align: center; background: rgb(255, 255, 255); border-radius: 16px; justify-items: center; padding: 28px 24px 22px; display: grid; box-shadow: rgb(236, 236, 236) 0px 0px 0px 1px, rgba(0, 0, 0, 0.04) 0px 1px 2px; }
.otp-demo__icon { color: rgb(143, 143, 143); background: rgb(244, 244, 245); border-radius: 12px; place-items: center; width: 44px; height: 44px; margin-bottom: 14px; display: grid; box-shadow: rgb(236, 236, 236) 0px 0px 0px 1px inset; }
.otp-demo__icon svg { fill: none; stroke: currentcolor; stroke-width: 1.7px; stroke-linecap: round; stroke-linejoin: round; width: 22px; height: 22px; }
.otp-demo__title { letter-spacing: -0.01em; color: rgb(23, 23, 23); margin: 0px; font-size: 16px; font-weight: 600; }
.otp-demo__text { color: rgb(143, 143, 143); overflow-wrap: anywhere; margin: 4px 0px 20px; font-size: 13.5px; }
.otp-demo__text strong { color: rgb(64, 64, 64); font-weight: 500; }
.otp-demo__hint { text-align: center; color: rgb(143, 143, 143); margin: 0px; padding: 10px 12px 8px; font-size: 12.5px; }
.otp-demo__hint span { font-variant-numeric: tabular-nums; color: rgb(64, 64, 64); }
:where(.dark, [data-theme="dark"]) .otp-demo__tray { background: rgb(17, 17, 19); }
:where(.dark, [data-theme="dark"]) .otp-demo__card { background: rgb(25, 25, 27); box-shadow: rgb(42, 42, 46) 0px 0px 0px 1px, rgba(0, 0, 0, 0.2) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .otp-demo__icon { color: rgb(139, 139, 146); background: rgb(34, 34, 37); box-shadow: rgb(42, 42, 46) 0px 0px 0px 1px inset; }
:where(.dark, [data-theme="dark"]) .otp-demo__title { color: rgb(237, 237, 237); }
:where(.dark, [data-theme="dark"]) .otp-demo__text, :where(.dark, [data-theme="dark"]) .otp-demo__hint { color: rgb(139, 139, 146); }
:where(.dark, [data-theme="dark"]) .otp-demo__text strong, :where(.dark, [data-theme="dark"]) .otp-demo__hint span { color: rgb(200, 200, 204); }
@media (width <= 420px) { .otp-demo__card { padding: 24px 12px 20px; } }
.doc-card__preview .otp-demo { grid-template-columns: auto; padding: 40px 0px 6px; position: absolute; inset: 0px; }
.doc-card__preview .otp-demo__tray { zoom: 0.54; width: 400px; }
.stage:has(.otp-demo) { height: 480px; padding: 48px 32px; }
@media (width <= 760px) { .stage:has(.otp-demo) { height: 460px; padding: 52px 12px 16px; } }
@media (width <= 560px) { .stage:has(.otp-demo) { align-items: start; height: 450px; padding-top: 126px; } }
.otp-democ { box-sizing: border-box; -webkit-font-smoothing: antialiased; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; font-family: Inter, InterVariable, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; overflow: hidden; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.otp-democ__body { text-align: center; justify-items: center; padding: 28px 24px 20px; display: grid; }
.otp-democ__icon { color: rgba(0, 0, 0, 0.447); background: rgb(255, 255, 255); border-radius: 8px; place-items: center; width: 36px; height: 36px; margin-bottom: 12px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.otp-democ__icon svg { fill: none; stroke: currentcolor; stroke-width: 1.1px; stroke-linecap: round; stroke-linejoin: round; width: 16px; height: 16px; }
.otp-democ__title { color: rgb(0, 0, 0); margin: 0px; font-size: 15px; font-weight: 500; line-height: 24px; }
.otp-democ__text { color: rgba(0, 0, 0, 0.61); overflow-wrap: anywhere; margin: 2px 0px 20px; font-size: 13px; line-height: 20px; }
.otp-democ__text strong { color: rgba(0, 0, 0, 0.88); font-weight: 500; }
.otp-democ__hint { text-align: center; color: rgba(0, 0, 0, 0.45); border-top: 0.5px solid rgba(0, 0, 0, 0.06); margin: 0px; padding: 10px 16px; font-size: 12px; line-height: 16px; }
.otp-democ__hint span { font-variant-numeric: tabular-nums; color: rgba(0, 0, 0, 0.88); }
:where(.dark, [data-theme="dark"]) .otp-democ, :where(.dark, [data-theme="dark"]) .otp-democ__icon { background: rgb(28, 28, 30); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .otp-democ__icon { color: rgba(255, 255, 255, 0.5); }
:where(.dark, [data-theme="dark"]) .otp-democ__title { color: rgb(255, 255, 255); }
:where(.dark, [data-theme="dark"]) .otp-democ__text { color: rgba(255, 255, 255, 0.62); }
:where(.dark, [data-theme="dark"]) .otp-democ__text strong, :where(.dark, [data-theme="dark"]) .otp-democ__hint span { color: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) .otp-democ__hint { color: rgba(255, 255, 255, 0.46); border-top-color: rgba(255, 255, 255, 0.08); }
@media (width <= 420px) { .otp-democ__body { padding: 24px 12px 20px; } }
.doc-card__preview .otp-democ { zoom: 0.56; width: 400px; }
`

const CODE = "482913"
const WRONG_CODE = "481973"

function demo(OtpInput: typeof Clean, classic: boolean): ComponentType {
  return function OtpInputDemo() {
    const [code, setCode] = useState("")
    const [status, setStatus] = useState<OtpStatus>("idle")
    const [tries, setTries] = useState(3)
    const timers = useRef<number[]>([])
    const touring = useRef(true)
    const later = useCallback(
      (delay: number, fn: () => void) =>
        timers.current.push(window.setTimeout(fn, delay)),
      []
    )
    const clearTimers = () => {
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
    const verify = useCallback(
      (value: string) => {
        setStatus("verifying")
        later(1000, () => {
          if (value === CODE) {
            setStatus("success")
            later(3200, () => {
              setCode("")
              setStatus("idle")
              setTries(3)
            })
          } else {
            setTries((n) => Math.max(0, n - 1))
            setStatus("error")
          }
        })
      },
      [later]
    )

    useEffect(() => {
      let delay = 700
      const typeCode = (value: string) => {
        for (let i = 1; i <= value.length; i++) {
          const prefix = value.slice(0, i)
          later(delay, () => setCode(prefix))
          delay += 150
        }
      }
      typeCode(WRONG_CODE)
      later(delay + 150, () => verify(WRONG_CODE))
      delay += 2850
      later(delay, () => setStatus("idle"))
      typeCode(CODE)
      later(delay + 150, () => {
        touring.current = false
        verify(CODE)
      })
      return clearTimers
    }, [later, verify])

    const stopTour = () => {
      if (!touring.current) return
      touring.current = false
      clearTimers()
      setCode("")
      setStatus("idle")
    }
    const part = classic ? "otp-demo" : "otp-democ"

    return (
      <div
        className="otp-demo"
        onPointerDownCapture={stopTour}
        onKeyDownCapture={stopTour}
        onFocusCapture={stopTour}
      >
        <style href="demo-otp-input" precedence="default">
          {css}
        </style>
        <div className={classic ? "otp-demo__tray" : "otp-democ"}>
          <div className={classic ? "otp-demo__card" : "otp-democ__body"}>
            <span className={`${part}__icon`} aria-hidden="true">
              {classic ? (
                <svg viewBox="0 0 24 24">
                  <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
                  <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16">
                  <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="2" />
                  <path d="M2.5 4.75l5.5 4 5.5-4" />
                </svg>
              )}
            </span>
            <h3 className={`${part}__title`}>Check your email</h3>
            <p className={`${part}__text`}>
              We sent a code to <strong>maya@acme.com</strong>
            </p>
            <OtpInput
              className="otp-demo__otp"
              separator
              align="center"
              value={code}
              status={status}
              errorMessage={
                tries > 0
                  ? `That code didn't work. ${tries} ${tries === 1 ? "try" : "tries"} left.`
                  : "That code didn't work. Request a new code."
              }
              onChange={(value) => {
                setCode(value)
                if (status === "error" && value) setStatus("idle")
              }}
              onComplete={verify}
              onResend={() => setTries(3)}
              resendIn={30}
            />
          </div>
          <p className={`${part}__hint`}>
            Demo code: <span>482&nbsp;913</span>
          </p>
        </div>
      </div>
    )
  }
}

export default {
  clean: demo(Clean, false),
  classic: demo(Classic, true),
}
