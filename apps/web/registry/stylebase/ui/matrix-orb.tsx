"use client"

import { useEffect, useRef, type CSSProperties } from "react"

/*
 * Matrix Orb – a voice-assistant orb drawn as a grid of dots, in a single self-contained file.
 * The dots grow toward the middle, so the flat grid reads as a lit sphere. Idle breathes slowly,
 * listening blooms with the voice level (yours, or a built-in speech-like envelope) and sends rings
 * out from the core, and thinking circles a bright spot around the middle. States cross-fade.
 * Drawn on a 2D canvas in the main text color (or any CSS color), so it follows light and dark.
 * It runs only while on screen, holds a still frame with prefers-reduced-motion, and shows a
 * CSS dot pattern until the canvas has drawn (or when the canvas can't draw at all).
 */

export type MatrixOrbState = "idle" | "listening" | "thinking"

export type MatrixOrbProps = {
  /** Which animation plays */
  state?: MatrixOrbState
  /** Voice level while listening, 0 to 1 – e.g. from an AnalyserNode. Leave it out for a built-in envelope */
  level?: number
  /** Diameter in px */
  size?: number
  /** Any CSS color for the dots; the main text color by default */
  color?: string
  /** Dots across the grid, 7 to 31 */
  dots?: number
  /** Caption under the orb, per state; screen readers hear it when the state changes */
  labels?: Partial<Record<MatrixOrbState, string>>
  /** Hide the caption on screen; screen readers still hear it */
  hideLabel?: boolean
  className?: string
}

const LABELS: Record<MatrixOrbState, string> = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking",
}

/* The drawing – the same code in the React, Vue and Svelte versions */

type OrbOptions = {
  state: MatrixOrbState
  level?: number
  size: number
  dots: number
}

const TAU = Math.PI * 2
const clamp01 = (v: number) => (v > 1 ? 1 : v > 0 ? v : 0)
const ease = (v: number) => v * v * (3 - 2 * v)
/** 7 to 31 dots, odd so one dot sits in the middle */
const dotCount = (n: number) =>
  Number.isFinite(n) ? Math.min(31, Math.max(7, Math.round(n) | 1)) : 15
/** A speech-like rise and fall, for listening without a level */
const envelope = (t: number) =>
  clamp01(
    0.42 +
      0.3 * Math.sin(t * 5.7) * Math.sin(t * 1.3 + 1) +
      0.22 * Math.sin(t * 11.3 + 2) * Math.sin(t * 0.7 + 0.5)
  )
/** A soft spot of light at angle a on a circle of radius orbit */
const spot = (
  x: number,
  y: number,
  a: number,
  orbit: number,
  width: number
) => {
  const dx = x - orbit * Math.cos(a)
  const dy = y - orbit * Math.sin(a)
  return Math.exp(-(dx * dx + dy * dy) / width)
}

/** How lit a dot is, 0 to 1. x and y run -1 to 1 across the orb, r is the distance from its middle */
function lit(
  state: MatrixOrbState,
  x: number,
  y: number,
  r: number,
  t: number,
  bloom: number
) {
  if (state === "listening") {
    // The core reaches further with the voice; a ring leaves it every 1.4s, brighter when louder
    const reach = 0.42 + 0.5 * bloom
    const core = Math.pow(clamp01(1 - r / reach), 0.85) * (0.6 + 0.4 * bloom)
    const wave = ((t * 0.7) % 1) * 1.1
    const ring =
      bloom * 0.45 * Math.exp(-((r - wave) ** 2) / 0.01) * (1 - wave / 1.1)
    return clamp01(core + ring)
  }
  if (state === "thinking") {
    // A bright spot circles the middle once every 1.6s, a dimmer one trailing it
    const a = (t * TAU) / 1.6
    const head = spot(x, y, a, 0.36, 0.09)
    const tail = spot(x, y, a - 0.8, 0.36, 0.06) * 0.55
    const base = 0.3 * Math.pow(clamp01(1 - r), 1.2)
    return clamp01(Math.max(head, tail, base) + 0.15 * base)
  }
  // Idle: a sphere that breathes every 4s, with a slow ripple drifting across it
  const reach = 0.92 + 0.08 * Math.sin(t * 1.55)
  const sphere = Math.pow(clamp01(1 - r / reach), 1.25)
  return clamp01(sphere * (0.9 + 0.08 * Math.sin(x * 2.6 - y * 1.8 + t * 0.9)))
}

