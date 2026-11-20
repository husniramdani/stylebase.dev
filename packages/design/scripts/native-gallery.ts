// Writes packages/design/gallery.html: each state in specs/<name>.states.json as the web renders it (the React file, server
// rendered, with its touch-screen css), next to the iOS and Android snapshots of the same state, in light and dark.
// It is the parity check for looks: review it by eye in each PR that changes a component. Pixel equality isn't the
// bar, since each platform renders text its own way and native uses the mobile type scale.
//
//   node packages/design/scripts/native-gallery.ts && open packages/design/gallery.html
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import type { ComponentType } from "react"
import { createServer } from "vite"

import { cssOf } from "./css-of.ts"
import { tailwindCss, tailwindItems } from "./tailwind-of.ts"

// The scripts run from the repo root, whatever directory pnpm starts them in
process.chdir(new URL("../../..", import.meta.url).pathname)

type Props = Record<string, string | number | boolean | undefined>
type State = { name: string; props: Props }

const components = ["button", "icon-button", "text-field", "switch", "checkbox", "badge", "spinner", "skeleton", "avatar", "text-area", "segmented-control",
  "number-ticker", "shimmer-loader", "text-reveal", "otp-input", "tag-input",
  "empty-state", "change-summary", "reaction-bar", "progress-tracker", "thinking-loader",
  "comment-thread", "notification-stack", "decision-inbox", "tips-panel", "select", "dropdown-menu",
  "message-actions", "tool-call-card", "email-draft", "smart-recommendation",
  "filter-menu", "profile-menu", "dialog", "popover", "combobox"]
/** Motion items that take their font from the text around them: shown at rest, set in the state's text style */
const motion = ["number-ticker", "shimmer-loader", "text-reveal"]
/** Items with a looping animation, shown with reduced motion so the capture doesn't depend on when it's taken */
const still = [...motion, "thinking-loader"]
/** The React export each item's states render, where it isn't the item's own name */
const exportOf: Record<string, string> = { "shimmer-loader": "ShimmerText" }
const pascal = (name: string) => name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())

