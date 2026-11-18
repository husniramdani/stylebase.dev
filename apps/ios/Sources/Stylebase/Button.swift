import SwiftUI

/*
 * Button – the Stylebase look on a system Button, so VoiceOver, keyboard and Dynamic Type work as on any button.
 *
 *   Button("Save changes") { save() }
 *     .buttonStyle(.stylebase(.primary, loading: saving))
 *   Button { invite() } label: { Label("Add member", systemImage: "plus") }
 *     .buttonStyle(.stylebase(.secondary))
 *   Button { more() } label: { Label("More", systemImage: "ellipsis") }
 *     .buttonStyle(.stylebase(.ghost, iconOnly: true))   // VoiceOver reads the label's title
 *
 * Sizes, colors and motion come from ButtonSpec, generated from the React file.
 */

public struct StylebaseButtonStyle: PrimitiveButtonStyle {
  public var variant: ButtonSpec.Variant
  public var size: ButtonSpec.Size
  /// Shows a spinner in place of the icon and a light sweep over the label; taps do nothing while it's on
  public var loading: Bool
  /// Shows only the label's icon, in a square button
  public var iconOnly: Bool

  public init(_ variant: ButtonSpec.Variant = .primary, size: ButtonSpec.Size = .md, loading: Bool = false, iconOnly: Bool = false) {
    self.variant = variant
    self.size = size
    self.loading = loading
    self.iconOnly = iconOnly
  }

  public func makeBody(configuration: Configuration) -> some View {
    // A real Button inside keeps the pressed state and accessibility; loading only stops the action
    Button(role: configuration.role) {
      if !loading { configuration.trigger() }
    } label: {
      configuration.label
    }
    .buttonStyle(Look(variant: variant, size: size, loading: loading, iconOnly: iconOnly))
    .accessibilityValue(loading ? Text("Loading") : Text(""))
  }

  private struct Look: ButtonStyle {
    let variant: ButtonSpec.Variant
    let size: ButtonSpec.Size
    let loading: Bool
    let iconOnly: Bool

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
      let m = ButtonSpec.metrics(size, shape: theme.shape)
      let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
      let pressed = configuration.isPressed && !loading

      configuration.label
        .labelStyle(ButtonLabel(metrics: m, loading: loading, iconOnly: iconOnly, ink: ink, iconColor: iconColor, reduceMotion: reduceMotion))
        // A plain text label (Button("Save") { }) gets no label style, so it dims and sweeps here
        .overlayPreferenceValue(LabelStyled.self) { styled in
          if loading && !styled && !reduceMotion {
            Sweep().mask { configuration.label.foregroundStyle(.black) }
          }
        }
        .sbText(m.text, .medium)
        .foregroundStyle(loading ? ink.opacity(0.5) : ink)
        .multilineTextAlignment(.center)
        .padding(.horizontal, iconOnly ? 0 : m.paddingX)
        .frame(minWidth: iconOnly ? m.height : nil, minHeight: m.height)
        .background(fill(pressed: pressed), in: shape)
        .sbShadow(variant == .secondary ? ButtonSpec.shadow(theme).resolve(scheme) : [], in: shape)
        .scaleEffect(pressed ? 0.97 : 1)
        // Fades as one layer, so the shadows behind the fill don't show through
        .compositingGroup()
        .opacity(isEnabled ? 1 : 0.4)
        .animation(reduceMotion ? nil : ButtonSpec.ease(0.16), value: pressed)
        .animation(reduceMotion ? nil : SBMotion.easeMorph(SBMotion.morph), value: loading)
        .sbHitTarget(height: m.height)
    }

    private var ink: Color {
      switch variant {
      case .primary: ButtonSpec.onSolid(theme).resolve(scheme)
      case .secondary: ButtonSpec.title(theme).resolve(scheme)
      case .ghost: ButtonSpec.muted(theme).resolve(scheme)
      case .destructive: ButtonSpec.danger(theme).resolve(scheme)
      }
    }

