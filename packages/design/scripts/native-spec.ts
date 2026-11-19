// Writes each native component's spec from its React file, so sizes, colors, shadows, easings and option names
// have one source: the React file's css and props.
//
//   registry/stylebase/ui/<name>.tsx  →  apps/ios/…/Generated/<Name>Spec.swift
//                                     →  apps/android/…/generated/<Name>Spec.kt
//
// Sizes are the touch sizes: each size's custom properties with the file's `@media (pointer: coarse)` rules applied.
// A web font size becomes a native text style (tokens: native.text, dev.stylebase.fromWeb). `var(--sb-x, …)` reads
// the theme's token x, so a theme change reaches the component; its fallback is ignored. Views stay hand-written.
// `--check` (run by `pnpm check`) fails when a spec differs from its React file.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname } from "node:path"

import { cssOf } from "./css-of.ts"

// The scripts run from the repo root, whatever directory pnpm starts them in
process.chdir(new URL("../../..", import.meta.url).pathname)

const check = process.argv.includes("--check")

type Component = {
  /** The React file's class, e.g. .ui-buttonc */
  root: string
  /** The prefix of its color and motion variables, e.g. --ui-btnc- */
  prefix: string
  sizes: string[]
  /**
   * CSS property or variable → native metric. text: a font size, read as a text style. A key "__part prop" reads prop
   * from the element root + __part, e.g. "__box width" from .ui-chkc__box
   */
  metrics: Record<string, { name: string; kind: "length" | "text" }>
  /** Props whose string unions become enums */
  enums: string[]
}

