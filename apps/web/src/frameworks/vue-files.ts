import { createApp, type Component } from "vue"

import type { Mount, SourceFile } from "@/frameworks"

// The Vue port's files and demos, with the Vue runtime. vue.ts loads this chunk the first time a reader picks Vue, so
// React readers never download it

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

export const sources: Record<string, SourceFile[]> = {}
for (const [path, code] of Object.entries(files)) {
  const [, name, file] = path.match(/ui\/([^/]+)\/([^/]+)$/)!
  ;(sources[name] ??= []).push({ file, code })
}
for (const [name, list] of Object.entries(sources))
  list.sort((a, b) => rank(name, a.file) - rank(name, b.file))

export const demos: Record<string, Mount> = {}
for (const [path, component] of Object.entries(demoFiles)) {
  const name = path.match(/([^/]+)\.vue$/)![1]
  demos[name] = (el) => {
    const app = createApp(component)
    app.mount(el)
    return () => app.unmount()
  }
}
