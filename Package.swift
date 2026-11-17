// swift-tools-version: 6.0
// Stylebase for SwiftUI. Add https://github.com/husniramdani/stylebase.dev in Xcode (File → Add Package
// Dependencies) and import Stylebase. The sources live in apps/ios; this file sits at the repo root because
// SwiftPM reads a package from the root of its git repository. The catalog app and the snapshot tests are in
// apps/ios/Catalog.
import PackageDescription

let package = Package(
  name: "Stylebase",
  platforms: [.iOS(.v17), .macOS(.v14)],
  products: [.library(name: "Stylebase", targets: ["Stylebase"])],
  targets: [
    .target(name: "Stylebase", path: "apps/ios/Sources/Stylebase", resources: [.process("Resources")])
  ]
)