/** Draws the orb into the canvas and keeps it moving; read() returns the current options */
function runOrb(canvas: HTMLCanvasElement, read: () => OrbOptions) {
  const ctx = canvas.getContext("2d")
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let shown = read().state
  let from = shown
  let since = 99 // seconds since the state changed
  let time = 0
  let bloom = 0
  let last = 0
  let frame = 0
  let timer = 0
  let visible = true

  const draw = () => {
    if (!ctx) return
    const { state, size, dots: n } = read()
    const still = motion.matches
    if (state !== shown) {
      from = shown
      shown = state
      since = 0
    }
    // A still frame: the spot up and to the left, the core half open with one ring
    const t = still ? 1 : time
    const b = still ? 0.6 : bloom
    const mix = still ? 1 : ease(clamp01(since / 0.5))
    const dots = dotCount(n)
    const side = Number.isFinite(size) && size > 0 ? size : 160
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const px = Math.round(side * dpr)
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px
      canvas.height = px
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, side, side)
    // The canvas's own CSS color, so a theme switch or the color prop reaches it
    ctx.fillStyle = getComputedStyle(canvas).color
    const cell = side / dots
    for (let row = 0; row < dots; row++) {
      for (let col = 0; col < dots; col++) {
        const x = ((col + 0.5) / dots) * 2 - 1
        const y = ((row + 0.5) / dots) * 2 - 1
        const r = Math.hypot(x, y)
        if (r > 1) continue
        let v = lit(shown, x, y, r, t, b)
        if (mix < 1) v = lit(from, x, y, r, t, b) * (1 - mix) + v * mix
        ctx.globalAlpha = 0.28 + 0.72 * v
        ctx.beginPath()
        ctx.arc(
          (col + 0.5) * cell,
          (row + 0.5) * cell,
          cell * 0.5 * (0.14 + 0.72 * v),
          0,
          TAU
        )
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
    canvas.setAttribute("data-ready", "")
  }

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000)
    last = now
    time += dt
    since += dt
    // The bloom follows the level: it opens fast and closes slower, like a VU meter
    const { level } = read()
    const target =
      level == null || !Number.isFinite(level) ? envelope(time) : clamp01(level)
    bloom += (target - bloom) * (1 - Math.exp(-dt * (target > bloom ? 18 : 7)))
    draw()
    frame = requestAnimationFrame(tick)
  }

  const halt = () => {
    cancelAnimationFrame(frame)
    window.clearInterval(timer)
    frame = 0
    timer = 0
  }
  const run = () => {
    halt()
    if (!visible) return
    if (motion.matches) {
      // A still frame, drawn again now and then so a theme switch reaches it
      draw()
      timer = window.setInterval(draw, 600)
      return
    }
    last = 0
    frame = requestAnimationFrame(tick)
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    run()
  })
  io.observe(canvas)
  motion.addEventListener("change", run)
  draw()

  return {
    /** Draw now when nothing is animating – e.g. after a prop change with reduced motion */
    redraw: () => {
      if (!frame && visible) draw()
    },
    stop: () => {
      halt()
      io.disconnect()
      motion.removeEventListener("change", run)
    },
  }
}

export function MatrixOrb({
  state = "idle",
  level,
  size = 160,
  color,
  dots = 15,
  labels,
  hideLabel = false,
  className,
}: MatrixOrbProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const options = useRef<OrbOptions>({ state, level, size, dots })
  const orb = useRef<ReturnType<typeof runOrb>>(null)
  const side = Number.isFinite(size) && size > 0 ? size : 160
  const label = labels?.[state] ?? LABELS[state] ?? ""

  useEffect(() => {
    options.current = { state, level, size, dots }
    orb.current?.redraw()
  }, [state, level, size, dots, color])

  useEffect(() => {
    if (!canvas.current) return
    const o = runOrb(canvas.current, () => options.current)
    orb.current = o
    return () => {
      o.stop()
      orb.current = null
    }
  }, [])

  return (
    <div
      className={["ui-mo", className].filter(Boolean).join(" ")}
      data-slot="matrix-orb"
      data-state={state}
      style={
        {
          "--ui-mo-size": `${side}px`,
          "--ui-mo-dots": dotCount(dots),
          ...(color ? { "--ui-mo-color": color } : {}),
        } as CSSProperties
      }
    >
      {/* React 19 hoists this into <head> once, no matter how many orbs render */}
      <style href="ui-matrix-orb" precedence="default">
        {css}
      </style>
      <canvas ref={canvas} className="ui-mo__canvas" aria-hidden="true" />
      <span
        className="ui-mo__label"
        data-hidden={hideLabel || undefined}
        role="status"
        aria-live="polite"
      >
        <span key={label} className="ui-mo__text">
          {label}
        </span>
      </span>
    </div>
  )
}

const css = /* css */ `
.ui-mo {
  --ui-mo-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-mo-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-mo-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  max-width: 100%;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  -webkit-font-smoothing: antialiased;
}
.ui-mo__canvas {
  display: block;
  width: var(--ui-mo-size, 160px);
  max-width: 100%;
  aspect-ratio: 1;
  color: var(--ui-mo-color, var(--ui-mo-ink));
}
/* Before the first frame, or when the canvas can't draw: the same grid as plain CSS dots, fading out to the edge */
.ui-mo__canvas:not([data-ready]) {
  background: radial-gradient(circle, currentColor 0 26%, transparent 30%) 50% 50% / calc(100% / var(--ui-mo-dots, 15)) calc(100% / var(--ui-mo-dots, 15));
  -webkit-mask: radial-gradient(closest-side, #000 0, rgba(0, 0, 0, 0.3) 80%, transparent 100%);
  mask: radial-gradient(closest-side, #000 0, rgba(0, 0, 0, 0.3) 80%, transparent 100%);
}
.ui-mo__label {
  min-height: 20px;
  color: var(--ui-mo-text);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  letter-spacing: -0.003em;
  text-align: center;
}
.ui-mo__text {
  display: inline-block;
  animation: ui-mo-in 360ms var(--ui-mo-ease) both;
}
/* Hidden on screen, still read out */
.ui-mo__label[data-hidden] {
  position: absolute;
  width: 1px;
  height: 1px;
  min-height: 0;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@keyframes ui-mo-in {
  from { opacity: 0; transform: translateY(4px); filter: blur(2px); }
  to { opacity: 1; transform: none; filter: none; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-mo__text { animation: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-mo {
  --ui-mo-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-mo-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
}
`