const components: Record<string, Component> = {
  button: {
    root: ".ui-buttonc",
    prefix: "--ui-btnc-",
    sizes: ["sm", "md", "lg"],
    metrics: {
      "--h": { name: "height", kind: "length" },
      "--px": { name: "paddingX", kind: "length" },
      "--gap": { name: "gap", kind: "length" },
      "--icon": { name: "icon", kind: "length" },
      "--radius": { name: "radius", kind: "length" },
      "--fs": { name: "text", kind: "text" },
    },
    enums: ["variant", "size"],
  },
  "text-field": {
    root: ".ui-tfc",
    prefix: "--ui-tfc-",
    sizes: ["sm", "md", "lg"],
    metrics: {
      "--h": { name: "height", kind: "length" },
      "--px": { name: "paddingX", kind: "length" },
      "--radius": { name: "radius", kind: "length" },
      "--fs": { name: "text", kind: "text" },
    },
    enums: ["size"],
  },
  "icon-button": {
    root: ".ui-icbc",
    prefix: "--ui-icbc-",
    sizes: ["sm", "md"],
    metrics: {
      "--size": { name: "side", kind: "length" },
      "--icon": { name: "icon", kind: "length" },
      "--radius": { name: "radius", kind: "length" },
    },
    enums: ["variant", "size"],
  },
  badge: {
    root: ".ui-bdgc",
    prefix: "--ui-bdgc-",
    sizes: ["sm", "md"],
    metrics: {
      "--h": { name: "height", kind: "length" },
      "--pad": { name: "paddingX", kind: "length" },
      "--lead": { name: "leadPadding", kind: "length" },
      "--mark": { name: "icon", kind: "length" },
      gap: { name: "gap", kind: "length" },
      "border-radius": { name: "radius", kind: "length" },
      "font-size": { name: "text", kind: "text" },
    },
    enums: ["tone", "size"],
  },
  checkbox: {
    root: ".ui-chkc",
    prefix: "--ui-chkc-",
    sizes: [],
    metrics: {
      "__box width": { name: "box", kind: "length" },
      "__box border-radius": { name: "boxRadius", kind: "length" },
      "__control height": { name: "control", kind: "length" },
      "__mark width": { name: "mark", kind: "length" },
      "font-size": { name: "text", kind: "text" },
    },
    enums: ["variant"],
  },
  avatar: {
    root: ".ui-avtc",
    prefix: "--ui-avtc-",
    sizes: ["20", "24", "32", "40"],
    metrics: {
      "--s": { name: "side", kind: "length" },
      // Initials keep the avatar's size: a length, not a text style that grows
      "--fs": { name: "initials", kind: "length" },
      "--dot": { name: "dot", kind: "length" },
      "--sq": { name: "square", kind: "length" },
      "--gap": { name: "gap", kind: "length" },
    },
    enums: ["size", "shape", "status", "kind"],
  },
  "text-area": {
    root: ".ui-tac",
    prefix: "--ui-tac-",
    sizes: [],
    metrics: {
      "--fs": { name: "text", kind: "text" },
      "--lh": { name: "lineHeight", kind: "length" },
      "__box border-radius": { name: "radius", kind: "length" },
    },
    enums: [],
  },
  "segmented-control": {
    root: ".ui-segc",
    prefix: "--ui-segc-",
    sizes: ["sm", "md", "lg"],
    metrics: {
      "--ui-segc-h": { name: "height", kind: "length" },
      "--ui-segc-px": { name: "paddingX", kind: "length" },
      "--ui-segc-fs": { name: "text", kind: "text" },
      "--ui-segc-lh": { name: "lineHeight", kind: "length" },
      "--ui-segc-icon": { name: "icon", kind: "length" },
      "--ui-segc-gap": { name: "gap", kind: "length" },
      "--ui-segc-pad": { name: "pad", kind: "length" },
      "--ui-segc-ring": { name: "ring", kind: "length" },
      "border-radius": { name: "radius", kind: "length" },
      "__opt border-radius": { name: "optionRadius", kind: "length" },
    },
    enums: ["size", "variant"],
  },
  skeleton: {
    root: ".ui-sklc",
    prefix: "--ui-sklc-",
    sizes: [],
    metrics: {
      "border-radius": { name: "radius", kind: "length" },
    },
    enums: [],
  },
  spinner: {
    root: ".ui-spnc",
    prefix: "--ui-spnc-",
    sizes: [],
    metrics: {},
    enums: [],
  },
  "number-ticker": {
    root: ".ui-nt",
    prefix: "--ui-nt-",
    sizes: [],
    metrics: {},
    enums: [],
  },
  "shimmer-loader": {
    root: ".ui-shm",
    prefix: "--ui-shm-",
    sizes: [],
    metrics: {},
    enums: [],
  },
  "text-reveal": {
    root: ".ui-trv",
    prefix: "--ui-trv-",
    sizes: [],
    metrics: {},
    enums: ["by"],
  },
  "otp-input": {
    root: ".ui-otpc",
    prefix: "--ui-otpc-",
    sizes: [],
    metrics: {
      "--ui-otpc-box": { name: "box", kind: "length" },
      "--ui-otpc-gap": { name: "gap", kind: "length" },
    },
    enums: ["status", "align"],
  },
  "tag-input": {
    root: ".ui-tagc",
    prefix: "--ui-tagc-",
    sizes: [],
    metrics: {
      "--fs": { name: "text", kind: "text" },
      "__box min-height": { name: "height", kind: "length" },
      "__chip height": { name: "chip", kind: "length" },
      "__remove width": { name: "remove", kind: "length" },
      "__remove::before inset": { name: "removeInset", kind: "length" },
      "__box border-radius": { name: "radius", kind: "length" },
      "__box padding": { name: "padding", kind: "length" },
      "__box row-gap": { name: "rowGap", kind: "length" },
      "__box column-gap": { name: "columnGap", kind: "length" },
      "__chip padding-right": { name: "chipEnd", kind: "length" },
    },
    enums: [],
  },
  "empty-state": {
    root: ".ui-estc",
    prefix: "--ui-estc-",
    sizes: [],
    metrics: {
      "__icon width": { name: "tile", kind: "length" },
      "__icon border-radius": { name: "tileRadius", kind: "length" },
    },
    enums: [],
  },
  "change-summary": {
    root: ".ui-csc",
    prefix: "--ui-csc-",
    sizes: [],
    metrics: {
      "__row min-height": { name: "row", kind: "length" },
    },
    enums: ["tone", "direction"],
  },
  "reaction-bar": {
    root: ".ui-rbc",
    prefix: "--ui-rbc-",
    sizes: [],
    metrics: {
      "--ui-rbc-h": { name: "height", kind: "length" },
      gap: { name: "gap", kind: "length" },
    },
    enums: [],
  },
  "progress-tracker": {
    root: ".ui-progressc",
    prefix: "--ui-pgc-",
    sizes: [],
    metrics: {
      "__step padding-top": { name: "stepPadding", kind: "length" },
    },
    enums: [],
  },
  "thinking-loader": {
    root: ".ui-tlc",
    prefix: "--ui-tlc-",
    sizes: ["sm", "md"],
    metrics: {
      "--ui-tlc-h": { name: "height", kind: "length" },
      "--ui-tlc-icon": { name: "icon", kind: "length" },
      "--ui-tlc-font": { name: "text", kind: "text" },
      "--ui-tlc-lh": { name: "lineHeight", kind: "length" },
    },
    enums: ["size", "variant"],
  },
  select: {
    root: ".ui-selc",
    prefix: "--ui-selc-",
    sizes: ["sm", "md", "lg"],
    metrics: {
      "--h": { name: "height", kind: "length" },
      "--px": { name: "paddingX", kind: "length" },
      "--radius": { name: "radius", kind: "length" },
      "--fs": { name: "text", kind: "text" },
      "__option min-height": { name: "option", kind: "length" },
    },
    enums: ["size"],
  },
  "dropdown-menu": {
    root: ".ui-dmc",
    prefix: "--ui-dmc-",
    sizes: [],
    metrics: {
      "__item min-height": { name: "item", kind: "length" },
      "__panel min-width": { name: "minWidth", kind: "length" },
      "--ui-dmc-radius": { name: "radius", kind: "length" },
      "--ui-dmc-row-radius": { name: "rowRadius", kind: "length" },
    },
    enums: ["align", "side"],
  },
  "message-actions": {
    root: ".ui-mac",
    prefix: "--ui-mac-",
    sizes: [],
    metrics: {
      "__btn width": { name: "button", kind: "length" },
      "__step width": { name: "step", kind: "length" },
      "__bar gap": { name: "gap", kind: "length" },
      "__chip height": { name: "chip", kind: "length" },
      "__chips gap": { name: "chipGap", kind: "length" },
      "__input height": { name: "input", kind: "length" },
    },
    enums: [],
  },
  "tool-call-card": {
    root: ".ui-tclc",
    prefix: "--ui-tclc-",
    sizes: [],
    metrics: {
      "__head min-height": { name: "head", kind: "length" },
      "__copy width": { name: "copy", kind: "length" },
    },
    enums: [],
  },
  "email-draft": {
    root: ".ui-edc",
    prefix: "--ui-edc-",
    sizes: [],
    metrics: {
      "__primary height": { name: "button", kind: "length" },
      "__tones gap": { name: "toneGap", kind: "length" },
      "__foot min-height": { name: "foot", kind: "length" },
    },
    enums: [],
  },
  "smart-recommendation": {
    root: ".ui-src",
    prefix: "--ui-src-",
    sizes: [],
    metrics: {
      "__head height": { name: "head", kind: "length" },
      "__btn height": { name: "button", kind: "length" },
      "__option height": { name: "option", kind: "length" },
    },
    enums: [],
  },
  "filter-menu": {
    root: ".ui-fmc",
    prefix: "--ui-fmc-",
    sizes: [],
    metrics: {
      "max-width": { name: "maxWidth", kind: "length" },
      "border-radius": { name: "radius", kind: "length" },
      "__clear height": { name: "clear", kind: "length" },
      "__chip height": { name: "chip", kind: "length" },
      "__chip-x width": { name: "chipRemove", kind: "length" },
      "__chips gap": { name: "chipGap", kind: "length" },
      "__chips:not([data-empty]) padding-top": { name: "chipsTop", kind: "length" },
      "__group-head height": { name: "groupHead", kind: "length" },
      "__option height": { name: "option", kind: "length" },
      "__option border-radius": { name: "rowRadius", kind: "length" },
      "__box width": { name: "box", kind: "length" },
      "__box border-radius": { name: "boxRadius", kind: "length" },
    },
    enums: [],
  },
  "profile-menu": {
    root: ".ui-pmc",
    prefix: "--ui-pmc-",
    sizes: [],
    metrics: {
      "max-width": { name: "maxWidth", kind: "length" },
      "__card border-radius": { name: "radius", kind: "length" },
      "__card padding": { name: "padding", kind: "length" },
      "__avatar width": { name: "avatar", kind: "length" },
      "__item height": { name: "item", kind: "length" },
      "__item border-radius": { name: "rowRadius", kind: "length" },
      "__items max-height": { name: "listMaxHeight", kind: "length" },
      "__track height": { name: "track", kind: "length" },
      "__next height": { name: "next", kind: "length" },
    },
    enums: [],
  },
  dialog: {
    root: ".ui-dlgc",
    prefix: "--ui-dlgc-",
    sizes: [],
    metrics: {
      // The card's width per size; on a phone it is a sheet as wide as the screen
      '__panel[data-size="sm"] --ui-dlgc-w': { name: "widthSm", kind: "length" },
      "__panel --ui-dlgc-w": { name: "widthMd", kind: "length" },
      '__panel[data-size="lg"] --ui-dlgc-w': { name: "widthLg", kind: "length" },
      "__panel border-radius": { name: "radius", kind: "length" },
      "__btn height": { name: "button", kind: "length" },
      "__close width": { name: "close", kind: "length" },
      "__foot gap": { name: "actionGap", kind: "length" },
      "__foot row-gap": { name: "actionRowGap", kind: "length" },
    },
    enums: ["size"],
  },
  popover: {
    root: ".ui-popc",
    prefix: "--ui-popc-",
    sizes: [],
    metrics: {
      ":not([data-unstyled]) padding": { name: "padding", kind: "length" },
      ":not([data-unstyled]) border-radius": { name: "radius", kind: "length" },
      ":not([data-unstyled]) font-size": { name: "text", kind: "text" },
      "__head:not(:last-child) margin-bottom": { name: "headGap", kind: "length" },
    },
    enums: ["side", "align"],
  },
  "comment-thread": {
    root: ".ui-ctc",
    prefix: "--ui-ctc-",
    sizes: [],
    metrics: {
      "__icon-btn width": { name: "iconButton", kind: "length" },
      "__input height": { name: "input", kind: "length" },
    },
    enums: [],
  },
  "notification-stack": {
    root: ".ui-nsc",
    prefix: "--ui-nsc-",
    sizes: [],
    metrics: {
      "__close width": { name: "close", kind: "length" },
      "__btn min-height": { name: "button", kind: "length" },
    },
    enums: ["pattern"],
  },
  "decision-inbox": {
    root: ".ui-dic",
    prefix: "--ui-dic-",
    sizes: [],
    metrics: {
      "__btn min-height": { name: "button", kind: "length" },
    },
    enums: [],
  },
  "tips-panel": {
    root: ".ui-tpc",
    prefix: "--ui-tpc-",
    sizes: [],
    metrics: {
      "__btn min-height": { name: "button", kind: "length" },
      "--ui-tpc-max-height": { name: "maxHeight", kind: "length" },
    },
    enums: [],
  },
  switch: {
    root: ".ui-swc",
    prefix: "--ui-swc-",
    sizes: ["sm", "md"],
    metrics: {
      "--w": { name: "trackWidth", kind: "length" },
      "--h": { name: "trackHeight", kind: "length" },
      "font-size": { name: "text", kind: "text" },
    },
    enums: ["size", "placement"],
  },
}