/** The React props for a platform-neutral state */
function reactProps(component: string, props: Props, icons: Record<string, unknown>): Record<string, unknown> {
  const { label, value, checked, icon, accessibilityLabel, ...rest } = props
  if (component === "button")
    return {
      ...rest,
      children: label,
      "aria-label": accessibilityLabel,
      icon: icon ? createElement(icons[icon as string] as never) : undefined,
    }
  const glyph = icon ? createElement(icons[icon as string] as never) : undefined
  if (component === "icon-button") return { ...rest, label, icon: glyph }
  if (component === "badge") return { ...rest, children: label, icon: glyph }
  // size is a string in the states file, so every platform reads it as its other sizes; the web wants the number
  if (component === "avatar") return { ...rest, name: label, size: rest.size ? Number(rest.size) : undefined }
  if (component === "skeleton") {
    // line names a text style; the web takes its line height
    const style = tokens.native.text[props.line as string]
    return { ...rest, line: style ? style.$value.lineHeight : undefined }
  }
  if (component === "spinner") {
    const { diameter, ...others } = rest
    return { ...others, label, size: diameter }
  }
  if (component === "segmented-control") {
    const { options, counts, badges, ...others } = rest as Props & { options: string[]; counts?: number[]; badges?: string[] }
    const opts = options.map((o, i) => ({ value: o, count: counts?.[i], badge: badges?.[i] ?? undefined }))
    return { ...others, options: opts, defaultValue: value, "aria-label": "Options" }
  }
  if (component === "number-ticker") {
    const { number, format, currency } = props
    return { value: number ?? NaN, locale: "en-US", format: format ? { style: format, currency } : undefined }
  }
  if (component === "shimmer-loader") return { children: label }
  if (component === "text-reveal") return { text: label, by: props.by }
  if (component === "otp-input") {
    const { resend, ...others } = rest
    return { ...others, defaultValue: value, onResend: resend ? () => {} : undefined }
  }
  if (component === "tag-input") {
    const { tags, ...others } = rest as Props & { tags?: string[] }
    return { ...others, label, defaultValue: tags }
  }
  if (component === "empty-state") {
    // actions are the labels of small secondary Buttons; icon false shows no tile
    const { actions, ...others } = rest as Props & { actions?: string[] }
    const buttons = actions?.map((a) => createElement(button, { key: a, variant: "secondary", size: "sm" }, a))
    return { ...others, action: buttons, ...(icon === false ? { icon: null } : {}) }
  }
  if (component === "comment-thread") {
    // minutesAgo becomes the time the message was sent; an assistant gets its mark as avatar; close shows the Close button
    type Author = { name: string; assistant?: boolean }
    const { messages, close, currentUser, assistant, ...others } = rest as Props & {
      messages: (Record<string, unknown> & { author: Author; minutesAgo: number })[]
      currentUser: Author
      assistant?: Author
    }
    const who = (a?: Author) => (a?.assistant ? { ...a, avatar: createElement(assistantMark) } : a)
    return {
      ...others,
      currentUser: who(currentUser),
      assistant: who(assistant),
      messages: messages.map(({ minutesAgo, author, ...m }) => ({ ...m, author: who(author), createdAt: Date.now() - minutesAgo * 60_000 })),
      onClose: close ? () => {} : undefined,
    }
  }
  if (component === "select") {
    const { accessibilityLabel, ...others } = rest
    return { ...others, label, defaultValue: value, "aria-label": accessibilityLabel }
  }
  if (component === "dropdown-menu") {
    // Open, under a small trigger; icon names a glyph every platform has
    type Item = Record<string, unknown> & { icon?: string; submenu?: Item[] }
    const glyphs = (list: Item[]): Record<string, unknown>[] =>
      list.map(({ icon, submenu, ...item }) => ({
        ...item,
        icon: icon ? createElement(menuIcons[icon] as never, { size: 15 }) : undefined,
        submenu: submenu ? glyphs(submenu) : undefined,
      }))
    return {
      ...rest,
      items: glyphs(rest.items as unknown as Item[]),
      defaultOpen: true,
      trigger: ({ triggerProps }: { triggerProps: Record<string, unknown> }) =>
        createElement(button, { ...triggerProps, variant: "secondary", size: "sm" }, "Options"),
    }
  }
  if (component === "tool-call-card") {
    // icon names a lucide glyph; a running card started duration ms ago; open and retry turn into the web's props
    const { open, retry, duration, status, ...others } = rest
    return {
      ...others,
      status,
      icon: icon ? createElement(toolIcons[icon as string] as never, { size: 16 }) : undefined,
      ...(status === "running" ? { startedAt: Date.now() - Number(duration) } : { duration }),
      defaultOpen: open,
      onRetry: retry ? () => {} : undefined,
    }
  }
  if (component === "smart-recommendation") {
    // **bold** in a reason is the web's <strong>
    type Option = Record<string, unknown> & { reason: string }
    const strong = (text: string) => text.split(/\*\*(.+?)\*\*/).map((part, i) => (i % 2 ? createElement("strong", { key: i }, part) : part))
    return { ...rest, options: (rest.options as unknown as Option[]).map((o) => ({ ...o, reason: strong(o.reason) })) }
  }
  if (component === "filter-menu") return { ...rest, defaultValue: value }
  if (component === "profile-menu") {
    // icon names one of Profile Menu's own glyphs
    type Item = Record<string, unknown> & { icon?: string }
    const items = (rest.items as unknown as Item[] | undefined)?.map((item) => ({
      ...item,
      icon: item.icon ? createElement(profileIcons[item.icon] as never) : undefined,
    }))
    return { ...rest, items }
  }
  if (component === "dialog") {
    // Open and contained, so it stays in the stage; actions are Stylebase Buttons in the footer, alert picks AlertDialog
    type Action = { label: string; variant?: string }
    const { alert, body, actions, ...others } = rest as Props & { actions?: Action[] }
    const footer = actions?.map((a) => createElement(button, { key: a.label, variant: a.variant }, a.label))
    return { ...others, defaultOpen: true, contained: true, children: body, ...(alert ? {} : { footer }) }
  }
  if (component === "popover") {
    // body in an element, as real content is: the head's gap below it only counts elements after it, not bare text
    const { body, ...others } = rest
    return { ...others, open: true, onClose: () => {}, focusOnOpen: false, children: createElement("div", null, body) }
  }
  if (component === "tips-panel") {
    const { close, ...others } = rest
    return { ...others, onClose: close ? () => {} : undefined }
  }
  if (component === "notification-stack") {
    // The web draws the external arrow only on a link; native actions have no href, so an external one is a link here
    type Notice = { action?: { label: string; external?: boolean } }
    const notices = (rest.notices as unknown as Notice[]).map((n) => (n.action?.external ? { ...n, action: { ...n.action, href: "#" } } : n))
    return { ...rest, notices }
  }
  if (["change-summary", "reaction-bar", "progress-tracker", "thinking-loader", "decision-inbox", "message-actions", "email-draft"].includes(component)) return rest
  if (component === "text-field" || component === "text-area") return { ...rest, label, defaultValue: value }
  return { ...rest, label, defaultChecked: checked }
}

