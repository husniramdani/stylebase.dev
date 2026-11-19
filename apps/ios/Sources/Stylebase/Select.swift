import SwiftUI

/*
 * Select – pick one option from a list: a field in the Text Field's look (a label above, "Optional" beside it, a hint
 * or the error under it with a red edge, a chevron) that opens the system menu.
 *
 *   StylebaseSelect("Role", selection: $role, options: [
 *     .init(value: "viewer", label: "Viewer", description: "Can see everything, change nothing"),
 *     .init(value: "editor", label: "Editor"),
 *   ], hint: "You can change this later.")
 *
 * The open list is the system Menu, as iPhone users expect: its placement, haptics, dismissal and VoiceOver come from
 * iOS. Each option shows its description as the subtitle, the chosen one a check; disabled ones can't be picked.
 * Disabled comes from .disabled(). Sizes and colors come from SelectSpec, generated from the React file.
 */

public struct StylebaseSelect: View {
  /// One choice: a label, an optional quieter line under it and an icon; a disabled one shows but can't be picked
  public struct Option: Identifiable {
    public var value: String
    public var label: String
    public var description: String?
    public var icon: Image?
    public var disabled: Bool
    public var id: String { value }

    public init(value: String, label: String, description: String? = nil, icon: Image? = nil, disabled: Bool = false) {
      self.value = value
      self.label = label
      self.description = description
      self.icon = icon
      self.disabled = disabled
    }
  }

  let label: String?
  @Binding var selection: String?
  let options: [Option]
  let placeholder: String
  let hint: String?
  /// Marks the field invalid and shows this under it, in place of the hint
  let error: String?
  /// "Optional" next to the label
  let optional: Bool
  let size: SelectSpec.Size
  /// Names the field when there is no label
  let accessibilityLabel: String?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  /// The icons grow with Dynamic Type, like the text next to them
  @ScaledMetric(relativeTo: .callout) private var scale: CGFloat = 1

  public init(
    _ label: String? = nil, selection: Binding<String?>, options: [Option], placeholder: String = "Choose…",
    hint: String? = nil, error: String? = nil, optional: Bool = false, size: SelectSpec.Size = .md,
    accessibilityLabel: String? = nil
  ) {
    self.label = label
    self._selection = selection
    self.options = options
    self.placeholder = placeholder
    self.hint = hint
    self.error = error
    self.optional = optional
    self.size = size
    self.accessibilityLabel = accessibilityLabel
  }

  public var body: some View {
    let chosen = options.first { $0.value == selection }
    let message = error ?? hint
    VStack(alignment: .leading, spacing: 6) {
      if let label {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
          Text(label)
            .sbText(.footnote, .medium)
            .foregroundStyle(SelectSpec.title(theme).resolve(scheme))
          if optional {
            Text("Optional")
              .sbText(.caption)
              .foregroundStyle(SelectSpec.subtle(theme).resolve(scheme))
          }
        }
        // The field says its label; this is only what you see
        .accessibilityHidden(true)
      }

      Menu {
        ForEach(options) { option in
          // A toggle shows the system check on the chosen one; picking it again keeps it chosen
          Toggle(isOn: Binding(get: { selection == option.value }, set: { _ in selection = option.value })) {
            // The subtitle follows the label: a second Text inside a Label's title isn't shown by the menu
            if let icon = option.icon {
              SwiftUI.Label { Text(option.label) } icon: { icon }
            } else {
              Text(option.label)
            }
            if let description = option.description { Text(description) }
          }
          .disabled(option.disabled)
        }
      } label: {
        field(chosen)
      }
      // The field draws itself: no accent tint or highlight from the system button around it
      .menuStyle(.button)
      .buttonStyle(.plain)
      .accessibilityLabel(accessibilityLabel ?? label ?? placeholder)
      .accessibilityValue(chosen?.label ?? placeholder)
      .accessibilityHint(message ?? "")

      if let message {
        Text(message)
          .sbText(.caption)
          .foregroundStyle((error != nil ? SelectSpec.danger(theme) : SelectSpec.subtle(theme)).resolve(scheme))
          .fixedSize(horizontal: false, vertical: true)
          .id(message)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -3)))
          // Read with the field instead
          .accessibilityHidden(true)
      }
    }
    .animation(reduceMotion ? nil : SelectSpec.ease(0.26), value: message)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.55)
  }

  /// The closed field: the chosen option or the placeholder, and a chevron
  private func field(_ chosen: Option?) -> some View {
    let m = SelectSpec.metrics(size, shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let icon = SelectSpec.icon(theme).resolve(scheme)
    return HStack(spacing: 8) {
      if let image = chosen?.icon {
        image
          .resizable()
          .scaledToFit()
          .foregroundStyle(icon)
          .frame(width: 16 * scale, height: 16 * scale)
      }
      Text(chosen?.label ?? placeholder)
        .sbText(m.text)
        .lineLimit(1)
        .foregroundStyle((chosen != nil ? SelectSpec.ink(theme) : SelectSpec.faint(theme)).resolve(scheme))
        .frame(maxWidth: .infinity, alignment: .leading)
      Chevron()
        .stroke(icon, style: StrokeStyle(lineWidth: 1.8 * 14 / 24 * scale, lineCap: .round, lineJoin: .round))
        .frame(width: 14 * scale, height: 14 * scale)
        .frame(width: 16 * scale, height: 16 * scale)
    }
    .padding(.leading, m.paddingX)
    .padding(.trailing, m.paddingX - 2)
    .frame(maxWidth: .infinity, minHeight: m.height)
    .background((isEnabled ? SelectSpec.surface(theme) : SelectSpec.readonly(theme)).resolve(scheme), in: shape)
    .sbShadow(edge, in: shape)
    .contentShape(shape)
    .sbHitTarget(height: m.height)
  }

  /// The hairline edge; red while invalid, faint while disabled
  private var edge: [SBShadow] {
    if !isEnabled { return [SBShadow(x: 0, y: 0, blur: 0, spread: 0.5, color: rgba(0, 0, 0, 0.06))] }
    if error != nil {
      let red = scheme == .dark ? SelectSpec.dangerEdge(theme).dark : SelectSpec.dangerEdge(theme).light
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 1, color: red), SBShadow(x: 0, y: 1, blur: 2, spread: 0, color: rgba(0, 0, 0, 0.05))]
    }
    return SelectSpec.shadow(theme).resolve(scheme)
  }

  /// The web's chevron, "m7 10 5 5 5-5" on a 24 grid, fitted to 14
  private struct Chevron: Shape {
    func path(in rect: CGRect) -> Path {
      let s = rect.width / 24
      var path = Path()
      path.move(to: CGPoint(x: rect.minX + 7 * s, y: rect.minY + 10 * s))
      path.addLine(to: CGPoint(x: rect.minX + 12 * s, y: rect.minY + 15 * s))
      path.addLine(to: CGPoint(x: rect.minX + 17 * s, y: rect.minY + 10 * s))
      return path
    }
  }
}
