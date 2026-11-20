import Stylebase
import SwiftUI

// The shared state lists in specs/<name>.states.json – the same files the Android catalog, the snapshot tests on
// both platforms and the web gallery read – and a view for each component that renders one state.

struct StateFile: Decodable { let states: [ComponentState] }

struct ComponentState: Decodable, Identifiable {
  let name: String
  let props: Props
  var id: String { name }
}

/// Platform-neutral props; each component reads the ones it knows
struct Props: Decodable {
  /// icon: a symbol name, or false for none (Empty State's no tile, read as $icon)
  @StringOrFalse var icon: String?
  var variant, size, label, accessibilityLabel, placeholder, hint, error, description, placement, tone: String?
  /// A field's text; Filter Menu's picked option ids per group id, read as $value
  @Or<String, [String: [String]]> var value: String?
  var loading, disabled, counter, optional, checked, pressed, dot, live, indeterminate: Bool?
  var maxLength, count, max, total, minRows: Int?
  /// Avatar: shape, status, kind and seed; names makes it a group
  var shape, status, kind, seed: String?
  var names: [String]?
  var expandable: Bool?
  /// Segmented Control: the option labels, and the counts and badges that go with them by position; Select: options
  /// with a value, a description and disabled
  var options: [OptionProp]?
  var counts: [Int?]?
  var badges: [String?]?
  /// Number Ticker, Shimmer Loader and Text Reveal: the text style they're set in, and their own props
  var text, format, currency, by, errorMessage: String?
  var number: Double?
  var length: Int?
  var separator, numeric, resend, avatar: Bool?
  var tags: [String]?
  /// The spinner's width and height (its size prop on the web)
  var diameter: Double?
  /// The skeleton's shape, in points; line names a text style
  var width, height, radius: Double?
  var line: String?
  /// Empty State: the labels of small secondary buttons, and no frame; Dialog's footer Buttons (label and variant),
  /// read as $actions
  @Or<[String], [DialogAction]> var actions: [String]?
  var bare: Bool?
  /// Change Summary
  var title, period: String?
  var changes: [Change]?
  /// Reaction Bar: each action's count and whether it is taken (actions limits the buttons)
  var reactions: [String: Reaction]?
  /// Progress Tracker
  var steps: [Step]?
  /// Thinking Loader
  var phases: [String]?
  var phase: Int?
  var done: Bool?
  var doneLabel: String?
  /// Comment Thread: minutesAgo becomes each message's createdAt; close shows the Close button (Tips Panel too)
  var messages: [ThreadMessage]?
  var currentUser, assistant: ThreadAuthor?
  var close: Bool?
  /// Notification Stack
  var notices: [NoticeProp]?
  /// Decision Inbox
  var decisions: [DecisionProp]?
  /// Tips Panel
  var tips: [TipProp]?
  /// Dropdown Menu
  var items: [MenuItemProp]?
  var empty: String?
  /// Message Actions: version is the one shown, 0-based
  var versions, version: Int?
  var regenerating: Bool?
  /// Tool Call Card: duration in ms; open starts it expanded; retry shows Retry. args and result are JSON, read as
  /// written from the state file (see ToolCallCardState)
  var name, summary: String?
  var duration: Double?
  var open, retry: Bool?
  var args, result: AnyJSON?
  /// Email Draft: attachment null means none, missing means the default
  var reference, account, amount, agent: String?
  @NullOrMissing var attachment: String?
  /// Smart Recommendation; Filter Menu's open group ids, read as $defaultOpen
  @Or<Bool, [String]> var defaultOpen: Bool?
  /// Filter Menu
  var groups: [GroupProp]?
  /// Profile Menu
  var email: String?
  var setup: SetupProp?
  /// Dialog: body is the content as text; alert makes it the AlertDialog
  var body, confirmLabel, cancelLabel: String?
  var alert, danger: Bool?
  /// Combobox: multiple picks several, values in order, each a chip; clearable shows the × that clears one value
  var multiple, clearable: Bool?
  var values: [String]?

  struct DialogAction: Decodable { var label: String; var variant: String? }
  struct GroupProp: Decodable {
    struct Option: Decodable { var id, label: String }
    var id, label: String; var options: [Option]; var chipPrefix: String?
  }
  struct SetupProp: Decodable { var done, total: Int; var next: String? }

  /// Present, whatever it holds
  struct AnyJSON: Decodable, Sendable { init(from decoder: Decoder) throws {} }