const tokens = JSON.parse(readFileSync("packages/design/tokens/stylebase.tokens.json", "utf8"))
const fromWeb: Record<string, string> = tokens.native.text.$extensions["dev.stylebase.fromWeb"]
const colorTokens = new Set(Object.keys(tokens.color))
const radiusTokens = new Set(Object.keys(tokens.radius))

const camel = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
const pascal = (name: string) => camel(name).replace(/^\w/, (c) => c.toUpperCase())

// ---------- Reading the css ----------

type Rule = { selector: string; media?: string; decls: Map<string, string> }

/** Every rule with its declarations, one level of @media deep */
function rules(css: string, media?: string): Rule[] {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "")
  const out: Rule[] = []
  let i = 0
  while (i < css.length) {
    const open = css.indexOf("{", i)
    if (open < 0) break
    const head = css.slice(i, open).trim()
    let depth = 1
    let j = open + 1
    while (depth && j < css.length) {
      if (css[j] === "{") depth++
      else if (css[j] === "}") depth--
      j++
    }
    const body = css.slice(open + 1, j - 1)
    if (head.startsWith("@media")) out.push(...rules(body, head.slice(6).trim()))
    else if (!head.startsWith("@")) {
      const decls = new Map<string, string>()
      for (const m of body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) decls.set(m[1], m[2].trim())
      for (const selector of split(head)) out.push({ selector, media, decls })
    }
    i = j
  }
  return out
}

