// swift-tools-version: 6.0
// Stylebase for SwiftUI. Add https://github.com/husniramdani/design-system in Xcode (File → Add Package
// Dependencies) and import Stylebase. The sources live in native/ios; this file sits at the repo root because
// SwiftPM reads a package from the root of its git repository. The catalog app and the snapshot tests are in
// native/ios/Catalog.
import PackageDescription

let package = Package(
  name: "Stylebase",
  platforms: [.iOS(.v17), .macOS(.v14)],
  products: [.library(name: "Stylebase", targets: ["Stylebase"])],
  targets: [
    .target(name: "Stylebase", path: "native/ios/Sources/Stylebase", resources: [.process("Resources")])
  ]
)