  /// A plain label (Segmented Control), or an object (Select; Smart Recommendation's have an id, reason and signal;
  /// Combobox's a group)
  struct OptionProp: Decodable, Sendable {
    var value, label: String
    var description, group: String?
    var disabled: Bool?
    var reason: String?
    var signal: Int?
    private enum Keys: String, CodingKey { case value, id, label, description, group, disabled, reason, signal }
    init(from decoder: Decoder) throws {
      if let label = try? decoder.singleValueContainer().decode(String.self) {
        value = label
        self.label = label
        return
      }
      let c = try decoder.container(keyedBy: Keys.self)
      value = try c.decodeIfPresent(String.self, forKey: .value) ?? c.decode(String.self, forKey: .id)
      label = try c.decode(String.self, forKey: .label)
      description = try c.decodeIfPresent(String.self, forKey: .description)
      group = try c.decodeIfPresent(String.self, forKey: .group)
      disabled = try c.decodeIfPresent(Bool.self, forKey: .disabled)
      reason = try c.decodeIfPresent(String.self, forKey: .reason)
      signal = try c.decodeIfPresent(Int.self, forKey: .signal)
    }
  }
  struct MenuItemProp: Decodable, Sendable {
    var label: String
    var id, description, icon, badge: String?
    var checked, danger, divider, disabled: Bool?
    var submenu: [MenuItemProp]?
  }

  struct ThreadAuthor: Decodable { var name: String; var assistant: Bool? }
  struct ThreadMessage: Decodable {
    var id: String; var author: ThreadAuthor; var minutesAgo: Double; var text: String; var status: String?; var details: [String]?
  }
  struct NoticeProp: Decodable {
    struct Action: Decodable { var label: String; var external: Bool? }
    var id, title, text: String; var badge, pattern: String?; var action: Action?
  }
  struct DecisionProp: Decodable { var id, title, primary, secondary: String; var detail: String?; var collapsed: Bool? }
  struct TipProp: Decodable { var id, title, description, action: String; var doneLabel: String?; var primary: Bool? }

  struct Change: Decodable { var label, change: String; var tone, direction: String? }
  struct Reaction: Decodable { var count: Int?; var active: Bool? }
  struct Step: Decodable { var id, label: String; var done: Bool? }
}

/// A string, or false for "none"; missing reads as nil
@propertyWrapper struct StringOrFalse: Decodable {
  var wrappedValue: String?
  /// Given as false
  var projectedValue = false

  init(from decoder: Decoder) throws {
    let value = try decoder.singleValueContainer()
    if let string = try? value.decode(String.self) {
      wrappedValue = string
    } else {
      projectedValue = (try? value.decode(Bool.self)) == false
    }
  }

  init() {}
}

/// A string or null, telling a missing key (`present` false) apart from null
@propertyWrapper struct NullOrMissing: Decodable {
  var wrappedValue: String?
  var projectedValue = false

  init(from decoder: Decoder) throws {
    let value = try decoder.singleValueContainer()
    wrappedValue = value.decodeNil() ? nil : try value.decode(String.self)
    projectedValue = true
  }

  init() {}
}

/// One of two shapes a shared prop takes in different components: A as the value, B as the projected value
@propertyWrapper struct Or<A: Decodable, B: Decodable>: Decodable {
  var wrappedValue: A?
  var projectedValue: B?

  init(from decoder: Decoder) throws {
    let value = try decoder.singleValueContainer()
    if let a = try? value.decode(A.self) {
      wrappedValue = a
    } else {
      projectedValue = try? value.decode(B.self)
    }
  }

  init() {}
}

extension Or: Sendable where A: Sendable, B: Sendable {}

extension KeyedDecodingContainer {
  func decode<A, B>(_ type: Or<A, B>.Type, forKey key: Key) throws -> Or<A, B> {
    try decodeIfPresent(type, forKey: key) ?? Or()
  }

  func decode(_ type: StringOrFalse.Type, forKey key: Key) throws -> StringOrFalse {
    try decodeIfPresent(type, forKey: key) ?? StringOrFalse()
  }

  func decode(_ type: NullOrMissing.Type, forKey key: Key) throws -> NullOrMissing {
    contains(key) ? try NullOrMissing(from: superDecoder(forKey: key)) : NullOrMissing()
  }
}

enum Component: String, CaseIterable, Identifiable {
  case button, iconButton = "icon-button", textField = "text-field", `switch`, checkbox, badge, spinner, skeleton, avatar
  case textArea = "text-area", segmentedControl = "segmented-control"
  case numberTicker = "number-ticker", shimmerLoader = "shimmer-loader", textReveal = "text-reveal", otpInput = "otp-input"
  case tagInput = "tag-input"
  case emptyState = "empty-state", changeSummary = "change-summary", reactionBar = "reaction-bar"
  case progressTracker = "progress-tracker", thinkingLoader = "thinking-loader"
  case commentThread = "comment-thread", notificationStack = "notification-stack", decisionInbox = "decision-inbox"
  case tipsPanel = "tips-panel"
  case select, dropdownMenu = "dropdown-menu"
  case messageActions = "message-actions", toolCallCard = "tool-call-card", emailDraft = "email-draft"
  case smartRecommendation = "smart-recommendation"
  case filterMenu = "filter-menu", profileMenu = "profile-menu", dialog, popover
  case combobox
  var id: String { rawValue }

