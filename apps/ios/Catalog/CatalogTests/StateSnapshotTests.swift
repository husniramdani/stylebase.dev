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

  /// 1 compares pixels exactly. CI runs a newer simulator than the one that recorded the PNGs (Apple no longer offers
  /// that one for download), whose text antialiasing differs slightly, so it passes a lower value through
  /// TEST_RUNNER_SNAPSHOT_PERCEPTUAL_PRECISION.
  private let perceptualPrecision = Float(
    ProcessInfo.processInfo.environment["SNAPSHOT_PERCEPTUAL_PRECISION"] ?? ""
  ) ?? 1

  func testButton() throws { try run(.button) }
  func testTextField() throws { try run(.textField) }
  func testSwitch() throws { try run(.switch) }
  func testIconButton() throws { try run(.iconButton) }
  func testCheckbox() throws { try run(.checkbox) }
  func testBadge() throws { try run(.badge) }
  func testSpinner() throws { try run(.spinner) }
  func testSkeleton() throws { try run(.skeleton) }
  func testAvatar() throws { try run(.avatar) }
  func testTextArea() throws { try run(.textArea) }
  func testSegmentedControl() throws { try run(.segmentedControl) }
  func testNumberTicker() throws { try run(.numberTicker) }
  func testShimmerLoader() throws { try run(.shimmerLoader) }
  func testTextReveal() throws { try run(.textReveal) }
  func testOtpInput() throws { try run(.otpInput) }
  func testTagInput() throws { try run(.tagInput) }
  func testEmptyState() throws { try run(.emptyState) }
  func testChangeSummary() throws { try run(.changeSummary) }
  func testReactionBar() throws { try run(.reactionBar) }
  func testProgressTracker() throws { try run(.progressTracker) }
  func testThinkingLoader() throws { try run(.thinkingLoader) }
  func testCommentThread() throws { try run(.commentThread) }
  func testNotificationStack() throws { try run(.notificationStack) }
  func testDecisionInbox() throws { try run(.decisionInbox) }
  func testTipsPanel() throws { try run(.tipsPanel) }
  func testSelect() throws { try run(.select) }
  func testMessageActions() throws { try run(.messageActions) }
  func testToolCallCard() throws { try run(.toolCallCard) }
  func testEmailDraft() throws { try run(.emailDraft) }
  func testSmartRecommendation() throws { try run(.smartRecommendation) }
  func testFilterMenu() throws { try run(.filterMenu) }
  func testProfileMenu() throws { try run(.profileMenu) }
  // Dialog and Popover snapshot their open cards: the sheet and the system popover around them are drawn by iOS
  func testDialog() throws { try run(.dialog) }
  func testPopover() throws { try run(.popover) }
  // Combobox snapshots its closed field: the sheet with the list is the system's, checked live
  func testCombobox() throws { try run(.combobox) }
  // Dropdown Menu has no snapshot test: its panel is the system menu, which isn't in the view hierarchy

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
            .stylebaseMotion(false)
          assertSnapshot(
            of: stage,
            as: .image(
              perceptualPrecision: perceptualPrecision,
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
    // Dropdown Menu's web sizes are its open panel; on iOS that is the system menu, which can't be measured here
    for component in Component.allCases where component != .dropdownMenu {
      let web = try webSizes(component)
      for state in try component.states() {
        guard let want = web[state.name] else { continue }
        let host = UIHostingController(rootView: component.view(state.props).environment(\.colorScheme, .light).stylebaseMotion(false))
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
    // Motion items take their font from the text around them, so they have no web sizes
    guard let url = Bundle.main.url(forResource: component.rawValue + ".web-sizes", withExtension: "json", subdirectory: "specs") else { return [:] }
    return try JSONDecoder().decode(File.self, from: Data(contentsOf: url)).sizes
  }

  private func height(_ component: Component, large: Bool) -> CGFloat {
    switch component {
    case .button: large ? 260 : 90
    case .textField: large ? 420 : 140
    case .switch: large ? 300 : 90
    case .iconButton: 70
    case .checkbox: large ? 420 : 100
    case .badge: large ? 140 : 60
    case .spinner: 80
    case .skeleton: 130
    case .avatar: 80
    case .textArea: large ? 640 : 180
    case .segmentedControl: large ? 160 : 90
    case .numberTicker, .shimmerLoader: large ? 140 : 70
    case .textReveal: large ? 420 : 110
    case .otpInput: large ? 360 : 140
    case .tagInput: large ? 640 : 200
    case .emptyState: large ? 760 : 300
    case .changeSummary: large ? 1100 : 360
    case .reactionBar: large ? 240 : 80
    case .progressTracker: large ? 760 : 280
    case .thinkingLoader: large ? 140 : 80
    case .commentThread: large ? 1000 : 340
    case .notificationStack: large ? 900 : 260
    case .decisionInbox: large ? 1300 : 340
    case .tipsPanel: large ? 1300 : 580
    case .select: large ? 300 : 120
    // Not snapshotted: the system menu draws its panel (see testSizesMatchWeb)
    case .dropdownMenu: 0
    case .messageActions: large ? 320 : 80
    case .toolCallCard: large ? 2000 : 680
    case .emailDraft: large ? 1500 : 380
    case .smartRecommendation: large ? 900 : 250
    case .filterMenu: large ? 1300 : 600
    case .profileMenu: large ? 1000 : 390
    case .dialog: large ? 900 : 250
    case .popover: large ? 700 : 200
    case .combobox: large ? 460 : 160
    }
  }
}
