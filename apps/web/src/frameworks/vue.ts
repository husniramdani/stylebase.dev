import type { Port } from "@/frameworks"
import manifest from "../../registry-vue.json"

// The Vue port: components in registry/stylebase-vue/ui/<name>/, demos in src/demos/vue/<name>.vue,
// installed with shadcn-vue from /r/vue/<name>.json. Its files, demos and the Vue runtime are in vue-files.ts

const dependencies = Object.fromEntries(
  manifest.items.map((item) => [
    item.name,
    (item as { dependencies?: string[] }).dependencies ?? [],
  ])
)

export const vue: Port = {
  items: manifest.items.map((item) => item.name),
  load: () => import("@/frameworks/vue-files"),
  dependencies,
  // The items scripts/registry-vue.ts copies from registry.json
  shared: ["style", "fonts", "skill", "sounds"],
  addCommand: (name, run) => `${run} shadcn-vue@latest add @stylebase/${name}`,
  dir: (name) => `components/ui/${name}/`,
}
