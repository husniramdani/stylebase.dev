import SwiftUI

/*
 * Checkbox – the Stylebase look on a system Toggle: a box that fills and draws its check, a label with a quieter
 * second line, a "some of them" dash, an error, and a card variant where the whole row is the target.
 *
 *   StylebaseCheckbox("Remember me", description: "For 30 days on this device", isOn: $remember)
 *   StylebaseCheckbox("Accept the terms", isOn: $accepted, error: accepted ? nil : "Accept the terms to continue")
 *   Toggle("Select all", isOn: $all).toggleStyle(.stylebaseCheckbox(indeterminate: some))
 *
 * VoiceOver reads the label, then checked, not checked or mixed, then the error. Sizes, colors and motion come from
 * CheckboxSpec, generated from the React file.
 */

public struct StylebaseCheckboxStyle: ToggleStyle {
  public var variant: CheckboxSpec.Variant
  /// "Some of them": a dash instead of the check, e.g. for Select all
  public var indeterminate: Bool
  /// Marks it invalid; VoiceOver reads it after the state
  public var error: String?

  public init(variant: CheckboxSpec.Variant = .plain, indeterminate: Bool = false, error: String? = nil) {
    self.variant = variant
    self.indeterminate = indeterminate
    self.error = error
  }

  public func makeBody(configuration: Configuration) -> some View {
    let state = indeterminate ? "Mixed" : configuration.isOn ? "Checked" : "Not checked"
    // A plain Button gives the pressed state and leaves scrolling alone
    Button { configuration.isOn.toggle() } label: { EmptyView() }
      .buttonStyle(Look(toggle: configuration, variant: variant, indeterminate: indeterminate, invalid: error != nil))
      .accessibilityValue([state, error].compactMap { $0 }.joined(separator: ", "))
  }

  private struct Look: ButtonStyle {
    let toggle: ToggleStyleConfiguration
    let variant: CheckboxSpec.Variant
    let indeterminate: Bool
    let invalid: Bool

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Grows the first line's height with Dynamic Type, as the label's own line height grows
    @ScaledMetric(relativeTo: .subheadline) private var lineScale: CGFloat = 1

    func makeBody(configuration: Configuration) -> some View {
      let m = CheckboxSpec.metrics(shape: theme.shape)
      let pressed = configuration.isPressed && isEnabled
      let card = variant == .card
      let shape = RoundedRectangle(cornerRadius: 8, style: .continuous)
      HStack(alignment: .top, spacing: 10) {
        box(m, pressed: pressed)
        toggle.label
          .sbText(m.text, card ? .medium : .regular)
          .foregroundStyle(CheckboxSpec.ink(theme).resolve(scheme))
          .multilineTextAlignment(.leading)
          .frame(maxWidth: .infinity, alignment: .leading)
      }
      .padding(.vertical, card ? 10 : 0)
      .padding(.horizontal, card ? 12 : 0)
      .background {
        // Card: checked, it takes a faint gray fill in place of the surface
        if card { shape.fill((toggle.isOn ? CheckboxSpec.cardWash(theme) : CheckboxSpec.surface(theme)).resolve(scheme)) }
      }
      .sbShadow(card ? cardShadow(pressed: pressed) : [], in: shape, hollow: true)
      .compositingGroup()
      .opacity(isEnabled ? 1 : 0.5)
      .contentShape(Rectangle())
      .animation(reduceMotion ? nil : CheckboxSpec.ease(0.26), value: toggle.isOn)
      .animation(reduceMotion ? nil : CheckboxSpec.ease(0.2), value: indeterminate)
      .animation(reduceMotion ? nil : CheckboxSpec.ease(0.16), value: pressed)
    }

    /// A press shows the web's hover shadow
    private func cardShadow(pressed: Bool) -> [SBShadow] {
      (pressed ? CheckboxSpec.cardShadowHover(theme) : toggle.isOn ? CheckboxSpec.cardShadowOn(theme) : CheckboxSpec.cardShadow(theme))
        .resolve(scheme)
    }

