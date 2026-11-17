import type { Port } from "@/frameworks"

// The native ports: SwiftUI in native/ios/Sources/Stylebase/<Name>.swift and Compose in
// native/android/stylebase/src/main/kotlin/dev/stylebase/<Name>.kt. An item is ported when its component file exists;
// the other files there are shared by every component. Their sources and snapshot images are in native-files.ts.

const kebab = (name: string) =>
  name.replace(/(?<!^)([A-Z])/g, "-$1").toLowerCase()

const itemsIn = (paths: string[], shared: string[]) =>
  paths
    .map((path) => path.match(/([^/]+)\.\w+$/)![1])
    .filter((name) => !shared.includes(name))
    .map(kebab)

export const swiftui: Port = {
  items: itemsIn(
    Object.keys(import.meta.glob("/native/ios/Sources/Stylebase/*.swift")),
    ["Theme"]
  ),
  load: () =>
    import("@/frameworks/native-files").then((files) => files.swiftui),
  // Until the first version tag, the package follows main
  addCommand: () =>
    `.package(url: "https://github.com/husniramdani/design-system", branch: "main")`,
  dir: () => "Sources/Stylebase/",
}

export const compose: Port = {
  items: itemsIn(
    Object.keys(
      import.meta.glob(
        "/native/android/stylebase/src/main/kotlin/dev/stylebase/*.kt"
      )
    ),
    ["Theme", "Text", "Icons"]
  ),
  load: () =>
    import("@/frameworks/native-files").then((files) => files.compose),
  // No Maven Central release yet: the Manual tab is the way in
  dir: () => "src/main/kotlin/dev/stylebase/",
  manualNote:
    "Copy the Inter font files from native/android/stylebase/src/main/res/font to your module's res/font. The module needs Compose foundation and ui, nothing else.",
}
