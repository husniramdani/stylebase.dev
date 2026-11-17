// swift-tools-version: 6.0
// The same Stylebase library as the root Package.swift, for the catalog app in Catalog/. Xcode watches every file
// under a local package, and the repo root holds the whole web project, so the catalog points here instead.
// Keep both manifests' target the same.
import PackageDescription

let package = Package(
  name: "Stylebase",
  platforms: [.iOS(.v17), .macOS(.v14)],
  products: [.library(name: "Stylebase", targets: ["Stylebase"])],
  targets: [
    .target(name: "Stylebase", path: "Sources/Stylebase", resources: [.process("Resources")])
  ]
)
