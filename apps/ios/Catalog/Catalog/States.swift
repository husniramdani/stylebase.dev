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
  var variant, size, label, icon, accessibilityLabel, placeholder, value, hint, error, description, placement: String?
  var loading, disabled, counter, optional, checked: Bool?
  var maxLength: Int?
}

enum Component: String, CaseIterable, Identifiable {
  case button, textField = "text-field", `switch`
  var id: String { rawValue }

  var title: String {
    switch self {
    case .button: "Button"
    case .textField: "Text Field"
    case .switch: "Switch"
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
    case .textField: TextFieldState(props: props)
    case .switch: SwitchState(props: props)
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
