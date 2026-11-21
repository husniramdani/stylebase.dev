// Writes every token output from tokens/stylebase.tokens.json, the one place a token's value is set:
//
//   registry.json (the style item's css)   :root and .dark --sui-* variables, and --sb-* aliases for the components
//   src/index.css                          the same variables and aliases for the docs site
//   apps/ios/…/Generated/Tokens.swift    StylebaseColors, StylebaseShape, StylebaseShadows, SBText, SBMotion
//   apps/android/…/generated/Tokens.kt   the same for Compose
//
// `--check` (run by `pnpm check`) fails when an output differs from what the tokens give.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname } from "node:path"

// The scripts run from the repo root, whatever directory pnpm starts them in
process.chdir(new URL("../../..", import.meta.url).pathname)

const check = process.argv.includes("--check")

type Token = { $value: unknown; $extensions?: Record<string, unknown> }
type Group = Record<string, Token> & { $type?: string }
const source = JSON.parse(readFileSync("packages/design/tokens/stylebase.tokens.json", "utf8"))

/** A group's tokens, without its $-keys */
const leaves = (group: Group) =>
  Object.entries(group).filter(([name]) => !name.startsWith("$")) as [string, Token][]
const darkOf = (token: Token) => token.$extensions?.["dev.stylebase.dark"]
const camel = (name: string) => name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())

// ---------- CSS ----------

type Shadow = { offsetX: string; offsetY: string; blur: string; spread: string; color: string }
const cssLength = (value: string) => (value === "0px" ? "0" : value)
const cssShadow = (layers: Shadow[]) =>
  layers.map((l) => [l.offsetX, l.offsetY, l.blur, l.spread].map(cssLength).join(" ") + " " + l.color).join(", ")
const cssFont = (names: string[]) => names.map((n) => (n.includes(" ") ? `"${n}"` : n)).join(", ")

function cssValue(type: string, value: unknown) {
  if (type === "fontFamily") return cssFont(value as string[])
  if (type === "shadow") return cssShadow(value as Shadow[])
  return value as string
}

const light: [string, string][] = []
const dark: [string, string][] = []
for (const group of ["font", "radius", "color", "shadow"]) {
  const type = source[group].$type
  for (const [name, token] of leaves(source[group])) {
    light.push([`--sui-${name}`, cssValue(type, token.$value)])
    const d = darkOf(token)
    if (d !== undefined) dark.push([`--sui-${name}`, cssValue(type, d)])
  }
}

// The components read --sb-* (with a fallback each); in the registry's style item and the docs site's index.css each
// points at its --sui-* token, so installed components and the docs previews show the token values, as the native
// specs do. Repeated in .dark so a .dark class below <html> still switches them.
const aliases: [string, string][] = light.map(([name]) => [name.replace("--sui-", "--sb-"), `var(${name})`])

/** registry.json with the style item's :root and .dark rebuilt: tokens and their --sb-* aliases first, in order,
 * then any other variables */
function registryJson(text: string) {
  const registry = JSON.parse(text)
  const css = registry.items.find((item: { name: string }) => item.name === "style").css
  for (const [selector, vars] of [[":root", [...light, ...aliases]], [".dark", [...dark, ...aliases]]] as const) {
    const names = new Set(vars.map(([name]) => name))
    const rest = Object.entries(css[selector] ?? {}).filter(([name]) => !names.has(name))
    css[selector] = Object.fromEntries([...vars, ...rest])
  }
  return JSON.stringify(registry, null, 2) + "\n"
}

/** src/index.css with each token's and alias's line set in its block; a new one goes after the block's last --sui- or
 * --sb- line */
function indexCss(text: string) {
  for (const [selector, vars] of [[":root", [...light, ...aliases]], [".dark", [...dark, ...aliases]]] as const) {
    const block = new RegExp(`^${selector.replace(".", "\\.")} \\{\\n([\\s\\S]*?)^\\}`, "m")
    const match = text.match(block)
    if (!match) throw new Error(`apps/web/src/index.css: no ${selector} block`)
    let body = match[1]
    for (const [name, value] of vars) {
      const line = new RegExp(`^(\\s*)${name}:.*;$`, "m")
      if (line.test(body)) body = body.replace(line, (_, indent: string) => `${indent}${name}: ${value};`)
      else {
        const last = [...body.matchAll(/^\s*--s(?:ui|b)-[\w-]+:.*;$/gm)].at(-1)
        const at = last ? last.index! + last[0].length + 1 : 0
        body = body.slice(0, at) + `    ${name}: ${value};\n` + body.slice(at)
      }
    }
    text = text.replace(block, `${selector} {\n${body}}`)
  }
  return text
}