// The web site's config, so the React files resolve their imports as they do there
const vite = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
})
// React from the web app's dependencies: the copy its components render with
const webRequire = createRequire(new URL("../../../apps/web/package.json", import.meta.url))
const { createElement } = webRequire("react") as typeof import("react")
const { renderToStaticMarkup } = webRequire("react-dom/server") as typeof import("react-dom/server")
const lucide = (await vite.ssrLoadModule("lucide-react")) as Record<string, unknown>
const icons = { plus: lucide.Plus, ellipsis: lucide.Ellipsis }
/** Tool Call Card's glyphs, by the names its states use */
const toolIcons: Record<string, unknown> = { search: lucide.Search, page: lucide.FileText, deals: lucide.Briefcase }
/** Dropdown Menu's glyphs, by the names its states use */
const menuIcons: Record<string, unknown> = {
  pencil: lucide.Pencil, copy: lucide.Copy, share: lucide.Share, trash: lucide.Trash2,
  external: lucide.ExternalLink, folder: lucide.Folder, archive: lucide.Archive,
}
const profileModule = (await vite.ssrLoadModule("/registry/stylebase/ui/profile-menu.tsx")) as Record<string, unknown>
/** Profile Menu's own glyphs, by the names its states use */
const profileIcons: Record<string, unknown> = {
  settings: profileModule.SettingsIcon, docs: profileModule.DocsIcon, apps: profileModule.AppsIcon, logout: profileModule.LogoutIcon,
}
/** Empty State's actions are Stylebase Buttons */
const button = ((await vite.ssrLoadModule("/registry/stylebase/ui/button.tsx")) as Record<string, unknown>).Button as ComponentType<Record<string, unknown>>
/** Comment Thread's assistant avatar */
const assistantMark = ((await vite.ssrLoadModule("/registry/stylebase/ui/comment-thread.tsx")) as Record<string, unknown>).AssistantMark as ComponentType

const comboboxParts = (await vite.ssrLoadModule("/registry/stylebase/ui/combobox.tsx")) as Record<string, ComponentType<Record<string, unknown>>>
const fieldParts = (await vite.ssrLoadModule("/registry/stylebase/ui/field.tsx")) as Record<string, ComponentType<Record<string, unknown>>>
/** "Optional" after a Field's label, as Select sets it: 12/16, regular, muted */
const optionalClass = "font-normal text-xs text-muted"

/**
 * A Combobox state as the web builds a labeled one: a Field with its label (and Optional), the Combobox, and the hint
 * or the error under it. Options with a group go under one heading per run of them, as ComboboxGroup items
 */
