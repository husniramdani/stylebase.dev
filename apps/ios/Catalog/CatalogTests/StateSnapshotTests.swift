import SnapshotTesting
import Stylebase
import SwiftUI
import XCTest

@testable import Catalog

// Renders every state in specs/<name>.states.json – the same list the Android tests and the web gallery use – in
// light and dark, at the default text size and the largest accessibility size, into __Snapshots__. The tests run
// inside the catalog app, because UIKit needs a host app. Record with TEST_RUNNER_SNAPSHOT_RECORD=1.

@MainActor
final class StateSnapshotTests: XCTestCase {
  override func invokeTest() {
    let record = ProcessInfo.processInfo.environment["SNAPSHOT_RECORD"] == "1"
    withSnapshotTesting(record: record ? .all : .missing) { super.invokeTest() }
  }

  func testButton() throws { try run(.button) }
  func testTextField() throws { try run(.textField) }
  func testSwitch() throws { try run(.switch) }

  private func run(_ component: Component) throws {
    for state in try component.states() {
      for scheme in [ColorScheme.light, .dark] {
        for (sizeName, size) in [("default", DynamicTypeSize.large), ("large", .accessibility5)] {
          let large = size == .accessibility5
          let stage = component.view(state.props)
            .padding(20)
            .frame(width: 390, alignment: .leading)
            .frame(maxHeight: .infinity, alignment: .top)
            .background(StylebaseTheme().colors.background.resolve(scheme))
            .environment(\.colorScheme, scheme)
            .environment(\.dynamicTypeSize, size)
          assertSnapshot(
            of: stage,
            as: .image(
              layout: .fixed(width: 390, height: height(component, large: large)),
              traits: .init(userInterfaceStyle: scheme == .dark ? .dark : .light)
            ),
            named: "\(state.name)-\(scheme == .dark ? "dark" : "light")-\(sizeName)",
            testName: component.rawValue
          )
        }
      }
    }
  }

  /// Each state's size, at the default text size in light mode, within 1pt of the web's (specs/<name>.web-sizes.json)
  func testSizesMatchWeb() throws {
    var report: [String] = []
    var failures: [String] = []
    for component in Component.allCases {
      let web = try webSizes(component)
      for state in try component.states() {
        guard let want = web[state.name] else { continue }
        let host = UIHostingController(rootView: component.view(state.props).environment(\.colorScheme, .light))
        let got = host.sizeThatFits(in: CGSize(width: 350, height: CGFloat.greatestFiniteMagnitude))
        for (dimension, value) in want.sorted(by: { $0.key < $1.key }) {
          let have = dimension == "width" ? got.width : got.height
          let line = "\(component.rawValue) \(state.name) \(dimension): web \(value), iOS \((have * 100).rounded() / 100)"
          report.append(line)
          if abs(have - value) > 1 { failures.append(line) }
        }
      }
    }
    print("Sizes against the web:\n" + report.joined(separator: "\n"))
    XCTAssert(failures.isEmpty, "More than 1pt from the web:\n" + failures.joined(separator: "\n"))
  }

  private func webSizes(_ component: Component) throws -> [String: [String: CGFloat]] {
    struct File: Decodable { let sizes: [String: [String: CGFloat]] }
    let url = try XCTUnwrap(Bundle.main.url(forResource: component.rawValue + ".web-sizes", withExtension: "json", subdirectory: "specs"))
    return try JSONDecoder().decode(File.self, from: Data(contentsOf: url)).sizes
  }

  private func height(_ component: Component, large: Bool) -> CGFloat {
    switch component {
    case .button: large ? 260 : 90
    case .textField: large ? 420 : 140
    case .switch: large ? 300 : 90
    }
  }
}