  var title: String {
    switch self {
    case .button: "Button"
    case .iconButton: "Icon Button"
    case .textField: "Text Field"
    case .switch: "Switch"
    case .checkbox: "Checkbox"
    case .badge: "Badge"
    case .spinner: "Spinner"
    case .skeleton: "Skeleton"
    case .avatar: "Avatar"
    case .textArea: "Text Area"
    case .segmentedControl: "Segmented Control"
    case .numberTicker: "Number Ticker"
    case .shimmerLoader: "Shimmer Loader"
    case .textReveal: "Text Reveal"
    case .otpInput: "OTP Input"
    case .tagInput: "Tag Input"
    case .emptyState: "Empty State"
    case .changeSummary: "Change Summary"
    case .reactionBar: "Reaction Bar"
    case .progressTracker: "Progress Tracker"
    case .thinkingLoader: "Thinking Loader"
    case .commentThread: "Comment Thread"
    case .notificationStack: "Notification Stack"
    case .decisionInbox: "Decision Inbox"
    case .tipsPanel: "Tips Panel"
    case .select: "Select"
    case .dropdownMenu: "Dropdown Menu"
    case .messageActions: "Message Actions"
    case .toolCallCard: "Tool Call Card"
    case .emailDraft: "Email Draft"
    case .smartRecommendation: "Smart Recommendation"
    case .filterMenu: "Filter Menu"
    case .profileMenu: "Profile Menu"
    case .dialog: "Dialog"
    case .popover: "Popover"
    case .combobox: "Combobox"
    }
  }

  /// The states from specs/<name>.states.json, copied into the app bundle
  func states(in bundle: Bundle = .main) throws -> [ComponentState] {
    guard let url = bundle.url(forResource: rawValue + ".states", withExtension: "json", subdirectory: "specs") else {
      throw CocoaError(.fileNoSuchFile)
    }
    return try JSONDecoder().decode(StateFile.self, from: Data(contentsOf: url)).states
  }

  @ViewBuilder func view(_ props: Props) -> some View {
    switch self {
    case .button: ButtonState(props: props)
    case .iconButton: IconButtonState(props: props)
    case .textField: TextFieldState(props: props)
    case .switch: SwitchState(props: props)
    case .checkbox: CheckboxState(props: props)
    case .badge: BadgeState(props: props)
    case .spinner: StylebaseSpinner(size: props.diameter ?? 14, label: props.label)
    case .skeleton:
      StylebaseSkeleton(
        width: props.width.map { CGFloat($0) }, height: props.height.map { CGFloat($0) } ?? 12,
        radius: props.radius.map { CGFloat($0) }, line: props.line.flatMap(SBText.init(rawValue:))
      )
    case .avatar: AvatarState(props: props)
    case .textArea: TextAreaState(props: props)
    case .segmentedControl: SegmentedControlState(props: props)
    case .numberTicker: NumberTickerState(props: props)
    case .shimmerLoader:
      StylebaseShimmerText(props.label ?? "", style: props.text.flatMap(SBText.init(rawValue:)) ?? .body)
    case .textReveal:
      StylebaseTextReveal(
        props.label ?? "", by: props.by.flatMap(TextRevealSpec.By.init(rawValue:)) ?? .word,
        style: props.text.flatMap(SBText.init(rawValue:)) ?? .body)
    case .otpInput: OtpInputState(props: props)
    case .tagInput: TagInputState(props: props)
    case .emptyState: EmptyStateState(props: props)
    case .changeSummary:
      StylebaseChangeSummary(
        title: props.title ?? "What's changed", period: props.period,
        changes: (props.changes ?? []).map {
          .init($0.label, change: $0.change, tone: $0.tone.flatMap(ChangeSummarySpec.Tone.init(rawValue:)) ?? .neutral,
                direction: $0.direction.flatMap(ChangeSummarySpec.Direction.init(rawValue:)))
        })
    case .reactionBar:
      StylebaseReactionBar(
        reactions: Dictionary(uniqueKeysWithValues: (props.reactions ?? [:]).compactMap { key, r in
          StylebaseReactionBar.Key(rawValue: key).map { ($0, StylebaseReactionBar.Reaction(count: r.count ?? 0, active: r.active ?? false)) }
        }),
        actions: props.actions?.compactMap(StylebaseReactionBar.Key.init(rawValue:)) ?? StylebaseReactionBar.Key.allCases)
    case .progressTracker:
      StylebaseProgressTracker(
        title: props.title ?? "Getting started",
        steps: (props.steps ?? []).map { .init(id: $0.id, label: $0.label, done: $0.done ?? false) })
    case .thinkingLoader: ThinkingLoaderState(props: props)
    case .commentThread: CommentThreadState(props: props)
    case .notificationStack:
      StylebaseNotificationStack(
        notices: (props.notices ?? []).map {
          .init(
            id: $0.id, badge: $0.badge, title: $0.title, text: $0.text,
            action: $0.action.map { .init(label: $0.label, external: $0.external ?? false) },
            pattern: $0.pattern.flatMap(NotificationStackSpec.Pattern.init(rawValue:)) ?? .orbit)
        })
    case .decisionInbox:
      StylebaseDecisionInbox(
        decisions: (props.decisions ?? []).map {
          .init(id: $0.id, title: $0.title, detail: $0.detail, primary: $0.primary, secondary: $0.secondary, collapsed: $0.collapsed ?? false)
        })
    case .tipsPanel:
      StylebaseTipsPanel(
        title: props.title ?? "Tips",
        tips: (props.tips ?? []).map {
          .init(id: $0.id, title: $0.title, description: $0.description, action: $0.action, doneLabel: $0.doneLabel, primary: $0.primary ?? false)
        },
        onClose: props.close == true ? {} : nil)
    case .select: SelectState(props: props)
    case .dropdownMenu: DropdownMenuState(props: props)
    case .messageActions:
      StylebaseMessageActions(
        text: props.text,
        actions: props.actions.map { keys in
          keys.compactMap { key in StylebaseMessageActions.Action.allCases.first { "\($0)" == key } }
        } ?? StylebaseMessageActions.Action.allCases,
        versions: props.versions ?? 1, defaultVersion: props.version, regenerating: props.regenerating ?? false)
    case .toolCallCard: ToolCallCardState(props: props)
    case .emailDraft:
      // The component's own defaults where a state leaves a prop out
      StylebaseEmailDraft(
        reference: props.reference ?? "SUB-1182", account: props.account ?? "Northwind Logistics",
        amount: props.amount ?? "$8,900", status: props.status ?? "Renews in 5 days", agent: props.agent ?? "Renewal agent",
        attachment: props.$attachment ? props.attachment : "Renewal-quote.pdf")
    case .smartRecommendation:
      StylebaseSmartRecommendation(
        title: props.title ?? "Smart recommendation",
        options: (props.options ?? []).map { .init(id: $0.value, label: $0.label, reason: $0.reason ?? "", signal: $0.signal ?? 0) },
        defaultOpen: props.defaultOpen ?? true)
    case .filterMenu: FilterMenuState(props: props)
    case .profileMenu:
      StylebaseProfileMenu(
        name: props.name ?? "", email: props.email ?? "",
        items: props.items.map { list in
          list.map { .init(id: $0.id ?? $0.label, $0.label, glyph: $0.icon.flatMap(StylebaseProfileMenu.Glyph.init(rawValue:)), badge: $0.badge) }
        } ?? StylebaseProfileMenu.Item.defaults,
        setup: props.setup.map { .init(done: $0.done, total: $0.total, next: $0.next) })
    case .dialog: DialogState(props: props)
    case .popover:
      StylebasePopoverCard(title: props.title, description: props.description, width: props.width.map { CGFloat($0) }) {
        Text(props.body ?? "")
      }
    case .combobox: ComboboxState(props: props)
    }
  }