function comboboxElement(props: Props) {
  type Option = { value: string; label: string; group?: string }
  const { label, hint, error, optional, placeholder, accessibilityLabel, multiple, clearable, disabled } = props
  const options = props.options as unknown as Option[]
  const find = (value: unknown) => options.find((o) => o.value === value)
  const items: (Option | { value: string; items: Option[] })[] = []
  for (const o of options) {
    const last = items.at(-1)
    if (!o.group) items.push(o)
    else if (last && "items" in last && last.value === o.group) last.items.push(o)
    else items.push({ value: o.group, items: [o] })
  }
  const { Combobox, ComboboxInput, ComboboxChips, ComboboxValue, ComboboxChip, ComboboxChipsInput } = comboboxParts
  const { Field, FieldLabel, FieldDescription, FieldError } = fieldParts
  const input = { placeholder, "aria-label": accessibilityLabel, disabled }
  const control = multiple
    ? createElement(
        Combobox,
        { items, multiple, defaultValue: (props.values as unknown as string[]).map(find), disabled },
        createElement(
          ComboboxChips,
          null,
          createElement(ComboboxValue, null, ((chosen: Option[]) =>
            chosen.map((o) => createElement(ComboboxChip, { key: o.value, value: o }, o.label))) as never),
          createElement(ComboboxChipsInput, input)
        )
      )
    : createElement(Combobox, { items, defaultValue: find(props.value) ?? null, disabled }, createElement(ComboboxInput, { ...input, showClear: clearable }))
  return createElement(
    Field,
    { invalid: error ? true : undefined, disabled },
    label != null ? createElement(FieldLabel, null, label, optional ? createElement("span", { className: optionalClass }, "Optional") : null) : null,
    control,
    error ? createElement(FieldError, { match: true }, error) : hint ? createElement(FieldDescription, null, hint) : null
  )
}

const tokens = JSON.parse(readFileSync("packages/design/tokens/stylebase.tokens.json", "utf8"))
/** The theme as --sb-* variables, which the components read */
const themeVars = (dark: boolean) =>
  Object.entries(tokens.color)
    .filter(([name]) => !name.startsWith("$"))
    .map(([name, token]) => {
      const t = token as { $value: string; $extensions?: Record<string, string> }
      return `--sb-${name}: ${dark ? (t.$extensions?.["dev.stylebase.dark"] ?? t.$value) : t.$value};`
    })
    .concat(
      Object.entries(tokens.radius)
        .filter(([name]) => !name.startsWith("$"))
        .map(([name, token]) => `--sb-${name}: ${(token as { $value: string }).$value};`)
    )
    .join(" ")

