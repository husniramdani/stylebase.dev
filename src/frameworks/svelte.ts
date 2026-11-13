import { mount, unmount, type Component } from "svelte"

import type { Mount, Port, SourceFile } from "@/frameworks"
import manifest from "../../registry-svelte.json"

// The Svelte port: components in registry/stylebase-svelte/ui/<name>/, demos in src/demos/svelte/<name>.svelte,
// installed with shadcn-svelte from /r/svelte/<name>.json

const files = import.meta.glob<string>(
  "/registry/stylebase-svelte/ui/*/*.{svelte,ts}",
  { query: "?raw", import: "default", eager: true }
)
const demoFiles = import.meta.glob<Component>("/src/demos/svelte/*.svelte", {
  import: "default",
  eager: true,
})

// The component named after the folder first (button.svelte), then other components, then index.ts
const rank = (name: string, file: string) =>
  file === `${name}.svelte` ? 0 : file.endsWith(".svelte") ? 1 : 2

const sources: Record<string, SourceFile[]> = {}
for (const [path, code] of Object.entries(files)) {
  const [, name, file] = path.match(/ui\/([^/]+)\/([^/]+)$/)!
  ;(sources[name] ??= []).push({ file, code })
}
for (const [name, list] of Object.entries(sources))
  list.sort((a, b) => rank(name, a.file) - rank(name, b.file))

const demos: Record<string, Mount> = {}
for (const [path, component] of Object.entries(demoFiles)) {
  const name = path.match(/([^/]+)\.svelte$/)![1]
  demos[name] = (el) => {
    const app = mount(component, { target: el })
    return () => void unmount(app)
  }
}

const dependencies = Object.fromEntries(
  manifest.items.map((item) => [
    item.name,
    (item as { dependencies?: string[] }).dependencies ?? [],
  ])
)

export const svelte: Port = {
  sources,
  demos,
  dependencies,
  // The items scripts/registry-svelte.ts copies from registry.json
  shared: ["style", "fonts", "skill"],
  // shadcn-svelte has no registry namespaces, so the command names the item's URL
  addCommand: (name, run) =>
    `${run} shadcn-svelte@latest add https://stylebase.dev/r/svelte/${name}.json`,
  dir: (name) => `src/lib/components/ui/${name}/`,
}