// ---------- Native ----------

/** [r, g, b, a] from #rrggbb or rgba(r, g, b, a) */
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
const px = (value: string) => {
  const m = value.match(/^(-?[\d.]+)px$/)
  if (!m) throw new Error(`Not a px length: ${value}`)
  return +m[1]
}
const ms = (value: string) => +value.replace(/ms$/, "")
const num = (n: number) => String(n)

const header = (comment: string) =>
  `${comment} Generated by packages/design/scripts/tokens.ts from packages/design/tokens/stylebase.tokens.json. Don't edit it: change the tokens and run pnpm tokens.\n`

function swift() {
  const color = (v: string) => `rgba(${rgba(v).map(num).join(", ")})`
  const shadow = (layers: Shadow[]) =>
    `[${layers
      .map((l) => `SBShadow(x: ${px(l.offsetX)}, y: ${px(l.offsetY)}, blur: ${px(l.blur)}, spread: ${px(l.spread)}, color: ${color(l.color)})`)
      .join(", ")}]`
  const lines = [header("//"), "import SwiftUI", ""]

  lines.push("/// Every color token, light and dark. Change one in a copy and pass it to `.stylebaseTheme(_:)`.")
  lines.push("public struct StylebaseColors: Sendable, Equatable {")
  for (const [name, token] of leaves(source.color)) {
    const d = (darkOf(token) as string | undefined) ?? (token.$value as string)
    lines.push(`  /// --sui-${name}`)
    lines.push(`  public var ${camel(name)} = SBColor(light: ${color(token.$value as string)}, dark: ${color(d)})`)
  }
  lines.push("  public init() {}", "}", "")

  lines.push("/// Corner radii")
  lines.push("public struct StylebaseShape: Sendable, Equatable {")
  for (const [name, token] of leaves(source.radius))
    lines.push(`  /// --sui-${name}`, `  public var ${camel(name)}: CGFloat = ${px(token.$value as string)}`)
  lines.push("  public init() {}", "}", "")

  lines.push("/// Shadows as layers, light and dark. A layer with spread and no blur is a hairline edge.")
  lines.push("public struct StylebaseShadows: Sendable, Equatable {")
  for (const [name, token] of leaves(source.shadow)) {
    const d = (darkOf(token) as Shadow[] | undefined) ?? (token.$value as Shadow[])
    lines.push(`  /// --sui-${name}`)
    lines.push(`  public var ${camel(name.replace(/^shadow-/, ""))} = SBShadowSet(light: ${shadow(token.$value as Shadow[])}, dark: ${shadow(d)})`)
  }
  lines.push("  public init() {}", "}", "")

  const text = source.native.text
  lines.push("/// The type scale: the web touch sizes. Each style grows with Dynamic Type, relative to its system text style.")
  lines.push("public enum SBText: String, CaseIterable, Sendable {")
  lines.push(`  case ${leaves(text).map(([n]) => camel(n)).join(", ")}`, "")
  lines.push("  /// Size and line height at the default text size", "  public var size: CGFloat {", "    switch self {")
  for (const [n, t] of leaves(text)) lines.push(`    case .${camel(n)}: ${px((t.$value as { fontSize: string }).fontSize)}`)
  lines.push("    }", "  }", "", "  public var lineHeight: CGFloat {", "    switch self {")
  for (const [n, t] of leaves(text)) lines.push(`    case .${camel(n)}: ${px((t.$value as { lineHeight: string }).lineHeight)}`)
  lines.push("    }", "  }", "", "  public var relativeTo: Font.TextStyle {", "    switch self {")
  for (const [n, t] of leaves(text)) lines.push(`    case .${camel(n)}: .${t.$extensions!["dev.stylebase.ios"]}`)
  lines.push("    }", "  }", "}", "")

  lines.push("/// Durations (seconds), easings and the smallest touch area")
  lines.push("public enum SBMotion {")
  for (const [n, t] of leaves(source.native.duration))
    lines.push(`  public static let ${camel(n)}: Double = ${ms(t.$value as string) / 1000}`)
  for (const [n, t] of leaves(source.native.easing))
    lines.push(`  public static func ease${camel(n).replace(/^\w/, (c) => c.toUpperCase())}(_ duration: Double) -> Animation { .timingCurve(${(t.$value as number[]).join(", ")}, duration: duration) }`)
  lines.push(`  /// The smallest touch area of a control, in points`)
  lines.push(`  public static let hitTarget: CGFloat = ${px(source.native["hit-target"].ios.$value)}`)
  lines.push("}", "")
  return lines.join("\n")
}

