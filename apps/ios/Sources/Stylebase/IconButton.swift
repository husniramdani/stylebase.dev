import SwiftUI

/*
 * Icon Button – a square button that is only an icon: a quiet ghost, a white tool with a hairline shadow, or a dark
 * chip. Its label is the VoiceOver name. Given `isPressed`, it is a toggle that stays pressed while on.
 *
 *   StylebaseIconButton("More actions", systemImage: "ellipsis") { showMenu() }
 *   StylebaseIconButton("Bold", systemImage: "bold", variant: .secondary, isPressed: $bold)
 *
 * It keeps the web's 28 or 24pt square; the touch area grows to 44pt around it. Sizes, colors and motion come from
 * IconButtonSpec, generated from the React file.
 */

public struct StylebaseIconButton: View {
  let label: String
  let icon: Image
  var variant: IconButtonSpec.Variant
  var size: IconButtonSpec.Size
  var isPressed: Binding<Bool>?
  let action: () -> Void

  public init(
    _ label: String, systemImage: String, variant: IconButtonSpec.Variant = .ghost, size: IconButtonSpec.Size = .md,
    isPressed: Binding<Bool>? = nil, action: @escaping () -> Void = {}
  ) {
    self.init(label, image: Image(systemName: systemImage), variant: variant, size: size, isPressed: isPressed, action: action)
  }

  public init(
    _ label: String, image: Image, variant: IconButtonSpec.Variant = .ghost, size: IconButtonSpec.Size = .md,
    isPressed: Binding<Bool>? = nil, action: @escaping () -> Void = {}
  ) {
    self.label = label
    self.icon = image
    self.variant = variant
    self.size = size
    self.isPressed = isPressed
    self.action = action
  }

  public var body: some View {
    let on = isPressed?.wrappedValue ?? false
    Button {
      isPressed?.wrappedValue.toggle()
      action()
    } label: {
      icon.accessibilityLabel(label)
    }
    .buttonStyle(Look(variant: variant, size: size, on: on))
    .accessibilityAddTraits(isPressed == nil ? [] : on ? [.isToggle, .isSelected] : .isToggle)
    // The icon doesn't grow with Dynamic Type, so a long press shows it large, as system bar buttons do
    .accessibilityShowsLargeContentViewer { icon; Text(label) }
  }

  private struct Look: ButtonStyle {
    let variant: IconButtonSpec.Variant
    let size: IconButtonSpec.Size
    let on: Bool

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
      let m = IconButtonSpec.metrics(size, shape: theme.shape)
      let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
      // On touch there is no hover, so a press shows the web's hover look
      let pressed = configuration.isPressed && isEnabled
      let extra = max(0, (SBMotion.hitTarget - m.side) / 2)

      configuration.label
        .font(.system(size: m.icon * 0.82, weight: .medium))
        .frame(width: m.icon, height: m.icon)
        .foregroundStyle(ink(pressed: pressed))
        .frame(width: m.side, height: m.side)
        .background(fill(pressed: pressed), in: shape)
        .overlay {
          // Pressed secondary sinks into a gray fill with only the hairline left
          if variant == .secondary && on { shape.strokeBorder(IconButtonSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
        }
        .sbShadow(variant == .secondary && !on ? (pressed ? IconButtonSpec.shadowHover(theme) : IconButtonSpec.shadow(theme)).resolve(scheme) : [], in: shape)
        .scaleEffect(pressed ? 0.94 : 1)
        .compositingGroup()
        .opacity(isEnabled ? 1 : 0.4)
        .animation(reduceMotion ? nil : IconButtonSpec.ease(0.16), value: pressed)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: on)
        // The touch area: 44 × 44 around the square, without changing the layout
        .padding(extra)
        .contentShape(Rectangle())
        .padding(-extra)
    }

    private func ink(pressed: Bool) -> Color {
      switch variant {
      case .primary: IconButtonSpec.onSolid(theme).resolve(scheme)
      case .ghost, .secondary: (on || pressed ? IconButtonSpec.ink(theme) : IconButtonSpec.icon(theme)).resolve(scheme)
      }
    }

    private func fill(pressed: Bool) -> Color {
      switch variant {
      case .ghost: on ? IconButtonSpec.pressed(theme).resolve(scheme) : pressed ? IconButtonSpec.wash(theme).resolve(scheme) : .clear
      case .secondary: (on ? IconButtonSpec.pressed(theme) : IconButtonSpec.surface(theme)).resolve(scheme)
      case .primary: (pressed ? IconButtonSpec.solidHover(theme) : IconButtonSpec.solid(theme)).resolve(scheme)
      }
    }
  }
}