let css = ""
const sections: string[] = []
for (const component of components) {
  const file = `apps/web/registry/stylebase/ui/${component}.tsx`
  const module = await vite.ssrLoadModule(`/${file.replace("apps/web/", "")}`)
  const Component = module[exportOf[component] ?? pascal(component)] as ComponentType<Record<string, unknown>>
  // The touch-screen rules always apply, as on a phone; motion items show their resting state, as with reduced motion
  // A Tailwind item gets the site's utilities for its files, kept to its stages; pointer-coarse: is the same media query
  const own = tailwindItems[component]
    ? await tailwindCss(component, `.stage[data-component="${component}"]`, optionalClass.split(" "))
    : cssOf(file)
  css += own
    .replace(/@media (?:\(hover: none\) and )?\(pointer: coarse\)/g, "@media all")
    // Rules for screens up to a phone's width (about 430) and wider apply too, as on a phone
    .replace(/@media \(max-width: (\d+)px\)/g, (m, w: string) => (Number(w) >= 430 ? "@media all" : m))
    .replace(/@media \(prefers-reduced-motion: reduce\)/g, still.includes(component) ? "@media all" : "$&")
  const states: State[] = JSON.parse(readFileSync(`packages/design/specs/${component}.states.json`, "utf8")).states
  const rows: string[] = []
  for (const state of states) {
    // A state with names is a group of those people
    const { names, max, total, size } = state.props as Props & { names?: string[] }
    const element = names
      ? createElement(
          module.AvatarGroup as ComponentType<Record<string, unknown>>,
          { max, total, size: size ? Number(size) : undefined },
          ...names.map((name) => createElement(Component, { name, key: name }))
        )
      : component === "combobox"
        ? comboboxElement(state.props)
        : createElement(
            // Dialog's alert states are its AlertDialog
            component === "dialog" && state.props.alert ? (module.AlertDialog as ComponentType<Record<string, unknown>>) : Component,
            reactProps(component, state.props, icons)
          )
    let html = renderToStaticMarkup(element)
      // React 19 hoists the <style> into <head> in a real page; the gallery has the css once
      .replace(/<style[^>]*>[\s\S]*?<\/style>/g, "")
    if (component === "number-ticker") {
      // Script rolls each digit column into place; static markup leaves them at 0, so place them here
      const { value, locale, format } = reactProps(component, state.props, icons) as { value: number; locale: string; format?: Intl.NumberFormatOptions }
      const digits = Number.isFinite(value) ? [...new Intl.NumberFormat(locale, format).format(value)].filter((c) => /[0-9]/.test(c)) : []
      let i = 0
      html = html.replace(/class="ui-nt__stack"/g, (m) => `${m} style="transform:translateY(${(-Number(digits[i++]) / 11) * 100}%)"`)
    }
    if (component === "otp-input" && state.props.status === "error") {
      // The red cells and the message turn on after the first render, which static markup never reaches
      html = html.replace('class="ui-otpc"', 'class="ui-otpc" data-error=""').replace('class="ui-otpc__msg"', 'class="ui-otpc__msg" data-show=""')
    }
    // The setup bar fills once the card is on screen, which static markup never sees; native shows it filled
    if (component === "profile-menu") html = html.replace('class="ui-pmc"', 'class="ui-pmc" data-filled=""')
    if (motion.includes(component)) {
      const style = tokens.native.text[(state.props.text as string) ?? "body"].$value
      html = `<div style="font-size:${style.fontSize}; line-height:${style.lineHeight}">${html}</div>`
    }
    for (const scheme of ["light", "dark"]) {
      const shot = (platform: string) =>
        platform === "ios"
          ? `../../apps/ios/Catalog/CatalogTests/__Snapshots__/StateSnapshotTests/${component}.${state.name}-${scheme}-default.png`
          : `../../apps/android/stylebase/src/test/snapshots/${component}/${state.name}-${scheme}-default.png`
      rows.push(`<tr class="${scheme}">
  <th>${state.name}<small>${scheme}</small></th>
  <td><div class="stage ${scheme === "dark" ? "dark" : ""}" data-component="${component}" data-state="${state.name}" data-scheme="${scheme}">${html}</div></td>
  <td><img src="${shot("ios")}" alt="iOS ${state.name} ${scheme}"></td>
  <td><img src="${shot("android")}" alt="Android ${state.name} ${scheme}"></td>
</tr>`)
    }
  }
  sections.push(`<h2 id="${component}">${pascal(component).replace(/(\w)([A-Z])/g, "$1 $2")}</h2>
<table><thead><tr><th></th><th>Web (touch)</th><th>iOS · SwiftUI</th><th>Android · Compose</th></tr></thead>
<tbody>${rows.join("\n")}</tbody></table>`)
}
await vite.close()

const font = (weight: number, file: string) =>
  `@font-face { font-family: "Inter"; font-weight: ${weight}; src: url("../../apps/ios/Sources/Stylebase/Resources/Fonts/${file}.ttf"); }`