function kotlin() {
  const color = (v: string) => {
    const [r, g, b, a] = rgba(v)
    return `rgba(${r}, ${g}, ${b}, ${a}f)`
  }
  const shadow = (layers: Shadow[]) =>
    `listOf(${layers
      .map((l) => `SBShadow(${px(l.offsetX)}f, ${px(l.offsetY)}f, ${px(l.blur)}f, ${px(l.spread)}f, ${color(l.color)})`)
      .join(", ")})`
  const lines = [header("//"), "package dev.stylebase", "", "import androidx.compose.runtime.Immutable", "import androidx.compose.ui.unit.dp", "import androidx.compose.ui.unit.sp", ""]

  lines.push("/** Every color token, light and dark. Copy with a change and pass it to [StylebaseTheme]. */")
  lines.push("@Immutable", "data class StylebaseColors(")
  for (const [name, token] of leaves(source.color)) {
    const d = (darkOf(token) as string | undefined) ?? (token.$value as string)
    lines.push(`  /** --sui-${name} */`)
    lines.push(`  val ${camel(name)}: SBColor = SBColor(${color(token.$value as string)}, ${color(d)}),`)
  }
  lines.push(")", "")

  lines.push("/** Corner radii */", "@Immutable", "data class StylebaseShape(")
  for (const [name, token] of leaves(source.radius))
    lines.push(`  /** --sui-${name} */`, `  val ${camel(name)}: androidx.compose.ui.unit.Dp = ${px(token.$value as string)}.dp,`)
  lines.push(")", "")

  lines.push("/** Shadows as layers, light and dark. A layer with spread and no blur is a hairline edge. */")
  lines.push("@Immutable", "data class StylebaseShadows(")
  for (const [name, token] of leaves(source.shadow)) {
    const d = (darkOf(token) as Shadow[] | undefined) ?? (token.$value as Shadow[])
    lines.push(`  /** --sui-${name} */`)
    lines.push(`  val ${camel(name.replace(/^shadow-/, ""))}: SBShadowSet = SBShadowSet(${shadow(token.$value as Shadow[])}, ${shadow(d)}),`)
  }
  lines.push(")", "")

  lines.push("/** The type scale: the web touch sizes, in sp, so each style grows with the system font scale. */")
  lines.push("enum class SBText(val size: androidx.compose.ui.unit.TextUnit, val lineHeight: androidx.compose.ui.unit.TextUnit) {")
  for (const [n, t] of leaves(source.native.text)) {
    const v = t.$value as { fontSize: string; lineHeight: string }
    lines.push(`  ${camel(n).replace(/^\w/, (c) => c.toUpperCase())}(${px(v.fontSize)}.sp, ${px(v.lineHeight)}.sp),`)
  }
  lines.push("}", "")

  lines.push("/** Durations (milliseconds), easings and the smallest touch area */", "object SBMotion {")
  for (const [n, t] of leaves(source.native.duration))
    lines.push(`  const val ${camel(n).replace(/^\w/, (c) => c.toUpperCase())}: Int = ${ms(t.$value as string)}`)
  for (const [n, t] of leaves(source.native.easing))
    lines.push(`  val Ease${camel(n).replace(/^\w/, (c) => c.toUpperCase())} = androidx.compose.animation.core.CubicBezierEasing(${(t.$value as number[]).map((x) => `${x}f`).join(", ")})`)
  lines.push(`  /** The smallest touch area of a control */`)
  lines.push(`  val HitTarget = ${px(source.native["hit-target"].android.$value)}.dp`)
  lines.push("}", "")
  return lines.join("\n")
}

// ---------- Write or check ----------

const outputs: [string, (current: string) => string][] = [
  ["apps/web/registry.json", registryJson],
  ["apps/web/src/index.css", indexCss],
  ["apps/ios/Sources/Stylebase/Generated/Tokens.swift", () => swift()],
  ["apps/android/stylebase/src/main/kotlin/dev/stylebase/generated/Tokens.kt", () => kotlin()],
]

let stale = 0
for (const [file, build] of outputs) {
  let current = ""
  try {
    current = readFileSync(file, "utf8")
  } catch {
    // A new output
  }
  const next = build(current)
  if (next === current) continue
  if (check) {
    console.error(`${file} differs from packages/design/tokens/stylebase.tokens.json – run pnpm tokens`)
    stale++
  } else {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, next)
    console.log(`wrote ${file}`)
  }
}
if (stale) process.exit(1)