  /// A live trigger above the states, for the items whose states are the open card alone
  @ViewBuilder var demo: some View {
    switch self {
    case .dialog: DialogDemo()
    case .popover: PopoverDemo()
    case .combobox: ComboboxDemo()
    default: EmptyView()
    }
  }
}

struct FilterMenuState: View {
  let props: Props
  @State private var selection: [String: Set<String>]

  init(props: Props) {
    self.props = props
    _selection = State(initialValue: (props.$value ?? [:]).mapValues(Set.init))
  }

  var body: some View {
    StylebaseFilterMenu(
      props.title ?? "Filters",
      groups: (props.groups ?? []).map {
        .init(id: $0.id, label: $0.label, options: $0.options.map { .init(id: $0.id, label: $0.label) }, chipPrefix: $0.chipPrefix)
      },
      selection: $selection, defaultOpen: props.$defaultOpen)
  }
}

/// The open card, as a phone's sheet shows it: the dialog, or the alert dialog with alert
struct DialogState: View {
  let props: Props

  var body: some View {
    if props.alert == true {
      StylebaseAlertDialog(
        props.title ?? "", description: props.description, confirmLabel: props.confirmLabel ?? "Confirm",
        cancelLabel: props.cancelLabel ?? "Cancel", danger: props.danger ?? false, onConfirm: {})
    } else {
      StylebaseDialog(props.title ?? "", description: props.description) {
        if let body = props.body { Text(body) }
      } footer: {
        if let actions = props.$actions {
          ForEach(actions, id: \.label) { action in
            Button(action.label) {}
              .buttonStyle(.stylebase(ButtonSpec.Variant(rawValue: action.variant ?? "primary") ?? .primary))
          }
        }
      }
    }
  }
}

