import type { NativeShot, PortFiles, SourceFile } from "@/frameworks"
import {
  compose as composePort,
  swiftui as swiftuiPort,
} from "@/frameworks/native"

// The native ports' files and snapshot images. native.ts loads this chunk the first time a reader picks SwiftUI or
// Compose. An item's files are its component, its generated spec, then the files every component needs.

const glob = {
  swift: import.meta.glob<string>("../../../ios/Sources/Stylebase/**/*.swift", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
  kotlin: import.meta.glob<string>(
    "../../../android/stylebase/src/main/kotlin/dev/stylebase/**/*.kt",
    {
      query: "?raw",
      import: "default",
      eager: true,
    }
  ),
  // The snapshot tests' images: <name>.<state>-<scheme>-<size>.png on iOS, <name>/<state>-<scheme>-<size>.png on Android
  iosShots: import.meta.glob<string>(
    "../../../ios/Catalog/CatalogTests/__Snapshots__/StateSnapshotTests/*.png",
    {
      query: "?url",
      import: "default",
      eager: true,
    }
  ),
  androidShots: import.meta.glob<string>(
    "../../../android/stylebase/src/test/snapshots/*/*.png",
    {
      query: "?url",
      import: "default",
      eager: true,
    }
  ),
  states: import.meta.glob<{ states: { name: string }[] }>(
    "../../../../packages/design/specs/*.states.json",
    {
      import: "default",
      eager: true,
    }
  ),
}

const pascal = (name: string) =>
  name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase())

/**
 * Each item's files: <Name>, <generated>/<Name>Spec when it has one (Combobox has none), then the shared files, named
 * relative to `root`
 */
function sources(
  files: Record<string, string>,
  {
    root,
    ext,
    generated,
    shared,
    items,
  }: {
    root: string
    ext: string
    generated: string
    shared: string[]
    items: string[]
  }
) {
  const file = (path: string): SourceFile => ({
    file: path,
    code: files[`${root}${path}`],
  })
  return Object.fromEntries(
    items.map((name) => [
      name,
      [
        `${pascal(name)}${ext}`,
        `${generated}/${pascal(name)}Spec${ext}`,
        ...shared,
      ]
        .map(file)
        .filter((f) => f.code !== undefined),
    ])
  )
}

/** Each item's states, in the order of its states file, with the image URLs `path` finds */
function shots(
  images: Record<string, string>,
  items: string[],
  path: (name: string, image: string) => string
) {
  return Object.fromEntries(
    items.map((name) => {
      const list = glob.states[`../../../../packages/design/specs/${name}.states.json`]?.states ?? []
      const shot = ({ name: state }: { name: string }): NativeShot => {
        const url = (key: string) => images[path(name, `${state}-${key}`)]
        return {
          state,
          images: {
            "light-default": url("light-default"),
            "dark-default": url("dark-default"),
            "light-large": url("light-large"),
            "dark-large": url("dark-large"),
          },
        }
      }
      return [name, list.map(shot).filter((s) => s.images["light-default"])]
    })
  )
}

export const swiftui: PortFiles = {
  sources: sources(glob.swift, {
    root: "../../../ios/Sources/Stylebase/",
    ext: ".swift",
    generated: "Generated",
    shared: ["Theme.swift", "Generated/Tokens.swift"],
    items: swiftuiPort.items,
  }),
  demos: {},
  shots: shots(
    glob.iosShots,
    swiftuiPort.items,
    (name, image) =>
      `../../../ios/Catalog/CatalogTests/__Snapshots__/StateSnapshotTests/${name}.${image}.png`
  ),
}

export const compose: PortFiles = {
  sources: sources(glob.kotlin, {
    root: "../../../android/stylebase/src/main/kotlin/dev/stylebase/",
    ext: ".kt",
    generated: "generated",
    shared: ["Theme.kt", "Text.kt", "Icons.kt", "generated/Tokens.kt"],
    items: composePort.items,
  }),
  demos: {},
  shots: shots(
    glob.androidShots,
    composePort.items,
    (name, image) =>
      `../../../android/stylebase/src/test/snapshots/${name}/${image}.png`
  ),
}
