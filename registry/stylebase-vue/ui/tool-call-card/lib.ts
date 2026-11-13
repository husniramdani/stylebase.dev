import { h, onBeforeUnmount, ref, type FunctionalComponent } from "vue"

/**
 * Live ms while running, the final value after. accumulate = add up several running stretches.
 * Call sync(running, startedAt) after every render (onMounted, onUpdated) – it acts only when they changed.
 */
export function useStopwatch(accumulate: boolean) {
  let start: number | null = null
  let base = 0
  let timer = 0
  let deps: [boolean, number | undefined] | null = null
  const ms = ref<number | null>(null)
  function sync(running: boolean, startedAt: number | undefined) {
    if (deps && deps[0] === running && deps[1] === startedAt) return
    deps = [running, startedAt]
    window.clearInterval(timer)
    if (!running) {
      if (start !== null) {
        base += Date.now() - start
        start = null
        ms.value = base
      }
      return
    }
    if (!accumulate) base = 0
    start = startedAt ?? Date.now()
    const tick = () => (ms.value = base + Date.now() - (start ?? Date.now()))
    tick()
    timer = window.setInterval(tick, 100)
  }
  onBeforeUnmount(() => window.clearInterval(timer))
  return { ms, sync }
}

/** 0.4s, 12.3s, 2m 05s, 3h 12m, 2d 4h – the live timer always shows tenths below a minute */
export function formatMs(ms: number, live: boolean) {
  if (!live && ms < 1000) return `${Math.max(1, Math.round(ms))}ms`
  if (ms < 60_000) return `${(Math.floor(ms / 100) / 10).toFixed(1)}s`
  const s = Math.floor(ms / 1000)
  if (s < 3600) return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`
  const h = Math.floor(s / 3600)
  if (h < 24) return `${h}h ${String(Math.floor(s / 60) % 60).padStart(2, "0")}m`
  return `${Math.floor(h / 24)}d ${h % 24}h`
}

export function toText(value: unknown): { text: string; json: boolean } {
  if (typeof value === "string") {
    const t = value.trim()
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        return { text: JSON.stringify(JSON.parse(t), null, 2), json: true }
      } catch {
        /* not JSON – shown as plain text */
      }
    }
    return { text: value, json: false }
  }
  try {
    const s = JSON.stringify(value, null, 2)
    return s === undefined ? { text: String(value), json: false } : { text: s, json: true }
  } catch {
    return { text: String(value), json: false }
  }
}

/** Plain text, or a highlighted token with its class */
export type Token = string | { cls: string; text: string }

// Strings (keys when followed by a colon), literals and numbers – everything else stays punctuation
const TOKEN =
  /("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g

export function highlight(text: string): Token[] {
  const out: Token[] = []
  const re = new RegExp(TOKEN.source, "g")
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] && m[2]) out.push({ cls: "ui-tclc__t-key", text: m[1] }, m[2])
    else {
      const kind = m[1] ? "str" : /^[tfn]/.test(m[0]) ? "lit" : "num"
      out.push({ cls: `ui-tclc__t-${kind}`, text: m[0] })
    }
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers and non-secure contexts
    const area = document.createElement("textarea")
    area.value = text
    area.style.cssText = "position:fixed;opacity:0"
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    return ok
  }
}

export const WrenchIcon: FunctionalComponent = () =>
  h("svg", { viewBox: "0 0 16 16" }, [
    h("path", {
      d: "M10.2 2.4a3.5 3.5 0 0 0-4.3 4.6L2.6 10.3a1.4 1.4 0 0 0 2 2L7.9 9a3.5 3.5 0 0 0 4.6-4.3l-2 2-1.6-.4-.4-1.6 1.7-2.3Z",
    }),
  ])

export const Chevron: FunctionalComponent = () =>
  h("svg", { class: "ui-tclc__chevron", viewBox: "0 0 12 12", "aria-hidden": "true" }, [
    h("path", { d: "M3.5 5.25 6 7.75l2.5-2.5" }),
  ])

export const Spinner: FunctionalComponent = () =>
  h("svg", { class: "ui-tclc__spinner", viewBox: "0 0 16 16", "aria-hidden": "true" }, [
    h("circle", { cx: "8", cy: "8", r: "6" }),
    h("path", { d: "M8 2a6 6 0 0 1 6 6" }),
  ])

export const ErrorIcon: FunctionalComponent = () =>
  h("svg", { class: "ui-tclc__err", viewBox: "0 0 16 16", "aria-hidden": "true" }, [
    h("circle", { cx: "8", cy: "8", r: "7" }),
    h("path", { d: "M8 4.9v3.5M8 10.9v.1" }),
  ])