/// Opens a dialog, a dialog that only its buttons close, and alert dialogs: one that confirms after a moment, one that
/// fails and stays open
struct DialogDemo: View {
  @State private var rename = false
  @State private var strict = false
  @State private var delete = false
  @State private var failing = false
  @State private var name = "Weekly digest"
  @State private var result = ""

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      SBDemoRow {
        Button("Rename agent") { rename = true }
          .buttonStyle(.stylebase(.secondary))
          .stylebaseDialog(isPresented: $rename, title: "Rename agent", description: "The new name shows everywhere the agent appears.") {
            StylebaseTextField("Name", text: $name)
          } footer: {
            Button("Cancel") { rename = false }.buttonStyle(.stylebase(.secondary))
            Button("Save") {
              result = "Saved \(name)"
              rename = false
            }
            .buttonStyle(.stylebase())
          }
        Button("What's new") { strict = true }
          .buttonStyle(.stylebase(.secondary))
          .stylebaseDialog(isPresented: $strict, title: "What's new", closeOnBackdrop: false) {
            Text("Agents can now run on a schedule. Pick a time on the agent's page and it posts its results when it's done.")
          } footer: {
            EmptyView()
          }
      }
      SBDemoRow {
        Button("Delete agent") { delete = true }
          .buttonStyle(.stylebase(.destructive))
          .stylebaseAlertDialog(
            isPresented: $delete, title: "Delete agent?", description: "Its runs and history are deleted too. This can't be undone.",
            confirmLabel: "Delete agent", danger: true, onCancel: { result = "Cancelled" }
          ) {
            try await Task.sleep(for: .seconds(1.2))
            result = "Deleted"
          }
        Button("Publish (fails)") { failing = true }
          .buttonStyle(.stylebase(.secondary))
          .stylebaseAlertDialog(
            isPresented: $failing, title: "Publish changes?", description: "Everyone in the workspace sees the new version.",
            confirmLabel: "Publish", cancelLabel: "Not now", onCancel: { result = "Not now" }
          ) {
            try await Task.sleep(for: .seconds(1))
            result = "Publish failed – still open"
            throw CancellationError()
          }
      }
      if !result.isEmpty { Text(result).font(.caption).foregroundStyle(.secondary) }
    }
  }
}

/// Opens a popover on each side
struct PopoverDemo: View {
  @State private var below = false
  @State private var above = false
  @State private var fit = false

  var body: some View {
    SBDemoRow {
      Button("Schedule") { below = true }
        .buttonStyle(.stylebase(.secondary))
        .stylebasePopover(isPresented: $below, title: "Schedule", description: "The digest runs on its own and posts when it's done.", width: 280) {
          Text("Every Monday at 9:00, in your time zone.")
        }
      Button("Cost") { above = true }
        .buttonStyle(.stylebase(.secondary))
        .stylebasePopover(isPresented: $above, side: .top, width: 240) {
          Text("A run costs what its model reads and writes. Longer weeks with more pull requests cost a little more.")
        }
      Button("Shared") { fit = true }
        .buttonStyle(.stylebase(.secondary))
        .stylebasePopover(isPresented: $fit, title: "Shared with 3 people") {
          Text("Anyone in Design can open it.")
        }
    }
  }
}

struct SBDemoRow<Content: View>: View {
  @ViewBuilder let content: Content
  var body: some View { HStack(spacing: 10) { content } }
}

/// A tool call: icon names a glyph; a running card started duration ms ago; args and result are the state file's JSON
/// as written, so the keys keep their order
struct ToolCallCardState: View {
  let props: Props
  @State private var startedAt: Date

  init(props: Props) {
    self.props = props
    _startedAt = State(initialValue: Date(timeIntervalSinceNow: -(props.duration ?? 0) / 1000))
  }

  var body: some View {
    let icon: Image? =
      switch props.icon {
      case "search": Image(systemName: "magnifyingglass")
      case "page": Image(systemName: "doc.text")
      case "deals": Image(systemName: "briefcase")
      default: nil
      }
    let status: StylebaseToolCallCard.Status =
      switch props.status {
      case "running": .running
      case "error": .error
      default: .success
      }
    StylebaseToolCallCard(
      name: props.name ?? "", summary: props.summary, icon: icon, status: status,
      args: props.args == nil ? nil : raw("args"), result: props.result == nil ? nil : raw("result"), error: props.error,
      startedAt: status == .running ? startedAt : nil, duration: status == .running ? nil : props.duration.map { $0 / 1000 },
      defaultOpen: props.open ?? false, onRetry: props.retry == true ? {} : nil)
  }

  /// The value of `key` in this state's line of the state file (one state per line), as written
  private func raw(_ key: String) -> String? {
    guard let url = Bundle.main.url(forResource: "tool-call-card.states", withExtension: "json", subdirectory: "specs"),
      let file = try? String(contentsOf: url, encoding: .utf8),
      let summary = props.summary,
      let line = file.split(separator: "\n").first(where: { $0.contains("\"summary\": \"\(summary)\"") }),
      let start = line.range(of: "\"\(key)\": ")?.upperBound
    else { return nil }
    var depth = 0
    var inString = false
    var escaped = false
    var end = start
    for i in line[start...].indices {
      let c = line[i]
      end = line.index(after: i)
      if inString {
        if escaped { escaped = false } else if c == "\\" { escaped = true } else if c == "\"" { inString = false }
        continue
      }
      if c == "\"" { inString = true } else if c == "{" || c == "[" { depth += 1 } else if c == "}" || c == "]" { depth -= 1 }
      if depth == 0 { break }
    }
    return String(line[start..<end])
  }
}

/// A state's closed field; tapping it opens the real sheet
struct ComboboxState: View {
  let props: Props
  @State private var value: String?
  @State private var values: [String]

  init(props: Props) {
    self.props = props
    _value = State(initialValue: props.value)
    _values = State(initialValue: props.values ?? [])
  }

