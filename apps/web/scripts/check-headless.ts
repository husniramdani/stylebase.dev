// Fails when a headless library Stylebase moved off comes back: Base UI, reka-ui or bits-ui. UI SDK gives the
// components their behaviour now. `pnpm check` runs it, and turbo runs check before every build. It reads:
//
//   - package.json's dependencies and devDependencies
//   - every item's dependencies and devDependencies in the three registry sources
//
// ESLint's no-restricted-imports (eslint.config.js) catches the imports themselves.
import { readFileSync } from "node:fs"

const banned = /^(@base-ui\/|@base-ui-components\/|reka-ui(@|$)|bits-ui(@|$))/

type Item = { name: string; dependencies?: string[]; devDependencies?: string[] }
const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T

const problems: string[] = []
const pkg = json<Record<string, Record<string, string> | undefined>>("package.json")
for (const field of ["dependencies", "devDependencies"])
  for (const name of Object.keys(pkg[field] ?? {}))
    if (banned.test(name)) problems.push(`package.json ${field}: ${name}`)

for (const file of ["registry.json", "registry-vue.json", "registry-svelte.json"])
  for (const item of json<{ items: Item[] }>(file).items)
    for (const dep of [...(item.dependencies ?? []), ...(item.devDependencies ?? [])])
      if (banned.test(dep)) problems.push(`${file} "${item.name}": ${dep}`)

if (problems.length) {
  console.error(`Use UI SDK instead of Base UI, reka-ui or bits-ui:\n  ${problems.join("\n  ")}`)
  process.exit(1)
}
