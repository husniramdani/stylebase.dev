import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react"

import { Button as Clean } from "../../registry/stylebase/ui/button"

// The preview: three labelled rows (styles, icons and sizes, feedback and states).
// Copy buttons flash "Copied", the upload button shows its loading state, then a check.

const css = `
.button-demo { --text-muted: var(--doc-muted); place-items: center; display: grid; }
.button-demo__row { flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; display: flex; }
.button-demo__compact { display: none; }
.button-demo__showcase { text-align: center; gap: 22px; display: grid; }
.button-demo__showcase section { gap: 10px; display: grid; }
.button-demo__showcase h4 { color: var(--text-muted); margin: 0px; font-size: 13px; font-weight: 400; }
.button-demo__status { min-height: 1.4em; color: var(--text-muted); margin: 4px 0px 0px; font-size: 13px; }
.doc-card__preview .button-demo__showcase { display: none; }
.doc-card__preview .button-demo__compact { flex-wrap: nowrap; gap: 6px; display: flex; }
.doc-card__preview .button-demo .ui-button { --h: 32px; --px: 12px; --gap: 6px; --fs: 13px; --icon: 16px; --radius: 10px; }
.button-demo__slot { justify-content: center; display: inline-flex; }
.stage .button-demo .ui-buttonc { zoom: 1.15; }
`

function icons(strokeWidth: number) {
  const Icon = ({
    children,
    width = strokeWidth,
  }: {
    children: ReactNode
    width?: number
  }) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
  return {
    Upload: () => (
      <Icon>
        <path d="M16.5 7.5S13.19 3 12 3 7.5 7.5 7.5 7.5M12 4v11" />
        <path d="M3 16.5v1.5A3 3 0 0 0 6 21h12a3 3 0 0 0 3-3v-1.5" />
      </Icon>
    ),
    Send: () => (
      <Icon>
        <path d="M12 5.5V19" />
        <path d="M18 11s-4.42-6-6-6-6 6-6 6" />
      </Icon>
    ),
    Trash: () => (
      <Icon>
        <path d="m19.5 5.5-.62 10.03c-.16 2.56-.24 3.84-.88 4.76a4 4 0 0 1-1.2 1.13C15.84 22 14.56 22 12 22s-3.86 0-4.82-.59a4 4 0 0 1-1.2-1.13c-.64-.92-.72-2.2-.88-4.76L4.5 5.5" />
        <path d="M3 5.5h18M16.06 5.5l-.69-1.41c-.45-.94-.68-1.4-1.07-1.7a2 2 0 0 0-.27-.17C13.6 2 13.07 2 12.03 2c-1.06 0-1.6 0-2.04.23a2 2 0 0 0-.27.18c-.4.3-.62.79-1.06 1.76L8.05 5.5M9.5 16.5v-6M14.5 16.5v-6" />
      </Icon>
    ),
    Plus: () => (
      <Icon>
        <path d="M12 4v16M20 12H4" />
      </Icon>
    ),
    Arrow: () => (
      <Icon>
        <path d="M18.5 12H5" />
        <path d="M13 18s6-4.42 6-6-6-6-6-6" />
      </Icon>
    ),
    Dots: () => (
      <Icon width={2.5}>
        <path d="M6 12h.01M12 12h.01M18 12h.01" />
      </Icon>
    ),
    Copy: () => (
      <Icon>
        <path d="M7.5 14.5c0-3.3 0-4.95 1.03-5.97C9.55 7.5 11.2 7.5 14.5 7.5s4.95 0 5.97 1.03c1.03 1.02 1.03 2.67 1.03 5.97s0 4.95-1.03 5.97c-1.02 1.03-2.67 1.03-5.97 1.03s-4.95 0-5.97-1.03C7.5 19.45 7.5 17.8 7.5 14.5Z" />
        <path d="M7.5 16.5c-1.4 0-2.1 0-2.66-.2a3 3 0 0 1-2.14-2.14c-.2-.57-.2-1.27-.2-2.66v-2c0-3.3 0-4.95 1.03-5.97C4.55 2.5 6.2 2.5 9.5 2.5h2c1.4 0 2.1 0 2.66.2a3 3 0 0 1 2.14 2.14c.2.57.2 1.27.2 2.66" />
      </Icon>
    ),
    Check: () => (
      <Icon>
        <path d="M5 14l3.5 3.5L19 6.5" />
      </Icon>
    ),
  }
}