writeFileSync(
  "packages/design/gallery.html",
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Stylebase: web, iOS and Android side by side</title>
<style>
${font(400, "Inter-Regular")} ${font(500, "Inter-Medium")} ${font(600, "Inter-SemiBold")}
body { margin: 32px; font: 14px/1.4 Inter, system-ui, sans-serif; color: #222; background: #f3f3f3; }
h1 { font-size: 20px; } h2 { margin-top: 40px; font-size: 16px; }
p { max-width: 70ch; color: #555; }
table { border-collapse: collapse; }
th, td { padding: 0; border: 1px solid #ddd; vertical-align: top; }
thead th { padding: 8px 12px; text-align: left; font-weight: 600; background: #fff; }
tbody th { width: 120px; padding: 12px; text-align: left; font-weight: 500; background: #fff; }
tbody th small { display: block; color: #888; font-weight: 400; }
td img { display: block; width: 390px; }
.stage { box-sizing: border-box; color: var(--sb-main); width: 390px; height: 100%; min-height: 90px; padding: 20px; ${themeVars(false)} background: ${tokens.color.background.$value}; }
/* Dropdown Menu: its panel in place, without the trigger, as the Android snapshot draws it */
.stage[data-component="dropdown-menu"] .ui-dmc { display: block; width: max-content; }
.stage[data-component="dropdown-menu"] .ui-dmc > .ui-buttonc { display: none; }
.stage[data-component="dropdown-menu"] .ui-dmc__panel { position: static; animation: none; }
/* Dialog: the open card in place of the window, without the backdrop – a sheet, as a phone shows it, which the
   container query picks from the layer's width */
.stage[data-component="dialog"] .ui-dlgc { position: static; container-type: inline-size; height: auto; padding: 0 16px; overflow: visible; background: none; animation: none; }
.stage[data-component="dialog"] .ui-dlgc__panel { margin-block: 0; animation: none; }
/* Popover: the open card in place, without its trigger */
.stage[data-component="popover"] .ui-popc { position: static; width: fit-content; animation: none; }
.stage.dark { ${themeVars(true)} background: ${tokens.color.background.$extensions["dev.stylebase.dark"]}; }
${css}
</style></head><body>
<h1>Stylebase: web, iOS and Android side by side</h1>
<p>Each row is one state from specs/&lt;name&gt;.states.json at the default text size. The native snapshots at the
largest text size are next to these in the snapshot folders. Generated by packages/design/scripts/native-gallery.ts.</p>
${sections.join("\n")}
<script>
// indeterminate is a property, not an attribute, so static markup can't carry it
document.querySelectorAll("input[data-indeterminate]").forEach((input) => (input.indeterminate = true))
// Widths their effects set after mounting, which static markup never reaches: the reaction count and the thinking label
// box are as wide as their text (+1 for rounding, as the loader does)
const fit = () => {
  document.querySelectorAll(".ui-rbc__count").forEach((c) => (c.style.width = c.firstElementChild.offsetWidth + "px"))
  document.querySelectorAll(".ui-tlc__text").forEach((b) => (b.style.width = b.firstElementChild.scrollWidth + 1 + "px"))
  // Notification Stack: the front card's height sets the stack's, and the cards behind line up on its bottom edge,
  // 12 lower and 5% smaller each, as its layout effect places them
  document.querySelectorAll(".ui-nsc").forEach((stack) => {
    const cards = [...stack.querySelectorAll(":scope > .ui-nsc__card[data-depth]")]
    const full = (el) => el.querySelector(".ui-nsc__body").offsetHeight + el.offsetHeight - el.clientHeight
    const front = cards.length ? full(cards[0]) : 0
    for (const card of cards.slice(1)) {
      const depth = Math.min(Number(card.dataset.depth), 2)
      card.style.transition = "none"
      card.style.transform = \`translateY(\${front - Math.min(full(card), front) + depth * 12}px) scale(\${1 - depth * 0.05})\`
      card.style.maxHeight = front + "px"
    }
    stack.style.transition = "none"
    stack.style.height = (cards.length ? front + Math.min(cards.length - 1, 2) * 12 : 0) + "px"
  })
}
fit()
document.fonts.ready.then(fit)
</script>
</body></html>
`
)
console.log("wrote packages/design/gallery.html")
