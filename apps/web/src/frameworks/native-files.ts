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

/** Kotlin source without comments and string literals, so a name mentioned in a comment doesn't count as a use */
const kotlinCode = (code: string) =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])'/g, '""')

/** The names a Kotlin file declares at the top level; the rest of the package sees all but the `private` ones */
const kotlinDeclarations = (code: string, withPrivate = false) =>
  [
    ...kotlinCode(code).matchAll(
      /^((?:@\w+(?:\([^)\n]*\))?\s+|(?:internal|public|private|inline|data|enum|sealed|abstract|open|value|annotation|fun|const)\s+)*)(?:fun|class|object|interface|val|var|typealias)\s+(?:<[^>\n]*>\s*)?(?:[\w.]+(?:<[^>\n]*>)?\.)?(\w+)/gm
    ),
  ]
    .filter(([, modifiers]) => withPrivate || !/\bprivate\b/.test(modifiers))
    .map(([, , name]) => name)

/**
 * The other files a Kotlin file needs: files in the same package declare names for each other without imports, so a
 * component that borrows a helper (Combobox uses Select's rows and DropdownMenu's popup) only compiles when that
 * file comes along, and so on for what that file uses in turn
 */
function kotlinBorrowed(
  files: Record<string, string>,
  root: string,
  start: string[],
  skip: string[]
) {
  const owner = new Map<string, Set<string>>()
  for (const [path, code] of Object.entries(files)) {
    const file = path.slice(root.length)
    for (const name of kotlinDeclarations(code))
      owner.set(name, (owner.get(name) ?? new Set()).add(file))
  }
  const found = new Set(start)
  const queue = [...start]
  for (let file = queue.shift(); file; file = queue.shift()) {
    const code = files[`${root}${file}`]
    if (code === undefined) continue
    // The file's own names, private ones too, win over another file's
    const own = new Set(kotlinDeclarations(code, true))
    // A capitalised name after a dot is a member, as in Role.Button; a lowercase one can be an extension call
    for (const [name] of kotlinCode(code).matchAll(
      /(?<![\w.])[A-Z]\w*|\b[a-z_]\w*/g
    ))
      for (const other of own.has(name) ? [] : (owner.get(name) ?? []))
        if (!found.has(other) && !skip.includes(other)) {
          found.add(other)
          queue.push(other)
        }
  }
  return [...found].filter((file) => !start.includes(file)).sort()
}

/**
 * Each item's files: <Name>, <generated>/<Name>Spec when it has one (Combobox has none), the files it borrows from
 * (Kotlin only; see kotlinBorrowed), then the shared files, named relative to `root`
 */
function sources(
  files: Record<string, string>,
  {
    root,
    ext,
    generated,
    shared,
    items,
    borrow = false,
  }: {
    root: string
    ext: string
    generated: string
    shared: string[]
    items: string[]
    borrow?: boolean
  }
) {
  const file = (path: string): SourceFile => ({
    file: path,
    code: files[`${root}${path}`],
  })
  return Object.fromEntries(
    items.map((name) => {
      const own = [
        `${pascal(name)}${ext}`,
        `${generated}/${pascal(name)}Spec${ext}`,
      ].filter((path) => files[`${root}${path}`] !== undefined)
      const borrowed = borrow ? kotlinBorrowed(files, root, own, shared) : []
      return [name, [...own, ...borrowed, ...shared].map(file)]
    })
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
    borrow: true,
  }),
  demos: {},
  shots: shots(
    glob.androidShots,
    composePort.items,
    (name, image) =>
      `../../../android/stylebase/src/test/snapshots/${name}/${image}.png`
  ),
}
