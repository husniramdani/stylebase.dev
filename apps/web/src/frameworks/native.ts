import type { Port } from "@/frameworks"

// The native ports: SwiftUI in apps/ios/Sources/Stylebase/<Name>.swift and Compose in
// apps/android/stylebase/src/main/kotlin/dev/stylebase/<Name>.kt. An item is ported when its component file exists;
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
    Object.keys(import.meta.glob("../../../ios/Sources/Stylebase/*.swift")),
    ["Theme"]
  ),
  load: () =>
    import("@/frameworks/native-files").then((files) => files.swiftui),
  addCommand: () =>
    `.package(url: "https://github.com/husniramdani/stylebase.dev", from: "0.1.0")`,
  dir: () => "Sources/Stylebase/",
}

export const compose: Port = {
  items: itemsIn(
    Object.keys(
      import.meta.glob(
        "../../../android/stylebase/src/main/kotlin/dev/stylebase/*.kt"
      )
    ),
    ["Theme", "Text", "Icons", "AccessibilityFocus"]
  ),
  load: () =>
    import("@/frameworks/native-files").then((files) => files.compose),
  // One library on Maven Central holds every component; the Manual tab still copies a component's files
  addCommand: () => `implementation("dev.stylebase:stylebase:0.1.0")`,
  dir: () => "src/main/kotlin/dev/stylebase/",
  manualNote:
    "Copy the Inter font files from apps/android/stylebase/src/main/res/font to your module's res/font. The module needs Compose foundation and ui, nothing else.",
}