  var body: some View {
    let options: [StylebaseCombobox.Option] = (props.options ?? []).map {
      .init(value: $0.value, label: $0.label, group: $0.group, disabled: $0.disabled ?? false)
    }
    Group {
      if props.multiple == true {
        StylebaseCombobox(
          props.label, selection: $values, options: options, placeholder: props.placeholder ?? "Add",
          hint: props.hint, error: props.error, optional: props.optional ?? false, accessibilityLabel: props.accessibilityLabel)
      } else {
        StylebaseCombobox(
          props.label, selection: $value, options: options, placeholder: props.placeholder ?? "Search…",
          hint: props.hint, error: props.error, optional: props.optional ?? false, clearable: props.clearable ?? false,
          accessibilityLabel: props.accessibilityLabel)
      }
    }
    .disabled(props.disabled ?? false)
  }
}

/// A longer list to search: one time zone, clearable, with headings and a disabled option, and several languages
struct ComboboxDemo: View {
  @State private var zone: String? = "lis"
  @State private var languages = ["en", "pt"]
  private let zones: [StylebaseCombobox.Option] = [
    .init(value: "lis", label: "Lisbon", group: "Europe"), .init(value: "par", label: "Paris", group: "Europe"),
    .init(value: "ber", label: "Berlin", group: "Europe"), .init(value: "zrh", label: "Zürich", group: "Europe"),
    .init(value: "nyc", label: "New York", group: "Americas"), .init(value: "mex", label: "Ciudad de México", group: "Americas"),
    .init(value: "sao", label: "São Paulo", group: "Americas"), .init(value: "bog", label: "Bogotá", group: "Americas", disabled: true),
    .init(value: "tyo", label: "Tokyo", group: "Asia Pacific"), .init(value: "sgp", label: "Singapore", group: "Asia Pacific"),
    .init(value: "syd", label: "Sydney", group: "Asia Pacific"), .init(value: "akl", label: "Auckland", group: "Asia Pacific"),
  ]
  private let languageOptions: [StylebaseCombobox.Option] = [
    .init(value: "en", label: "English"), .init(value: "pt", label: "Português"), .init(value: "es", label: "Español"),
    .init(value: "fr", label: "Français"), .init(value: "de", label: "Deutsch"), .init(value: "ja", label: "日本語"),
    .init(value: "id", label: "Bahasa Indonesia"),
  ]

  var body: some View {
    VStack(alignment: .leading, spacing: 16) {
      StylebaseCombobox(
        "Time zone", selection: $zone, options: zones, placeholder: "Search cities", hint: "Bogotá is unavailable.",
        clearable: true, emptyText: "No cities match")
      StylebaseCombobox("Languages", selection: $languages, options: languageOptions)
    }
  }
}

struct SelectState: View {
  let props: Props
  @State private var selection: String?

  init(props: Props) {
    self.props = props
    _selection = State(initialValue: props.value)
  }

  var body: some View {
    StylebaseSelect(
      props.label, selection: $selection,
      options: (props.options ?? []).map { .init(value: $0.value, label: $0.label, description: $0.description, disabled: $0.disabled ?? false) },
      hint: props.hint, error: props.error, optional: props.optional ?? false,
      size: props.size.flatMap(SelectSpec.Size.init(rawValue:)) ?? .md, accessibilityLabel: props.accessibilityLabel
    )
    .disabled(props.disabled ?? false)
  }
}

/// A trigger that opens the state's items in the system menu; picking a choice moves the check to it
struct DropdownMenuState: View {
  let props: Props
  @State private var checked: String?
  @State private var picked: String?

  init(props: Props) {
    self.props = props
    _checked = State(initialValue: props.items?.first { $0.checked == true }?.label)
  }

  var body: some View {
    HStack(spacing: 12) {
      StylebaseDropdownMenu(items: items(props.items ?? []), title: props.title) {
        Label(props.title ?? "Actions", systemImage: "ellipsis")
      }
      if let picked {
        Text(picked).sbText(.footnote).foregroundStyle(.secondary)
      }
    }
  }

  private func items(_ list: [Props.MenuItemProp]) -> [StylebaseDropdownMenu<Label<Text, Image>>.Item] {
    if list.isEmpty, let empty = props.empty { return [.init(empty, disabled: true)] }
    return list.map { item in
      .init(
        item.label, description: item.description, icon: item.icon.map { Image(systemName: Self.symbol($0)) },
        checked: item.checked == nil ? nil : checked == item.label, danger: item.danger ?? false,
        divider: item.divider ?? false, disabled: item.disabled ?? false, submenu: items(item.submenu ?? [])
      ) {
        if item.checked != nil { checked = item.label }
        picked = item.label
      }
    }
  }

  /// The shared icon names, as SF Symbols
  private static func symbol(_ name: String) -> String {
    switch name {
    case "copy": "doc.on.doc"
    case "share": "square.and.arrow.up"
    case "external": "arrow.up.right.square"
    case "archive": "archivebox"
    default: name
    }
  }
}

struct ButtonState: View {
  let props: Props
  @State private var loading: Bool

  init(props: Props) {
    self.props = props
    _loading = State(initialValue: props.loading ?? false)
  }

