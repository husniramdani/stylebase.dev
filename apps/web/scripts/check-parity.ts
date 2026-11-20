// Fails when a port is missing a piece the React item has, the parity sync-css can't see. `pnpm lint` and
// `pnpm build` run it. For each framework port:
//
//   - every registry:ui item in registry.json is in the port's registry with its folder and index.ts, and the port
//     has no item React lacks
//   - every item with a React demo (src/demos/<name>.tsx) has a demo in the port
//   - in src/docs/<name>.json, each section has as many code, example, props, keys and install blocks for the port as
//     for React. Prose may differ: a port can add a note about its own files
//
// Pages written by hand (combobox, field) type their framework docs as Record<WebFramework, …>, so tsc checks those.
//
// The native ports (SwiftUI, Compose) have a few items and no examples, so for each item they have, the doc needs
// what their page shows in place of the web's: an install note, a usage sample and a props table. A page written by
// hand is the doc when it types its docs over the native frameworks too (Record<NativeFramework, …> or
// Record<Framework, …>): tsc then fails when a native entry is missing, and its type asks for those three.
import { existsSync, readdirSync, readFileSync } from "node:fs"

/** Items that ship in React first, with the frameworks they still lack, e.g. { "date-picker": ["svelte"] } */
const notPorted: Record<string, string[]> = {}

type Item = { name: string; type: string }
type Block = { framework?: string | string[]; [kind: string]: unknown }
type Doc = {
  looks: Record<string, { sections: { h2: string; blocks: Block[] }[] }>
}

const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T
const names = (file: string) =>
  json<{ items: Item[] }>(file)
    .items.filter((item) => item.type === "registry:ui")
    .map((item) => item.name)

const ports = [
  {
    id: "vue",
    registry: "registry-vue.json",
    ui: "registry/stylebase-vue/ui",
    demos: "src/demos/vue",
    ext: ".vue",
  },
  {
    id: "svelte",
    registry: "registry-svelte.json",
    ui: "registry/stylebase-svelte/ui",
    demos: "src/demos/svelte",
    ext: ".svelte",
  },
]

// Prose may differ between frameworks; these blocks show one framework's version of the same thing
const STRUCTURAL = ["code", "example", "props", "keys", "install"]

/** How many blocks of each structural kind a section shows for a framework */
function countFor(blocks: Block[], framework: string) {
  const counts: Record<string, number> = {}
  for (const block of blocks) {
    if (![block.framework].flat().includes(framework)) continue
    for (const kind of STRUCTURAL)
      if (kind in block) counts[kind] = (counts[kind] ?? 0) + 1
  }
  return counts
}

const react = names("registry.json")
const problems: string[] = []

for (const port of ports) {
  const ported = names(port.registry)
  for (const name of ported)
    if (!react.includes(name))
      problems.push(`${port.registry}: "${name}" is not in registry.json`)

  for (const name of react) {
    if (notPorted[name]?.includes(port.id)) continue
    if (!ported.includes(name))
      problems.push(`${port.registry}: no "${name}" (or list it in notPorted)`)
    if (!existsSync(`${port.ui}/${name}/index.ts`))
      problems.push(`${port.ui}/${name}/index.ts is missing`)
    if (
      existsSync(`src/demos/${name}.tsx`) &&
      !existsSync(`${port.demos}/${name}${port.ext}`)
    )
      problems.push(
        `${port.demos}/${name}${port.ext} is missing (src/demos/${name}.tsx has a demo)`
      )

    const docFile = `src/docs/${name}.json`
    if (!existsSync(docFile)) continue
    for (const [look, { sections }] of Object.entries(json<Doc>(docFile).looks))
      for (const { h2, blocks } of sections) {
        const want = countFor(blocks, "react")
        const have = countFor(blocks, port.id)
        for (const kind of STRUCTURAL)
          if ((want[kind] ?? 0) !== (have[kind] ?? 0))
            problems.push(
              `${docFile} (${look}, "${h2}"): ${have[kind] ?? 0} ${kind} block(s) for ${port.id}, ${want[kind] ?? 0} for react`
            )
      }
  }
}

const nativePorts = [
  {
    id: "swiftui",
    dir: "../ios/Sources/Stylebase",
    ext: ".swift",
    shared: ["Theme", "SVGPath"],
  },
  {
    id: "compose",
    dir: "../android/stylebase/src/main/kotlin/dev/stylebase",
    ext: ".kt",
    shared: ["Theme", "Text", "Icons", "AccessibilityFocus"],
  },
]
const kebab = (name: string) =>
  name.replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase()

/** Whether src/pages/<name>.tsx is written by hand and types its docs over the native frameworks */
const typedForNative = (name: string) => {
  const page = `src/pages/${name}.tsx`
  return (
    existsSync(page) &&
    /\bRecord<(Native)?Framework,/.test(readFileSync(page, "utf8"))
  )
}

for (const port of nativePorts) {
  const items = readdirSync(port.dir)
    .filter((file) => file.endsWith(port.ext))
    .map((file) => file.slice(0, -port.ext.length))
    .filter((name) => !port.shared.includes(name))
    .map(kebab)
  for (const name of items) {
    const docFile = `src/docs/${name}.json`
    if (react.includes(name) && typedForNative(name)) continue
    if (!react.includes(name) || !existsSync(docFile)) {
      problems.push(`${port.dir}: "${name}" has no React item with a doc`)
      continue
    }
    for (const [look, { sections }] of Object.entries(
      json<Doc>(docFile).looks
    )) {
      const have = countFor(
        sections.flatMap((section) => section.blocks),
        port.id
      )
      const said = sections.some(
        ({ h2, blocks }) =>
          h2 === "Installation" &&
          blocks.some(
            (block) =>
              "p" in block && [block.framework].flat().includes(port.id)
          )
      )
      if (!said)
        problems.push(
          `${docFile} (${look}): no Installation note for ${port.id}`
        )
      for (const kind of ["code", "props"])
        if (!have[kind])
          problems.push(`${docFile} (${look}): no ${kind} block for ${port.id}`)
    }
  }
}

if (problems.length) {
  console.error(`The ports differ from React:\n  ${problems.join("\n  ")}`)
  process.exit(1)
}
