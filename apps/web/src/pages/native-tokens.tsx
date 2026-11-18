import tokens from "@stylebase/design/tokens"

import {
  formatValue,
  hairline,
  Page,
  Prose,
  TokenList,
  TokenRow,
  useThemeClass,
} from "@/components/docs"
import { colorGroups, type Kind } from "@/pages/colors"
import { cn } from "@/lib/utils"
import { platform } from "@/platform"

// The Design System pages of ios.stylebase.dev and android.stylebase.dev. They read the token file every platform is
// generated from (packages/design/tokens), so a value here is the value in Tokens.swift and Tokens.kt, and name each
// token as Swift and Kotlin spell it.

type Value<T> = { $value: T; $extensions?: Record<string, unknown> }
type Layer = {
  offsetX: string
  offsetY: string
  blur: string
  spread: string
  color: string
}
const all = tokens as unknown as Record<string, Record<string, unknown>>
const leaf = <T,>(group: string, name: string) =>
  all[group][name] as Value<T> | undefined
const native = all.native as Record<string, Record<string, unknown>>

const ios = platform === "ios"
/** The unit of a size on this platform; text sizes are sp on Android */
const unit = ios ? "pt" : "dp"
const camel = (name: string) =>
  name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase())
/** How code reads a token of the current theme, as each page's lead shows it */
const read = (path: string) =>
  ios
    ? `@Environment(\\.stylebaseTheme) var theme, then theme.${path}`
    : `StylebaseTheme.current.${path}`

/** The light or dark value, following the page's theme */
function useScheme() {
  return useThemeClass().includes("dark") ? "dark" : "light"
}
const pick = <T,>(token: Value<T>, scheme: "light" | "dark") =>
  scheme === "dark"
    ? ((token.$extensions?.["dev.stylebase.dark"] as T | undefined) ??
      token.$value)
    : token.$value

const px = (value: string) => value.replace(/px$/, "")

function Swatch({ color, kind }: { color: string; kind: Kind }) {
  const base =
    "grid size-8 place-items-center rounded-[8px] text-sm leading-none font-medium"
  if (kind === "text" || kind === "on")
    return (
      <div
        className={cn(
          base,
          kind === "text" ? "bg-surface" : "bg-primary",
          hairline
        )}
        style={{ color }}
      >
        Aa
      </div>
    )
  if (kind === "border")
    return (
      <div
        className={cn(base, "bg-surface")}
        style={{ boxShadow: `inset 0 0 0 1px ${color}` }}
      />
    )
  return <div className={cn(base, hairline)} style={{ background: color }} />
}

export function NativeColorsPage() {
  const scheme = useScheme()
  return (
    <Page
      title="Colors"
      description={`Every color has a light and a dark value; the components pick one from the system appearance. Read one from the theme: ${read("colors.main")}.`}
    >
      <div className="flex flex-col gap-6">
        {colorGroups.map(([title, colors]) => (
          <TokenList key={title} title={title}>
            {colors.map(([label, name, kind]) => {
              const token = leaf<string>("color", name)
              if (!token) return null
              const color = pick(token, scheme)
              return (
                <TokenRow
                  key={name}
                  preview={<Swatch color={color} kind={kind} />}
                  name={label}
                  token={`colors.${camel(name)}`}
                  value={formatValue(color)}
                />
              )
            })}
          </TokenList>
        ))}
      </div>
    </Page>
  )
}

const textStyles = native.text as Record<
  string,
  Value<{ fontSize: string; lineHeight: string }>
>

export function NativeTypographyPage() {
  const styles = Object.entries(textStyles).filter(
    ([name]) => !name.startsWith("$")
  )
  const textUnit = ios ? "pt" : "sp"
  return (
    <Page
      title="Typography"
      description={
        ios
          ? "Inter in five text styles, the web's touch sizes. Each grows with Dynamic Type, relative to the system text style of the same name."
          : "Inter in five text styles, the web's touch sizes. Sizes are in sp, so each grows with the system font size."
      }
    >
      <TokenList title="Font">
        <TokenRow
          preview={<span className="text-[22px] font-medium">Ag</span>}
          name="Inter"
          token={
            ios
              ? "Bundled with the package, registered on first use"
              : "res/font: inter_regular, inter_medium, inter_semibold"
          }
          value="400 · 500 · 600"
        />
      </TokenList>
      <TokenList title="Text styles">
        {styles.map(([name, token]) => (
          <TokenRow
            key={name}
            preview={
              <span
                className="font-medium"
                style={{
                  fontSize: token.$value.fontSize,
                  lineHeight: token.$value.lineHeight,
                }}
              >
                Ag
              </span>
            }
            name={name[0].toUpperCase() + name.slice(1)}
            token={
              ios
                ? `.sbText(.${name})`
                : `SBText.${name[0].toUpperCase() + name.slice(1)}`
            }
            value={`${px(token.$value.fontSize)}/${px(token.$value.lineHeight)} ${textUnit}`}
          />
        ))}
      </TokenList>
      <Prose>
        <p>
          The web's 12, 13, 15 and 16px text maps to Caption, Footnote,
          Subheadline and Callout, so a component's text is the same size on a
          phone as in the browser.
        </p>
      </Prose>
    </Page>
  )
}

export function NativeRadiusPage() {
  const radii = Object.entries(all.radius).filter(
    ([name]) => !name.startsWith("$")
  ) as [string, Value<string>][]
  return (
    <Page
      title="Radius"
      description={`Three corner radii, in ${unit}.${ios ? " The components draw them as continuous corners." : ""} Read one from the theme: ${read("shape.radius")}.`}
    >
      <TokenList>
        {radii.map(([name, token]) => (
          <TokenRow
            key={name}
            preview={
              <span
                className="size-7 translate-x-1.5 translate-y-1.5 border-t-2 border-l-2 border-black/[0.22] dark:border-white/[0.26]"
                style={{ borderTopLeftRadius: token.$value }}
              />
            }
            name={name === "radius" ? "Radius" : `Radius ${name.slice(7)}`}
            token={`shape.${camel(name)}`}
            value={`${px(token.$value)} ${unit}`}
          />
        ))}
      </TokenList>
    </Page>
  )
}

const css = (layers: Layer[]) =>
  layers
    .map((l) => `${l.offsetX} ${l.offsetY} ${l.blur} ${l.spread} ${l.color}`)
    .join(", ")

export function NativeShadowsPage() {
  const scheme = useScheme()
  const shadows = Object.entries(all.shadow).filter(
    ([name]) => !name.startsWith("$")
  ) as [string, Value<Layer[]>][]
  return (
    <Page
      title="Shadows"
      description={`Shadows are stacks of layers, light and dark, in ${unit}. A layer with spread and no blur is the hairline edge, drawn as a stroke just outside the shape. Read one from the theme: ${read("shadows.card")}.`}
    >
      <TokenList>
        {shadows.map(([name, token]) => {
          const layers = pick(token, scheme)
          return (
            <TokenRow
              key={name}
              preview={
                <span
                  className="h-6 w-[30px] rounded-[7px] bg-surface"
                  style={{ boxShadow: css(layers) }}
                />
              }
              name={`Shadow ${name.slice(7).replace("-", " ")}`}
              token={`shadows.${camel(name.slice(7))}`}
              value={`${layers.length} layers`}
            />
          )
        })}
      </TokenList>
    </Page>
  )
}
