// Builds the Svelte registry into public/r/svelte: the Svelte components from registry-svelte.json, plus the `style`,
// `fonts`, `skill` and `sounds` items taken from registry.json, so the --sui-* tokens and the agent skill stay defined in one place.
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"

type Item = { name: string; [key: string]: unknown }
const read = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as { items: Item[] }

const react = read("registry.json").items
const svelte = read("registry-svelte.json")

const shared = ["style", "fonts", "skill", "sounds"].map((name) => {
  const item = react.find((entry) => entry.name === name)
  if (!item) throw new Error(`registry.json has no "${name}" item`)
  // The React CLI's config (Base UI style, icon library) does not apply to shadcn-svelte
  const rest = { ...item }
  delete rest.config
  // shadcn-svelte installs no registry:base or registry:item. A theme writes the same css and cssVars into the
  // project; a file item writes the skill to its target, where ~/ is the project root as with shadcn. The
  // `sounds` item stays a registry:lib, which shadcn-svelte writes to $lib
  if (name !== "sounds")
    rest.type = name === "skill" ? "registry:file" : "registry:theme"
  return name === "style"
    ? {
        ...rest,
        description:
          "The Stylebase design system for Svelte: neutral ink, hairline borders, soft status colors and 7px controls, set in Inter, with Geist Mono for code.",
      }
    : rest
})

// shadcn-svelte requires both lists on every item, even when empty
const items = [...shared, ...svelte.items].map((item) => ({
  files: [],
  registryDependencies: [],
  ...item,
}))

mkdirSync("node_modules/.tmp", { recursive: true })
const manifest = "node_modules/.tmp/registry-svelte.json"
writeFileSync(manifest, JSON.stringify({ ...svelte, items }, null, 2))
execFileSync(
  "shadcn-svelte",
  ["registry", "build", manifest, "-o", "public/r/svelte"],
  { stdio: "inherit" }
)