    /// The box, on the label's first line and centered on it
    private func box(_ m: CheckboxSpec.Metrics, pressed: Bool) -> some View {
      let filled = toggle.isOn || indeterminate
      let shape = RoundedRectangle(cornerRadius: m.boxRadius, style: .continuous)
      let stroke = StrokeStyle(lineWidth: 1.8 * m.mark / 16, lineCap: .round, lineJoin: .round)
      let onFill = CheckboxSpec.onFill(theme).resolve(scheme)
      return ZStack {
        shape.fill((filled ? CheckboxSpec.fill(theme) : CheckboxSpec.surface(theme)).resolve(scheme))
        // Fades with the fill, as the web's inset edge does, so the box never shows without both
        shape.strokeBorder((invalid ? CheckboxSpec.danger(theme) : CheckboxSpec.edge(theme)).resolve(scheme), lineWidth: 1)
          .opacity(filled ? 0 : 1)
        // The check draws itself; the dash grows from its start
        Tick().trim(from: 0, to: toggle.isOn && !indeterminate ? 1 : 0).stroke(onFill, style: stroke)
          .frame(width: m.mark, height: m.mark)
        Dash().trim(from: 0, to: indeterminate ? 1 : 0).stroke(onFill, style: stroke)
          .frame(width: m.mark, height: m.mark)
      }
      .frame(width: m.box, height: m.box)
      .sbShadow(filled ? [] : [SBShadow(x: 0, y: 1, blur: 1, spread: 0, color: rgba(0, 0, 0, 0.04))], in: shape)
      .scaleEffect(pressed ? 0.9 : 1)
      .frame(width: m.box, height: max(m.control, m.text.lineHeight * lineScale))
      .sbHitTarget(height: m.box)
    }
  }

  /// The check, on the web's 16 × 16 grid
  private struct Tick: Shape {
    func path(in rect: CGRect) -> Path {
      let s = rect.width / 16
      var path = Path()
      path.move(to: CGPoint(x: 4 * s, y: 8.5 * s))
      path.addLine(to: CGPoint(x: 6.75 * s, y: 11.25 * s))
      path.addLine(to: CGPoint(x: 12 * s, y: 5 * s))
      return path
    }
  }

  private struct Dash: Shape {
    func path(in rect: CGRect) -> Path {
      let s = rect.width / 16
      var path = Path()
      path.move(to: CGPoint(x: 4.5 * s, y: 8 * s))
      path.addLine(to: CGPoint(x: 11.5 * s, y: 8 * s))
      return path
    }
  }
}

extension ToggleStyle where Self == StylebaseCheckboxStyle {
  /// The Stylebase checkbox
  public static func stylebaseCheckbox(
    variant: CheckboxSpec.Variant = .plain, indeterminate: Bool = false, error: String? = nil
  ) -> StylebaseCheckboxStyle {
    StylebaseCheckboxStyle(variant: variant, indeterminate: indeterminate, error: error)
  }
}

/// A Stylebase checkbox with a label, an optional quieter line under it and an error under the row
public struct StylebaseCheckbox: View {
  let title: String
  var description: String?
  @Binding var isOn: Bool
  var indeterminate: Bool
  var error: String?
  var variant: CheckboxSpec.Variant

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  public init(
    _ title: String, description: String? = nil, isOn: Binding<Bool>, indeterminate: Bool = false, error: String? = nil,
    variant: CheckboxSpec.Variant = .plain
  ) {
    self.title = title
    self.description = description
    self._isOn = isOn
    self.indeterminate = indeterminate
    self.error = error
    self.variant = variant
  }

  public var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Toggle(isOn: $isOn) {
        VStack(alignment: .leading, spacing: 0) {
          Text(title)
          if let description {
            Text(description)
              .sbText(.caption)
              .foregroundStyle(CheckboxSpec.subtle(theme).resolve(scheme))
          }
        }
      }
      .toggleStyle(.stylebaseCheckbox(variant: variant, indeterminate: indeterminate, error: error))
      if let error {
        Text(error)
          .sbText(.caption)
          .foregroundStyle(CheckboxSpec.danger(theme).resolve(scheme))
          .padding(.leading, variant == .card ? 2 : 26)
          // Read with the checkbox's value instead
          .accessibilityHidden(true)
          .transition(.opacity.combined(with: .offset(y: -3)))
      }
    }
  }
}