/** The declarations of every rule with exactly this selector and media, later ones winning. A media of "coarse"
 * matches every query for touch screens, such as (pointer: coarse) or (hover: none) and (pointer: coarse) */
function declsOf(all: Rule[], selector: string, media?: string) {
  const merged = new Map<string, string>()
  const fits = (m?: string) => (media === "coarse" ? !!m?.includes("pointer: coarse") : m === media)
  for (const rule of all)
    if (rule.selector === selector && fits(rule.media)) for (const [k, v] of rule.decls) merged.set(k, v)
  return merged
}

// ---------- Values ----------

type Length = { px: number; token?: string }
type Color = { token?: string; rgba?: [number, number, number, number]; alpha: number }
type Shadow = { x: number; y: number; blur: number; spread: number; color: Color }

const SB = /^var\(--sb-([\w-]+),\s*(.+)\)$/

function length(value: string): Length {
  value = value.trim()
  const calc = value.match(/^calc\((.+)\s+([+-])\s+(-?[\d.]+)px\)$/)
  if (calc) {
    const base = length(calc[1])
    return { ...base, px: base.px + (calc[2] === "+" ? 1 : -1) * +calc[3] }
  }
  const sb = value.match(SB)
  if (sb) {
    if (!radiusTokens.has(sb[1])) throw new Error(`--sb-${sb[1]} is not a radius token`)
    return { token: camel(sb[1]), px: 0 }
  }
  const px = value.match(/^(-?[\d.]+)px$/)
  if (px) return { px: +px[1] }
  throw new Error(`Can't read the length ${value}`)
}

