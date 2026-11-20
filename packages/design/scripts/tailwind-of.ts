import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { basename, dirname } from "node:path"

/**
 * Items styled with Tailwind classes instead of a `const css`, with the files their gallery states render: the item
 * and the parts around it (a combobox sits in a Field on the web)
 */
export const tailwindItems: Record<string, string[]> = {
  combobox: ["apps/web/registry/stylebase/ui/combobox.tsx", "apps/web/registry/stylebase/ui/field.tsx"],
}

const indexCss = () => readFileSync("apps/web/src/index.css", "utf8")

/** The body of the first `<selector> {` block in the site's css, which has no nested braces */
const block = (css: string, selector: string) => {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`apps/web/src/index.css: no ${selector} block`)
  const from = css.indexOf("{", start) + 1
  return css.slice(from, css.indexOf("}", from))
}

/** The site's Tailwind setup from src/index.css: its variants and theme, without the page's own css */
export function tailwindTheme() {
  const css = indexCss()
  const variants = css.match(/^@custom-variant .*;$/gm) ?? []
  return [...variants, `@theme inline {${block(css, "@theme inline")}}`].join("\n")
}

/** What the item's css comes from, for the sizes' hash */
export const tailwindSource = (item: string) =>
  [...tailwindItems[item].map((file) => readFileSync(file, "utf8")), tailwindTheme()].join("\n")

/**
 * The css the site's Tailwind gives the item's files (plus `extra` classes), as the site compiles it but kept inside
 * `scope`: Tailwind's reset and the site's --sui-* theme apply only there, light, and dark on `scope`.dark
 */
export async function tailwindCss(item: string, scope: string, extra: string[] = []) {
  const web = createRequire(new URL("../../../apps/web/package.json", import.meta.url))
  const plugin = createRequire(web.resolve("@tailwindcss/vite"))
  // The packages the site's Tailwind plugin compiles with
  const { compile } = plugin("@tailwindcss/node") as {
    compile: (css: string, options: { base: string; onDependency: (path: string) => void }) => Promise<{ build: (candidates: string[]) => string }>
  }
  const { Scanner } = plugin("@tailwindcss/oxide") as {
    Scanner: new (options: { sources: { base: string; pattern: string; negated: boolean }[] }) => { scan: () => string[] }
  }
  const preflight = readFileSync(web.resolve("tailwindcss/preflight.css"), "utf8")
  const css = indexCss()
  const input = `@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);
@import "tw-animate-css";
@import "shadcn/tailwind.css";
${tailwindTheme()}
@layer base {
  @scope (${scope}) {
    ${preflight}
    * { @apply border-border outline-focus/50; }
  }
}
${scope} {${block(css, ":root")}}
${scope}.dark {${block(css, ".dark")}}
`
  const compiler = await compile(input, { base: "apps/web/src", onDependency: () => {} })
  const scanner = new Scanner({
    sources: tailwindItems[item].map((file) => ({ base: dirname(file), pattern: basename(file), negated: false })),
  })
  return compiler.build([...scanner.scan(), ...extra])
}