  var body: some View {
    let variant = ButtonSpec.Variant(rawValue: props.variant ?? "primary") ?? .primary
    let size = ButtonSpec.Size(rawValue: props.size ?? "md") ?? .md
    let title = props.label ?? props.accessibilityLabel ?? ""
    // A tap shows the loading state for a moment, so the spinner and sweep can be seen
    let action = {
      loading = true
      Task {
        try? await Task.sleep(for: .seconds(1.5))
        loading = props.loading ?? false
      }
    }
    Group {
      switch props.icon {
      case .some(let icon): Button(action: action) { Label(title, systemImage: icon) }
      case nil: Button(title, action: action)
      }
    }
    .buttonStyle(.stylebase(variant, size: size, loading: loading, iconOnly: props.label == nil))
    .disabled(props.disabled ?? false)
  }
}

struct TextFieldState: View {
  let props: Props
  @State private var text: String

  init(props: Props) {
    self.props = props
    _text = State(initialValue: props.value ?? "")
  }

  var body: some View {
    StylebaseTextField(
      props.label ?? "", text: $text, prompt: props.placeholder, hint: props.hint, error: props.error,
      size: TextFieldSpec.Size(rawValue: props.size ?? "md") ?? .md, optional: props.optional ?? false,
      maxLength: props.counter == true ? props.maxLength : nil
    )
    .disabled(props.disabled ?? false)
  }
}

struct SwitchState: View {
  let props: Props
  @State private var isOn: Bool

  init(props: Props) {
    self.props = props
    _isOn = State(initialValue: props.checked ?? false)
  }

  var body: some View {
    StylebaseSwitch(
      props.label ?? "", description: props.description, isOn: $isOn,
      size: SwitchSpec.Size(rawValue: props.size ?? "md") ?? .md,
      placement: SwitchSpec.Placement(rawValue: props.placement ?? "start") ?? .start
    )
    .disabled(props.disabled ?? false)
  }
}

struct IconButtonState: View {
  let props: Props
  @State private var pressed: Bool

  init(props: Props) {
    self.props = props
    _pressed = State(initialValue: props.pressed ?? false)
  }

  var body: some View {
    StylebaseIconButton(
      props.label ?? "", systemImage: props.icon ?? "ellipsis",
      variant: IconButtonSpec.Variant(rawValue: props.variant ?? "ghost") ?? .ghost,
      size: IconButtonSpec.Size(rawValue: props.size ?? "md") ?? .md,
      isPressed: props.pressed == nil ? nil : $pressed
    )
    .disabled(props.disabled ?? false)
  }
}

struct CheckboxState: View {
  let props: Props
  @State private var isOn: Bool

  init(props: Props) {
    self.props = props
    _isOn = State(initialValue: props.checked ?? false)
  }

  var body: some View {
    StylebaseCheckbox(
      props.label ?? "", description: props.description, isOn: $isOn, indeterminate: props.indeterminate ?? false,
      error: props.error, variant: CheckboxSpec.Variant(rawValue: props.variant ?? "plain") ?? .plain
    )
    .disabled(props.disabled ?? false)
  }
}

struct BadgeState: View {
  let props: Props

  var body: some View {
    let tone = BadgeSpec.Tone(rawValue: props.tone ?? "neutral") ?? .neutral
    let size = BadgeSpec.Size(rawValue: props.size ?? "sm") ?? .sm
    if let count = props.count {
      StylebaseBadge(count: count, max: props.max ?? 99, tone: tone, size: size)
    } else {
      StylebaseBadge(props.label ?? "", tone: tone, size: size, dot: props.dot ?? false, live: props.live ?? false, systemImage: props.icon)
    }
  }
}

struct AvatarState: View {
  let props: Props

  var body: some View {
    let size = props.size.flatMap(Int.init).flatMap(AvatarSpec.Size.init(rawValue:)) ?? .size32
    let shape = props.shape.flatMap(AvatarSpec.Shape.init(rawValue:))
    let status = props.status.flatMap(AvatarSpec.Status.init(rawValue:))
    if let names = props.names {
      StylebaseAvatarGroup(names.map { StylebaseAvatar($0) }, size: size, max: props.max ?? 4, total: props.total)
    } else if props.kind == "agent" {
      StylebaseAvatar(agent: props.seed ?? "agent", name: props.label, size: size, shape: shape, status: status)
    } else {
      StylebaseAvatar(props.label, size: size, shape: shape, status: status, seed: props.seed)
    }
  }
}

struct TextAreaState: View {
  let props: Props
  @State private var text: String

  init(props: Props) {
    self.props = props
    _text = State(initialValue: props.value ?? "")
  }

  var body: some View {
    StylebaseTextArea(
      props.label ?? "", text: $text, prompt: props.placeholder, hint: props.hint, error: props.error,
      optional: props.optional ?? false, maxLength: props.counter == true ? props.maxLength : nil,
      minRows: props.minRows ?? 3, expandable: props.expandable ?? false
    )
    .disabled(props.disabled ?? false)
  }
}