function rgba(value: string): [number, number, number, number] {
  const hex = value.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return [n >> 16, (n >> 8) & 255, n & 255, 1]
  }
  const fn = value.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/)
  if (fn) return [+fn[1], +fn[2], +fn[3], fn[4] === undefined ? 1 : +fn[4]]
  throw new Error(`Can't read the color ${value}`)
}

function color(value: string): Color {
  value = value.trim()
  const mix = value.match(/^color-mix\(in srgb,\s*(.+)\s+([\d.]+)%,\s*transparent\)$/)
  if (mix) {
    const base = color(mix[1])
    return { ...base, alpha: base.alpha * (+mix[2] / 100) }
  }
  const sb = value.match(SB)
  if (sb) {
    if (!colorTokens.has(sb[1])) throw new Error(`--sb-${sb[1]} is not a color token`)
    return { token: camel(sb[1]), alpha: 1 }
  }
  return { rgba: rgba(value), alpha: 1 }
}

/** The parts of a list, split on commas outside parentheses */
function split(value: string) {
  const parts = [""]
  let depth = 0
  for (const char of value) {
    if (char === "(") depth++
    else if (char === ")") depth--
    if (char === "," && !depth) parts.push("")
    else parts[parts.length - 1] += char
  }
  return parts.map((part) => part.trim())
}
const layers = split
function shadow(value: string): Shadow[] {
  return layers(value).map((layer) => {
    // Two to four lengths, then the color: x y [blur [spread]] color
    const m = layer.match(/^((?:-?[\d.]+(?:px)?\s+){2,4})(.+)$/)
    if (!m) throw new Error(`Can't read the shadow layer ${layer}`)
    const [x, y, blur = 0, spread = 0] = m[1].trim().split(/\s+/).map((v) => (v === "0" ? 0 : length(v).px))
    return { x, y, blur, spread, color: color(m[2]) }
  })
}

/**
 * A shadow written with the component's own variables, e.g. OTP Input's
 * var(--sb-shadow-card, 0 0 0 0.5px var(--ui-otpc-line), var(--ui-otpc-lift)): the variables are filled in from the same
 * rule (dark falls back to light), and a theme shadow token's fallback is used as written
 */
function expand(value: string, own: Map<string, string>, prefix: string, fallback?: Map<string, string>): string {
  const filled = value.replace(new RegExp(`var\\((${prefix}[\\w-]+)\\)`, "g"), (_, name: string) => {
    const v = own.get(name) ?? fallback?.get(name)
    if (v === undefined) throw new Error(`${name} isn't set`)
    return expand(v, own, prefix, fallback)
  })
  const token = filled.match(/^var\(--sb-shadow[\w-]*,\s*([\s\S]+)\)$/)
  return token ? token[1] : filled
}

// ---------- Reading a component ----------

type Spec = {
  name: string
  file: string
  enums: { prop: string; doc?: string; values: string[] }[]
  sizes: { size: string; metrics: Record<string, Length | string> }[]
  colors: { name: string; light: Color; dark: Color }[]
  shadows: { name: string; light: Shadow[]; dark: Shadow[] }[]
  easings: { name: string; curve: number[] }[]
  durations: { name: string; ms: number }[]
  /** Plain numbers, such as a percentage, light and dark */
  numbers: { name: string; light: number; dark: number }[]
}

