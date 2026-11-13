import { createApp, type Component } from "vue"

import type { Mount, Port, SourceFile } from "@/frameworks"
import manifest from "../../registry-vue.json"

// The Vue port: components in registry/stylebase-vue/ui/<name>/, demos in src/demos/vue/<name>.vue,
// installed with shadcn-vue from /r/vue/<name>.json

const files = import.meta.glob<string>(
  "/registry/stylebase-vue/ui/*/*.{vue,ts}",
  { query: "?raw", import: "default", eager: true }
)
const demoFiles = import.meta.glob<Component>("/src/demos/vue/*.vue", {
  import: "default",
  eager: true,
})

// The component named after the folder first (Skeleton.vue), then other components, then index.ts
const rank = (name: string, file: string) =>
  file.toLowerCase() === `${name.replace(/-/g, "")}.vue`
    ? 0
    : file.endsWith(".vue")
      ? 1
      : 2

const sources: Record<string, SourceFile[]> = {}
for (const [path, code] of Object.entries(files)) {
  const [, name, file] = path.match(/ui\/([^/]+)\/([^/]+)$/)!
  ;(sources[name] ??= []).push({ file, code })
}
for (const [name, list] of Object.entries(sources))
  list.sort((a, b) => rank(name, a.file) - rank(name, b.file))

const demos: Record<string, Mount> = {}
for (const [path, component] of Object.entries(demoFiles)) {
  const name = path.match(/([^/]+)\.vue$/)![1]
  demos[name] = (el) => {
    const app = createApp(component)
    app.mount(el)
    return () => app.unmount()
  }
}

const dependencies = Object.fromEntries(
  manifest.items.map((item) => [
    item.name,
    (item as { dependencies?: string[] }).dependencies ?? [],
  ])
)

export const vue: Port = {
  sources,
  demos,
  dependencies,
  // The items scripts/registry-vue.ts copies from registry.json
  shared: ["style", "fonts", "skill"],
  addCommand: (name, run) => `${run} shadcn-vue@latest add @stylebase/${name}`,
  dir: (name) => `components/ui/${name}/`,
}