struct SegmentedControlState: View {
  let props: Props
  @State private var selection: String

  init(props: Props) {
    self.props = props
    _selection = State(initialValue: props.value ?? props.options?.first?.label ?? "")
  }

  var body: some View {
    let options = (props.options ?? []).map(\.label).enumerated().map { i, label in
      StylebaseSegmentedControl<String>.Option(
        label, value: label, count: props.counts?[safe: i] ?? nil, badge: props.badges?[safe: i] ?? nil)
    }
    StylebaseSegmentedControl(
      "Options", selection: $selection, options: options,
      variant: SegmentedControlSpec.Variant(rawValue: props.variant ?? "buttons") ?? .buttons,
      size: SegmentedControlSpec.Size(rawValue: props.size ?? "md") ?? .md
    )
    .disabled(props.disabled ?? false)
  }
}

extension Array {
  subscript(safe i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

struct NumberTickerState: View {
  let props: Props

  var body: some View {
    let style = props.text.flatMap(SBText.init(rawValue:)) ?? .body
    let value = props.number ?? .nan
    switch props.format {
    case "currency":
      StylebaseNumberTicker(value, format: .currency(code: props.currency ?? "USD").locale(Locale(identifier: "en_US")), style: style)
    case "percent":
      StylebaseNumberTicker(value, format: .percent.precision(.fractionLength(0...2)).locale(Locale(identifier: "en_US")), style: style)
    default:
      StylebaseNumberTicker(value, format: .number.locale(Locale(identifier: "en_US")), style: style)
    }
  }
}

struct OtpInputState: View {
  let props: Props
  @State private var code: String

  init(props: Props) {
    self.props = props
    _code = State(initialValue: props.value ?? "")
  }

  var body: some View {
    StylebaseOtpInput(
      code: $code, length: props.length ?? 6, separator: props.separator ?? false, numeric: props.numeric ?? true,
      status: props.status.flatMap(OtpInputSpec.Status.init(rawValue:)) ?? .idle, errorMessage: props.errorMessage,
      onResend: props.resend == true ? {} : nil
    )
    .disabled(props.disabled ?? false)
  }
}

struct TagInputState: View {
  let props: Props
  @State private var tags: [String]

  init(props: Props) {
    self.props = props
    _tags = State(initialValue: props.tags ?? [])
  }

  var body: some View {
    StylebaseTagInput(
      props.label ?? "", tags: $tags, placeholder: props.placeholder ?? "Add…", hint: props.hint, error: props.error,
      optional: props.optional ?? false, max: props.max, avatar: props.avatar ?? false
    )
    .disabled(props.disabled ?? false)
  }
}

struct EmptyStateState: View {
  let props: Props

  var body: some View {
    StylebaseEmptyState(
      props.title ?? "", text: props.text, icon: props.$icon ? .none : .file, bare: props.bare ?? false
    ) {
      ForEach(props.actions ?? [], id: \.self) { action in
        Button(action) {}.buttonStyle(.stylebase(.secondary, size: .sm))
      }
    }
  }
}

struct ThinkingLoaderState: View {
  let props: Props
  @State private var done: Bool

  init(props: Props) {
    self.props = props
    _done = State(initialValue: props.done ?? false)
  }

  var body: some View {
    let phases = props.phases ?? StylebaseThinkingLoader.defaultPhases
    let size = props.size.flatMap(ThinkingLoaderSpec.Size.init(rawValue:)) ?? .md
    let variant = props.variant.flatMap(ThinkingLoaderSpec.Variant.init(rawValue:)) ?? .pill
    // A tap toggles done, so the check and the label roll can be seen
    Group {
      if let doneLabel = props.doneLabel {
        StylebaseThinkingLoader(phases: phases, phase: props.phase, done: done, doneLabel: doneLabel, size: size, variant: variant)
      } else {
        StylebaseThinkingLoader(phases: phases, phase: props.phase, done: done, size: size, variant: variant)
      }
    }
    .onTapGesture { done.toggle() }
  }
}

struct CommentThreadState: View {
  let props: Props

  var body: some View {
    let author = { (a: Props.ThreadAuthor) in StylebaseCommentThread.Author(name: a.name, assistant: a.assistant ?? false) }
    let assistant = props.assistant.map(author)
    let now = Date()
    StylebaseCommentThread(
      title: props.title ?? "Comment",
      messages: (props.messages ?? []).map {
        .init(
          id: $0.id, author: author($0.author), createdAt: now.addingTimeInterval(-$0.minutesAgo * 60), text: $0.text,
          status: $0.status, details: $0.details ?? [])
      },
      currentUser: props.currentUser.map(author) ?? .init(name: "You"),
      assistant: assistant,
      // With an assistant, a reply gets an answer after a moment, so the thinking state can be seen
      onReply: assistant.map { assistant in
        { _ in
          try? await Task.sleep(for: .seconds(1.6))
          return .init(id: UUID().uuidString, author: assistant, createdAt: Date(), text: "", status: "Done", details: ["Read the comment", "Made the change"])
        }
      },
      onClose: props.close == true ? {} : nil
    )
  }
}