function read(name: string, c: Component): Spec {
  const file = `apps/web/registry/stylebase/ui/${name}.tsx`
  const all = rules(cssOf(file))
  const coarse = "coarse"
  // The dark rule names the root alone or in a list, e.g. :is(.ui-avtc, .ui-avtc__group)
  const darkPrefix = `:where(.dark, [data-theme="dark"]) `
  const dark = new Map<string, string>()
  for (const rule of all)
    if (!rule.media && rule.selector.startsWith(darkPrefix)) {
      const target = rule.selector.slice(darkPrefix.length)
      const names = target.match(/^:is\((.+)\)$/)?.[1].split(/,\s*/) ?? [target]
      if (names.includes(c.root)) for (const [k, v] of rule.decls) dark.set(k, v)
    }
  const base = declsOf(all, c.root)
  /** The variables that are metrics, not colors, though they share the prefix (e.g. --ui-segc-h) */
  const metricVars = new Set(Object.keys(c.metrics))

  // A component without sizes has one set of metrics
  const sizes = (c.sizes.length ? c.sizes : [""]).map((size) => {
    const at = `${c.root}[data-size="${size}"]`
    const any = `${c.root}[data-size]`
    const decls = new Map([
      ...base,
      ...declsOf(all, any),
      ...declsOf(all, at),
      ...declsOf(all, c.root, coarse),
      ...declsOf(all, any, coarse),
      ...declsOf(all, at, coarse),
    ])
    const metrics: Record<string, Length | string> = {}
    for (const [key, metric] of Object.entries(c.metrics)) {
      const [part, prop] = key.includes(" ") ? key.split(" ") : ["", key]
      const el = c.root + part
      const value = part ? new Map([...declsOf(all, el), ...declsOf(all, el, coarse)]).get(prop) : decls.get(prop)
      if (!value) throw new Error(`${file}: no ${key} for size ${size}`)
      if (metric.kind === "text") {
        const style = fromWeb[String(length(value).px)]
        if (!style) throw new Error(`${file}: no native text style for ${value} (tokens: dev.stylebase.fromWeb)`)
        metrics[metric.name] = style
      } else metrics[metric.name] = length(value)
    }
    return { size, metrics }
  })

  const spec: Spec = { name, file, enums: [], sizes, colors: [], shadows: [], easings: [], durations: [], numbers: [] }
  for (const [prop, value] of base) {
    if (!prop.startsWith(c.prefix) || metricVars.has(prop)) continue
    const key = camel(prop.slice(c.prefix.length))
    const darkValue = dark.get(prop) ?? value
    const percent = value.match(/^([\d.]+)%$/)
    if (percent) {
      spec.numbers.push({ name: key, light: +percent[1] / 100, dark: parseFloat(darkValue) / 100 })
      continue
    }
    // A length in em is a factor of the font size, e.g. Number Ticker's line height; a lone px value, such as a blur
    // radius, is a number of points or dp
    if (/^[\d.]+(em|px)$/.test(value)) {
      spec.numbers.push({ name: key, light: parseFloat(value), dark: parseFloat(darkValue) })
      continue
    }
    // A font stack, e.g. Tool Call Card's var(--sb-font-mono, ui-monospace, …): native uses the system's own font
    if (/^var\(--sb-font/.test(value)) continue
    // An easing may be a theme token's fallback, e.g. var(--sb-ease, cubic-bezier(…)); natively the curve is used
    const bezier = value.match(/^(?:var\(--sb-[\w-]+,\s*)?cubic-bezier\(([^)]+)\)\)?$/)
    const time = value.match(/^([\d.]+)(ms|s)$/)
    if (bezier) spec.easings.push({ name: key, curve: bezier[1].split(",").map(Number) })
    else if (time) spec.durations.push({ name: key, ms: Math.round(+time[1] * (time[2] === "s" ? 1000 : 1)) })
    else if (/\dpx/.test(value))
      spec.shadows.push({ name: key, light: shadow(expand(value, base, c.prefix)), dark: shadow(expand(darkValue, dark, c.prefix, base)) })
    else spec.colors.push({ name: key, light: color(value), dark: color(darkValue) })
  }

  // Option names and their doc comments, from the props type
  const source = readFileSync(file, "utf8")
  const props = source.match(/export type \w+Props(?:<[^>]*>)? =[\s\S]*?\n\};?/)?.[0] ?? ""
  for (const prop of c.enums) {
    // In the props type, or in a type for one of its items, such as Change Summary's MetricChange
    const re = new RegExp(`(?:/\\*\\*\\s*(.+?)\\s*\\*/\\s*)?\\n\\s*${prop}\\?: ([^;\\n]+)`)
    const m = props.match(re) ?? source.match(re)
    // The union is written out, or named by a type such as BadgeTone
    const type = m?.[2].trim() ?? ""
    const union = type.startsWith('"') ? type : source.match(new RegExp(`export type ${type} =([^;]+?)(?:;|\\n\\n)`))?.[1]
    // Strings, or numbers such as Avatar's 20 | 24 | 32 | 40
    if (!m || !union || !/^\s*(("[\w-]+"|\d+)\s*\|?\s*)+$/.test(union)) throw new Error(`${file}: no union prop ${prop}`)
    spec.enums.push({ prop, doc: m[1], values: [...union.matchAll(/"([\w-]+)"|(\d+)/g)].map((v) => v[1] ?? v[2]) })
  }
  return spec
}

// ---------- Writing ----------

/** An option's case name: the value, or prop + value for a number, e.g. size20 */
const caseOf = (prop: string, value: string) => (/^\d/.test(value) ? camel(prop) + value : camel(value))
const header = (comment: string, file: string) =>
  `${comment} Generated by packages/design/scripts/native-spec.ts from ${file}. Don't edit it: change the React file and run pnpm native-spec.\n`