    private var iconColor: Color {
      switch variant {
      case .secondary, .ghost: ButtonSpec.icon(theme).resolve(scheme)
      default: ink
      }
    }

    /// The fill; a press shows the web's hover color, the closest touch equivalent
    private func fill(pressed: Bool) -> Color {
      switch variant {
      case .primary: (pressed ? ButtonSpec.solidHover(theme) : ButtonSpec.solid(theme)).resolve(scheme)
      case .secondary: ButtonSpec.surface(theme).resolve(scheme)
      case .ghost: pressed ? ButtonSpec.wash(theme).resolve(scheme) : .clear
      case .destructive: (pressed ? ButtonSpec.dangerBgHover(theme) : ButtonSpec.dangerBg(theme)).resolve(scheme)
      }
    }
  }

  /// Icon and title side by side at the spec's spacing; the spinner takes the icon's place while loading
  private struct ButtonLabel: LabelStyle {
    let metrics: ButtonSpec.Metrics
    let loading: Bool
    let iconOnly: Bool
    let ink: Color
    let iconColor: Color
    let reduceMotion: Bool
    /// The icon grows with Dynamic Type, like the label next to it
    @ScaledMetric(relativeTo: .subheadline) private var scale: CGFloat = 1

    func makeBody(configuration: Configuration) -> some View {
      let icon = metrics.icon * scale
      return HStack(spacing: metrics.gap) {
        Group {
          if loading {
            Spinner(reduceMotion: reduceMotion)
          } else {
            configuration.icon.foregroundStyle(iconColor)
          }
        }
        .font(.system(size: icon * 0.82, weight: .medium))
        .frame(width: icon, height: icon)
        .transition(.opacity.combined(with: .scale(scale: 0.7)))
        if !iconOnly {
          configuration.title
            .opacity(loading ? 0.5 : 1)
            .overlay { if loading && !reduceMotion { Sweep().mask { configuration.title } } }
        }
      }
      // An icon sits closer to the edge than the text, so both look evenly spaced
      .padding(.leading, iconOnly ? 0 : -2)
      // Full ink again: this style dims the title itself, and the spinner stays solid
      .foregroundStyle(ink)
      .preference(key: LabelStyled.self, value: true)
    }
  }

  /// Set by ButtonLabel, so the button knows its label already shows the loading look
  private struct LabelStyled: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
  }

  /// The loading spinner: a faint ring with a turning arc
  private struct Spinner: View {
    let reduceMotion: Bool
    @State private var turning = false

    var body: some View {
      ZStack {
        Circle().stroke(lineWidth: 2).opacity(0.2)
        Circle().trim(from: 0, to: 0.25).stroke(style: StrokeStyle(lineWidth: 2, lineCap: .round))
          .rotationEffect(.degrees(turning ? 360 : 0))
      }
      .padding(2)
      .onAppear {
        guard !reduceMotion else { return }
        withAnimation(.linear(duration: 0.9).repeatForever(autoreverses: false)) { turning = true }
      }
    }
  }

  /// A light band that sweeps across the label while loading
  private struct Sweep: View {
    @State private var from = true

    var body: some View {
      GeometryReader { proxy in
        LinearGradient(colors: [.clear, .white.opacity(0.82), .clear], startPoint: .leading, endPoint: .trailing)
          .frame(width: proxy.size.width * 0.4)
          .offset(x: from ? -proxy.size.width * 0.4 : proxy.size.width)
      }
      .allowsHitTesting(false)
      .onAppear {
        withAnimation(.linear(duration: ButtonSpec.load * 1.6).repeatForever(autoreverses: false)) { from = false }
      }
    }
  }
}

extension PrimitiveButtonStyle where Self == StylebaseButtonStyle {
  /// The Stylebase button: primary, secondary, ghost or destructive
  public static func stylebase(
    _ variant: ButtonSpec.Variant = .primary, size: ButtonSpec.Size = .md, loading: Bool = false, iconOnly: Bool = false
  ) -> StylebaseButtonStyle {
    StylebaseButtonStyle(variant, size: size, loading: loading, iconOnly: iconOnly)
  }
}
