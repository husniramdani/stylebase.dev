import SwiftUI

/*
 * Text Field – a label, a field with a hairline edge that firms while editing, and a hint or error under it.
 *
 *   StylebaseTextField("Email", text: $email, prompt: "you@example.com", error: emailError)
 *     .textContentType(.emailAddress)
 *     .keyboardType(.emailAddress)
 *
 * The field is a system TextField, so keyboard, autofill and VoiceOver editing work as usual; its modifiers pass
 * through. Sizes, colors and motion come from TextFieldSpec, generated from the React file.
 */

public struct StylebaseTextField: View {
  let label: String
  @Binding var text: String
  var prompt: String?
  var hint: String?
  /// Marks the field invalid and shows this under it, in place of the hint
  var error: String?
  var size: TextFieldSpec.Size
  /// "Optional" next to the label
  var optional: Bool
  /// Shows "12/40" under the field and stops typing at the limit
  var maxLength: Int?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @FocusState private var focused: Bool
  @State private var nudge = 0

  public init(
    _ label: String, text: Binding<String>, prompt: String? = nil, hint: String? = nil, error: String? = nil,
    size: TextFieldSpec.Size = .md, optional: Bool = false, maxLength: Int? = nil
  ) {
    self.label = label
    self._text = text
    self.prompt = prompt
    self.hint = hint
    self.error = error
    self.size = size
    self.optional = optional
    self.maxLength = maxLength
  }

  public var body: some View {
    let m = TextFieldSpec.metrics(size, shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let invalid = error != nil

    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .firstTextBaseline, spacing: 6) {
        Text(label)
          .sbText(.footnote, .medium)
          .foregroundStyle(TextFieldSpec.title(theme).resolve(scheme))
        if optional {
          Text("Optional")
            .sbText(.caption)
            .foregroundStyle(TextFieldSpec.subtle(theme).resolve(scheme))
        }
      }
      .accessibilityHidden(true)

      TextField(
        label, text: $text,
        prompt: prompt.map { Text($0).foregroundStyle(TextFieldSpec.faint(theme).resolve(scheme)) }
      )
      // Plain on macOS too, where the default style draws its own bezel inside the Stylebase box
      .textFieldStyle(.plain)
      .focused($focused)
      .sbText(m.text)
      .foregroundStyle(TextFieldSpec.ink(theme).resolve(scheme))
      .tint(TextFieldSpec.focus(theme).resolve(scheme))
      .padding(.horizontal, m.paddingX)
      .frame(minHeight: m.height)
      .background(isEnabled ? TextFieldSpec.surface(theme).resolve(scheme) : TextFieldSpec.readonly(theme).resolve(scheme), in: shape)
      .sbShadow(edge(invalid: invalid), in: shape)
      .contentShape(shape)
      .onTapGesture { focused = true }
      .modifier(Nudge(phase: nudge))
      .animation(reduceMotion ? nil : TextFieldSpec.ease(0.32), value: nudge)
      .animation(reduceMotion ? nil : .easeOut(duration: SBMotion.fast), value: focused)
      .onChange(of: text) { _, value in
        if let maxLength, value.count > maxLength { text = String(value.prefix(maxLength)) }
      }
      .onChange(of: error) { old, new in
        if new != nil && old == nil { nudge += 1 }
      }
      .accessibilityHint(error ?? hint ?? "")

      if (error ?? hint) != nil || maxLength != nil {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
          if let message = error ?? hint {
            Text(message)
              .sbText(.caption)
              .foregroundStyle((invalid ? TextFieldSpec.danger(theme) : TextFieldSpec.subtle(theme)).resolve(scheme))
              .fixedSize(horizontal: false, vertical: true)
              .id(message)
              .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -3)))
              .accessibilityHidden(true)
          }
          if let maxLength {
            Spacer(minLength: 0)
            Text("\(text.count)/\(maxLength)")
              .sbText(.caption)
              .monospacedDigit()
              .foregroundStyle((text.count >= maxLength ? TextFieldSpec.muted(theme) : TextFieldSpec.faint(theme)).resolve(scheme))
              .accessibilityLabel("\(text.count) of \(maxLength) characters")
          }
        }
        .animation(reduceMotion ? nil : TextFieldSpec.ease(0.26), value: error ?? hint)
      }
    }
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.55)
  }

  /// The hairline edge, firmer while editing; red while invalid
  private func edge(invalid: Bool) -> [SBShadow] {
    let pick = { (color: SBColor) in scheme == .dark ? color.dark : color.light }
    if !isEnabled {
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 0.5, color: scheme == .dark ? rgba(255, 255, 255, 0.08) : rgba(0, 0, 0, 0.06))]
    }
    if invalid {
      let red = pick(focused ? TextFieldSpec.dangerEdgeFocus(theme) : TextFieldSpec.dangerEdge(theme))
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 1, color: red), SBShadow(x: 0, y: 1, blur: 2, spread: 0, color: rgba(0, 0, 0, 0.05))]
    }
    return (focused ? TextFieldSpec.shadowFocus(theme) : TextFieldSpec.shadow(theme)).resolve(scheme)
  }

  /// A small shake when an error appears
  private struct Nudge: GeometryEffect {
    var phase: Int
    var progress: Double
    init(phase: Int) {
      self.phase = phase
      self.progress = Double(phase)
    }
    var animatableData: Double {
      get { progress }
      set { progress = newValue }
    }
    func effectValue(size: CGSize) -> ProjectionTransform {
      let t = progress - progress.rounded(.down)
      // 0 → -3 at 30% → 2 at 65% → 0, as in the web keyframes
      let x: Double = t < 0.3 ? -3 * t / 0.3 : t < 0.65 ? -3 + 5 * (t - 0.3) / 0.35 : 2 * (1 - (t - 0.65) / 0.35)
      return ProjectionTransform(CGAffineTransform(translationX: progress == progress.rounded() ? 0 : x, y: 0))
    }
  }
}
