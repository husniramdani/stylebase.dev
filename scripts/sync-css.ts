// Copies each React file's `const css` string, unchanged, into the <style> block of its port in each framework, so
// the React file stays the one place a component's look is defined. `--check` (run by `pnpm lint`) fails when a
// copy has drifted. Each framework lists where its components and demos live:
//
//   registry/stylebase/ui/<name>.tsx  →  <ui>/<name>/<File><ext> (each file with a <style> block)
//   src/demos/<name>.tsx              →  <demos>/<name><ext>
import { readdirSync, readFileSync, writeFileSync } from "node:fs"

const check = process.argv.includes("--check")

/** The React file's css string: the text between the backticks of `const css = /* css *\/ \`…\`` */
function cssOf(file: string) {
  const source = readFileSync(file, "utf8")
  const start = source.match(/const css = (?:\/\* css \*\/ )?`/)
  if (!start?.index) throw new Error(`${file}: no \`const css\``)
  const from = start.index + start[0].length
  // The closing backtick is the first one not escaped
  let to = from
  while (source[to] !== "`") to += source[to] === "\\" ? 2 : 1
  const raw = source.slice(from, to)
  if (raw.includes("${"))
    throw new Error(`${file}: the css uses \${}, which can't be copied as is`)
  // The string's value, as JavaScript reads it: \\ → \, \` → `, \$ → $
  return raw.replace(/\\(.)/g, (match, char: string) => {
    if (char === "\\" || char === "`" || char === "$") return char
    throw new Error(`${file}: the css uses the escape ${match}, which can't be copied as is`)
  })
}

// Only a <style> tag at the start of a line – the header comments mention "<style>" too
const STYLE = /^<style>[\s\S]*?<\/style>/m

type Target = {
  /** Folder with one folder per component */
  ui: string
  /** Folder with one demo per component */
  demos: string
  ext: string
  /** The <style> block's content for a css string */
  wrap: (css: string) => string
}

// Each port adds its folders here
const targets: Target[] = [
  {
    ui: "registry/stylebase-vue/ui",
    demos: "src/demos/vue",
    ext: ".vue",
    wrap: (css) => css,
  },
  // Svelte scopes component styles; :global keeps the class names, so theming overrides work as in React
  { ui: "registry/stylebase-svelte/ui", demos: "src/demos/svelte", ext: ".svelte", wrap: (css) => `:global {${css}}` },
]

const pairs: [string, string, Target][] = []
for (const target of targets) {
  for (const entry of readdirSync(target.ui, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const dir = `${target.ui}/${entry.name}`
    for (const file of readdirSync(dir))
      if (file.endsWith(target.ext) && STYLE.test(readFileSync(`${dir}/${file}`, "utf8")))
        pairs.push([`registry/stylebase/ui/${entry.name}.tsx`, `${dir}/${file}`, target])
  }
  for (const file of readdirSync(target.demos)) {
    if (!file.endsWith(target.ext)) continue
    const react = `src/demos/${file.slice(0, -target.ext.length)}.tsx`
    const port = `${target.demos}/${file}`
    // A demo styled with Tailwind classes only, like its React twin, has no css to copy
    if (!/const css = /.test(readFileSync(react, "utf8")) && !STYLE.test(readFileSync(port, "utf8"))) continue
    pairs.push([react, port, target])
  }
}

const drifted: string[] = []
for (const [react, port, target] of pairs) {
  const current = readFileSync(port, "utf8")
  // A comment line that starts with "<style>" would be taken for the tag and get the css pasted into it
  if (current.match(/^<style>/gm)!.length > 1)
    throw new Error(`${port}: more than one line starts with <style> – only the style tag may`)
  const next = current.replace(STYLE, () => `<style>${target.wrap(cssOf(react))}</style>`)
  if (next === current) continue
  if (check) drifted.push(`${port} (from ${react})`)
  else {
    writeFileSync(port, next)
    console.log(`synced ${port}`)
  }
}

if (drifted.length) {
  console.error(
    `CSS differs from the React file – run \`node scripts/sync-css.ts\`:\n  ${drifted.join("\n  ")}`
  )
  process.exit(1)
}