const same = (a: Color, b: Color) => a.token && a.token === b.token && a.alpha === b.alpha
const round = (n: number) => +n.toFixed(4)

function swift(spec: Spec) {
  const T = `${pascal(spec.name)}Spec`
  const len = (l: Length) =>
    l.token ? `shape.${l.token}${l.px ? ` ${l.px > 0 ? "+" : "-"} ${Math.abs(l.px)}` : ""}` : String(l.px)
  const rgbaOf = (c: Color, scheme: "light" | "dark") => {
    const base = c.token ? `t.colors.${c.token}.${scheme}` : `rgba(${c.rgba!.join(", ")})`
    return c.alpha === 1 ? base : `${base}.opacity(${round(c.alpha)})`
  }
  const pair = (light: Color, dark: Color) =>
    same(light, dark)
      ? `t.colors.${light.token}${light.alpha === 1 ? "" : `.opacity(${round(light.alpha)})`}`
      : `SBColor(light: ${rgbaOf(light, "light")}, dark: ${rgbaOf(dark, "dark")})`
  const shadows = (list: Shadow[], scheme: "light" | "dark") =>
    `[${list.map((s) => `SBShadow(x: ${s.x}, y: ${s.y}, blur: ${s.blur}, spread: ${s.spread}, color: ${rgbaOf(s.color, scheme)})`).join(", ")}]`

  const metricNames = Object.keys(spec.sizes[0].metrics)
  const lines = [header("//", spec.file), "import SwiftUI", "", `public enum ${T} {`]
  for (const e of spec.enums) {
    if (e.doc) lines.push(`  /// ${e.doc}`)
    if (/^\d/.test(e.values[0]))
      lines.push(`  public enum ${pascal(e.prop)}: Int, CaseIterable, Sendable {`, `    case ${e.values.map((v) => `${caseOf(e.prop, v)} = ${v}`).join(", ")}`, "  }", "")
    else lines.push(`  public enum ${pascal(e.prop)}: String, CaseIterable, Sendable {`, `    case ${e.values.map(camel).join(", ")}`, "  }", "")
  }
  const metricsOf = (s: Spec["sizes"][number]) =>
    `Metrics(${metricNames.map((m) => {
      const v = s.metrics[m]
      return `${m}: ${typeof v === "string" ? `.${v}` : len(v)}`
    }).join(", ")})`
  if (metricNames.length) {
    lines.push("  /// The sizes on a touch screen, at the default text size", "  public struct Metrics: Sendable, Equatable {")
    for (const m of metricNames) lines.push(`    public var ${m}: ${m === "text" ? "SBText" : "CGFloat"}`)
    lines.push("  }", "")
    if (spec.sizes[0].size) {
      lines.push(`  public static func metrics(_ size: Size, shape: StylebaseShape) -> Metrics {`, "    switch size {")
      for (const s of spec.sizes) lines.push(`    case .${caseOf("size", s.size)}: ${metricsOf(s)}`)
      lines.push("    }", "  }", "")
    } else lines.push(`  public static func metrics(shape: StylebaseShape) -> Metrics { ${metricsOf(spec.sizes[0])} }`, "")
  }
  for (const c of spec.colors)
    lines.push(`  public static func ${c.name}(_ t: StylebaseTheme) -> SBColor { ${pair(c.light, c.dark)} }`)
  for (const s of spec.shadows)
    lines.push(`  public static func ${s.name}(_ t: StylebaseTheme) -> SBShadowSet {`, `    SBShadowSet(light: ${shadows(s.light, "light")}, dark: ${shadows(s.dark, "dark")})`, "  }")
  for (const e of spec.easings)
    lines.push(`  public static func ${e.name}(_ duration: Double) -> Animation { .timingCurve(${e.curve.join(", ")}, duration: duration) }`)
  for (const d of spec.durations) lines.push(`  public static let ${d.name}: Double = ${d.ms / 1000}`)
  for (const n of spec.numbers)
    lines.push(
      n.light === n.dark
        ? `  public static let ${n.name}: Double = ${round(n.light)}`
        : `  public static func ${n.name}(_ scheme: ColorScheme) -> Double { scheme == .dark ? ${round(n.dark)} : ${round(n.light)} }`
    )
  lines.push("}", "")
  return lines.join("\n")
}

