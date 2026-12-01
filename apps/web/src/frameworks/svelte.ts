import type { Port } from "@/frameworks"
import manifest from "../../registry-svelte.json"

// The Svelte port: components in registry/stylebase-svelte/ui/<name>/, demos in src/demos/svelte/<name>.svelte,
// installed with shadcn-svelte from /r/svelte/<name>.json. Its files, demos and the Svelte runtime are in
// svelte-files.ts

const dependencies = Object.fromEntries(
  manifest.items.map((item) => [
    item.name,
    (item as { dependencies?: string[] }).dependencies ?? [],
  ])
)

export const svelte: Port = {
  items: manifest.items.map((item) => item.name),
  load: () => import("@/frameworks/svelte-files"),
  dependencies,
  // The items scripts/registry-svelte.ts copies from registry.json
  shared: ["style", "fonts", "skill", "sounds"],
  // shadcn-svelte has no registry namespaces, so the command names the item's URL
  addCommand: (name, run) =>
    `${run} shadcn-svelte@latest add https://stylebase.dev/r/svelte/${name}.json`,
  dir: (name) => `src/lib/components/ui/${name}/`,
}