/** Holds the width of the button it wraps, so a shorter label never shifts its neighbours */
function Slot({
  children,
  lock = true,
}: {
  children: ReactNode
  lock?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const slot = ref.current
    const button = slot?.firstElementChild
    if (!lock || !slot || !button) return
    let max = 0
    const fit = () => {
      const width = button.getBoundingClientRect().width
      if (width > max) slot.style.minWidth = `${(max = width)}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(button)
    return () => observer.disconnect()
  }, [lock])
  return (
    <span className="button-demo__slot" ref={ref}>
      {children}
    </span>
  )
}

/** true for `ms` after each call */
function useFlash(ms: number) {
  const [on, setOn] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const flash = () => {
    clearTimeout(timer.current)
    setOn(true)
    timer.current = window.setTimeout(() => setOn(false), ms)
  }
  return [on, flash] as const
}

function demo(Button: typeof Clean, strokeWidth: number): ComponentType {
  const I = icons(strokeWidth)
  return function ButtonDemo() {
    const [linkCopied, copyLink] = useFlash(1600)
    const [copied, copy] = useFlash(1600)
    const [upload, setUpload] = useState<"idle" | "loading" | "done">("idle")
    const timer = useRef<number>(undefined)
    useEffect(() => () => clearTimeout(timer.current), [])

    const startUpload = () => {
      setUpload("loading")
      timer.current = window.setTimeout(() => setUpload("done"), 1800)
    }
    const status =
      upload === "loading"
        ? "Uploading…"
        : upload === "done"
          ? "Upload complete"
          : " "

    return (
      <div className="button-demo">
        <style href="demo-button" precedence="default">
          {css}
        </style>
        <div className="button-demo__row button-demo__compact">
          <Slot lock={false}>
            <Button variant="ghost">Cancel</Button>
          </Slot>
          <Slot lock={false}>
            <Button variant="secondary" icon={<I.Upload />}>
              Upload
            </Button>
          </Slot>
          <Slot lock={false}>
            <Button iconRight={<I.Send />}>Send</Button>
          </Slot>
        </div>
        <div className="button-demo__showcase">
          <section>
            <h4>Styles</h4>
            <div className="button-demo__row">
              <Slot>
                <Button>Save changes</Button>
              </Slot>
              <Slot>
                <Button variant="secondary">Secondary</Button>
              </Slot>
              <Slot>
                <Button variant="ghost">Ghost</Button>
              </Slot>
              <Slot>
                <Button variant="destructive" icon={<I.Trash />}>
                  Delete
                </Button>
              </Slot>
            </div>
          </section>
          <section>
            <h4>Icons and sizes</h4>
            <div className="button-demo__row">
              <Slot>
                <Button variant="secondary" size="sm" icon={<I.Plus />}>
                  Add item
                </Button>
              </Slot>
              <Slot>
                <Button iconRight={<I.Arrow />}>Continue</Button>
              </Slot>
              <Slot>
                <Button
                  variant="ghost"
                  icon={<I.Dots />}
                  aria-label="More options"
                />
              </Slot>
              <Slot>
                <Button variant="secondary" size="lg">
                  Large
                </Button>
              </Slot>
            </div>
          </section>
          <section>
            <h4>Feedback and states</h4>
            <div className="button-demo__row">
              <Slot>
                <Button
                  variant="secondary"
                  icon={linkCopied ? <I.Check /> : <I.Copy />}
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(location.href)
                      .catch(() => {})
                    copyLink()
                  }}
                >
                  {linkCopied ? "Copied" : "Copy link"}
                </Button>
              </Slot>
              <Slot>
                <Button
                  variant="secondary"
                  icon={copied ? <I.Check /> : <I.Copy />}
                  aria-label={copied ? "Copied" : "Copy"}
                  onClick={copy}
                />
              </Slot>
              <Slot>
                <Button
                  variant="secondary"
                  icon={upload === "done" ? <I.Check /> : <I.Upload />}
                  loading={upload === "loading"}
                  onClick={startUpload}
                >
                  Upload file
                </Button>
              </Slot>
              <Slot>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </Slot>
            </div>
            <p className="button-demo__status" aria-live="polite">
              {status}
            </p>
          </section>
        </div>
      </div>
    )
  }
}

export default {
  clean: demo(Clean, 1.6),
}