function kotlin(spec: Spec) {
  const T = `${pascal(spec.name)}Spec`
  const len = (l: Length) =>
    l.token ? `shape.${l.token}${l.px ? ` ${l.px > 0 ? "+" : "-"} ${Math.abs(l.px)}.dp` : ""}` : `${l.px}.dp`
  const rgbaOf = (c: Color, scheme: "light" | "dark") => {
    const base = c.token ? `t.colors.${c.token}.${scheme}` : `rgba(${c.rgba!.slice(0, 3).join(", ")}, ${c.rgba![3]}f)`
    return c.alpha === 1 ? base : `${base}.opacity(${round(c.alpha)}f)`
  }
  const pair = (light: Color, dark: Color) =>
    same(light, dark)
      ? `t.colors.${light.token}${light.alpha === 1 ? "" : `.opacity(${round(light.alpha)}f)`}`
      : `SBColor(${rgbaOf(light, "light")}, ${rgbaOf(dark, "dark")})`
  const shadows = (list: Shadow[], scheme: "light" | "dark") =>
    `listOf(${list.map((s) => `SBShadow(${s.x}f, ${s.y}f, ${s.blur}f, ${s.spread}f, ${rgbaOf(s.color, scheme)})`).join(", ")})`

  const metricNames = Object.keys(spec.sizes[0].metrics)
  const lines = [
    header("//", spec.file),
    "package dev.stylebase",
    "",
    "import androidx.compose.animation.core.CubicBezierEasing",
    "import androidx.compose.ui.unit.Dp",
    "import androidx.compose.ui.unit.dp",
    "",
    `object ${T} {`,
  ]
  for (const e of spec.enums) {
    if (e.doc) lines.push(`  /** ${e.doc} */`)
    if (/^\d/.test(e.values[0]))
      lines.push(`  enum class ${pascal(e.prop)}(val value: Int) { ${e.values.map((v) => `${pascal(caseOf(e.prop, v))}(${v})`).join(", ")} }`, "")
    else lines.push(`  enum class ${pascal(e.prop)} { ${e.values.map(pascal).join(", ")} }`, "")
  }
  const metricsOf = (s: Spec["sizes"][number]) =>
    `Metrics(${metricNames.map((m) => {
      const v = s.metrics[m]
      return typeof v === "string" ? `SBText.${pascal(v)}` : len(v)
    }).join(", ")})`
  if (metricNames.length) {
    lines.push("  /** The sizes on a touch screen, at the default font scale */", "  data class Metrics(")
    for (const m of metricNames) lines.push(`    val ${m}: ${m === "text" ? "SBText" : "Dp"},`)
    lines.push("  )", "")
    if (spec.sizes[0].size) {
      lines.push("  fun metrics(size: Size, shape: StylebaseShape): Metrics = when (size) {")
      for (const s of spec.sizes) lines.push(`    Size.${pascal(caseOf("size", s.size))} -> ${metricsOf(s)}`)
      lines.push("  }", "")
    } else lines.push(`  fun metrics(shape: StylebaseShape): Metrics = ${metricsOf(spec.sizes[0])}`, "")
  }
  for (const c of spec.colors) lines.push(`  fun ${c.name}(t: StylebaseTheme): SBColor = ${pair(c.light, c.dark)}`)
  for (const s of spec.shadows)
    lines.push(`  fun ${s.name}(t: StylebaseTheme): SBShadowSet =`, `    SBShadowSet(${shadows(s.light, "light")}, ${shadows(s.dark, "dark")})`)
  for (const e of spec.easings) lines.push(`  val ${pascal(e.name)} = CubicBezierEasing(${e.curve.map((x) => `${x}f`).join(", ")})`)
  for (const d of spec.durations) lines.push(`  const val ${pascal(d.name)}: Int = ${d.ms}`)
  for (const n of spec.numbers)
    lines.push(
      n.light === n.dark
        ? `  const val ${n.name.replace(/^./, (c) => c.toUpperCase())}: Float = ${round(n.light)}f`
        : `  fun ${n.name}(dark: Boolean): Float = if (dark) ${round(n.dark)}f else ${round(n.light)}f`
    )
  lines.push("}", "")
  return lines.join("\n")
}

let stale = 0
for (const [name, component] of Object.entries(components)) {
  const spec = read(name, component)
  const T = `${pascal(name)}Spec`
  for (const [file, text] of [
    [`apps/ios/Sources/Stylebase/Generated/${T}.swift`, swift(spec)],
    [`apps/android/stylebase/src/main/kotlin/dev/stylebase/generated/${T}.kt`, kotlin(spec)],
  ]) {
    let current = ""
    try {
      current = readFileSync(file, "utf8")
    } catch {
      // A new spec
    }
    if (current === text) continue
    if (check) {
      console.error(`${file} differs from ${spec.file} – run pnpm native-spec`)
      stale++
    } else {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, text)
      console.log(`wrote ${file}`)
    }
  }
}
if (stale) process.exit(1)
