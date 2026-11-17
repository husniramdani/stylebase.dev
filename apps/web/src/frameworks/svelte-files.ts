import { mount, unmount, type Component } from "svelte"

import type { Mount, SourceFile } from "@/frameworks"

// The Svelte port's files and demos, with the Svelte runtime. svelte.ts loads this chunk the first time a reader picks
// Svelte, so React readers never download it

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

export const sources: Record<string, SourceFile[]> = {}
for (const [path, code] of Object.entries(files)) {
  const [, name, file] = path.match(/ui\/([^/]+)\/([^/]+)$/)!
  ;(sources[name] ??= []).push({ file, code })
}
for (const [name, list] of Object.entries(sources))
  list.sort((a, b) => rank(name, a.file) - rank(name, b.file))

export const demos: Record<string, Mount> = {}
for (const [path, component] of Object.entries(demoFiles)) {
  const name = path.match(/([^/]+)\.svelte$/)![1]
  demos[name] = (el) => {
    const app = mount(component, { target: el })
    return () => void unmount(app)
  }
}
