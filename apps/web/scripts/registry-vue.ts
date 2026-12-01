// Builds the Vue registry into public/r/vue: the Vue components from registry-vue.json, plus the `style`,
// `fonts`, `skill` and `sounds` items taken from registry.json, so the --sui-* tokens and the agent skill stay defined in one place.
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"

type Item = { name: string; [key: string]: unknown }
const read = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as { items: Item[] }

const react = read("registry.json").items
const vue = read("registry-vue.json")

const shared = ["style", "fonts", "skill", "sounds"].map((name) => {
  const item = react.find((entry) => entry.name === name)
  if (!item) throw new Error(`registry.json has no "${name}" item`)
  // The React CLI's config (Base UI style, icon library) does not apply to shadcn-vue
  const rest = { ...item }
  delete rest.config
  return name === "style"
    ? {
        ...rest,
        description:
          "The Stylebase design system for Vue: neutral ink, hairline borders, soft status colors and 7px controls, set in Inter, with Geist Mono for code.",
        // shadcn-vue adds @import "tw-animate-css" with a style but installs it only in init
        devDependencies: ["tw-animate-css"],
      }
    : rest
})

mkdirSync("node_modules/.tmp", { recursive: true })
const manifest = "node_modules/.tmp/registry-vue.json"
writeFileSync(
  manifest,
  JSON.stringify({ ...vue, items: [...shared, ...vue.items] }, null, 2)
)
execFileSync("shadcn-vue", ["build", manifest, "-o", "public/r/vue"], {
  stdio: "inherit",
})
