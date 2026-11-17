import SwiftUI

/*
 * Switch – the Stylebase look on a system Toggle: VoiceOver reads it as a switch with its label, and the whole row
 * toggles.
 *
 *   StylebaseSwitch("Weekly digest", description: "A summary every Monday", isOn: $digest)
 *   Toggle("Dark mode", isOn: $dark).toggleStyle(.stylebase(placement: .end))
 *
 * Sizes, colors and motion come from SwitchSpec, generated from the React file.
 */

public struct StylebaseToggleStyle: ToggleStyle {
  public var size: SwitchSpec.Size
  /// start: the switch before the text · end: after it, across the row – the settings look
  public var placement: SwitchSpec.Placement

  public init(size: SwitchSpec.Size = .md, placement: SwitchSpec.Placement = .start) {
    self.size = size
    self.placement = placement
  }

  public func makeBody(configuration: Configuration) -> some View {
    Row(configuration: configuration, size: size, placement: placement)
  }

  private struct Row: View {
    let configuration: Configuration
    let size: SwitchSpec.Size
    let placement: SwitchSpec.Placement

    var body: some View {
      // A plain Button gives the pressed state and leaves scrolling alone; VoiceOver sees a switch
      Button { configuration.isOn.toggle() } label: { EmptyView() }
        .buttonStyle(Look(toggle: configuration, size: size, placement: placement))
        .accessibilityRepresentation { Toggle(isOn: configuration.$isOn) { configuration.label } }
    }
  }

  private struct Look: ButtonStyle {
    let toggle: ToggleStyleConfiguration
    let size: SwitchSpec.Size
    let placement: SwitchSpec.Placement

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Grows the first line's height with Dynamic Type, as the label's own line height grows
    @ScaledMetric(relativeTo: .subheadline) private var lineScale: CGFloat = 1

    func makeBody(configuration: Configuration) -> some View {
      let m = SwitchSpec.metrics(size, shape: theme.shape)
      let pressed = configuration.isPressed && isEnabled
      HStack(alignment: .top, spacing: placement == .end ? 16 : 10) {
        if placement == .start { track(m, pressed: pressed) }
        toggle.label
          .sbText(m.text)
          .foregroundStyle(SwitchSpec.ink(theme).resolve(scheme))
          .multilineTextAlignment(.leading)
          .frame(maxWidth: placement == .end ? .infinity : nil, alignment: .leading)
        if placement == .end { track(m, pressed: pressed) }
      }
      .compositingGroup()
      .opacity(isEnabled ? 1 : 0.5)
      .contentShape(Rectangle())
      .animation(reduceMotion ? nil : SwitchSpec.ease(0.26), value: toggle.isOn)
      .animation(reduceMotion ? nil : SwitchSpec.ease(0.16), value: pressed)
    }

    /// The track and thumb; the thumb stretches toward where it's going while pressed
    private func track(_ m: SwitchSpec.Metrics, pressed: Bool) -> some View {
      let on = toggle.isOn
      let thumb = m.trackHeight - 4
      return ZStack(alignment: on ? .trailing : .leading) {
        Capsule().fill((on ? SwitchSpec.on(theme) : SwitchSpec.off(theme)).resolve(scheme))
        Capsule()
          .fill(on && scheme == .dark ? Color(red: 22 / 255, green: 22 / 255, blue: 24 / 255) : SwitchSpec.thumb(theme).resolve(scheme))
          .frame(width: thumb + (pressed ? 5 : 0), height: thumb)
          .sbShadow(on && scheme == .dark ? [] : SwitchSpec.thumbShadow(theme).resolve(scheme), in: Capsule())
          .padding(2)
      }
      .frame(width: m.trackWidth, height: m.trackHeight)
      // Centered on the label's first line, as the web's control box is max(track, line height) tall
      .frame(height: max(m.trackHeight, m.text.lineHeight * lineScale))
      .sbHitTarget(height: m.trackHeight)
    }
  }
}

extension ToggleStyle where Self == StylebaseToggleStyle {
  /// The Stylebase switch
  public static func stylebase(size: SwitchSpec.Size = .md, placement: SwitchSpec.Placement = .start) -> StylebaseToggleStyle {
    StylebaseToggleStyle(size: size, placement: placement)
  }
}

/// A Stylebase switch with a label and an optional quieter line under it
public struct StylebaseSwitch: View {
  let title: String
  var description: String?
  @Binding var isOn: Bool
  var size: SwitchSpec.Size
  var placement: SwitchSpec.Placement

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  public init(
    _ title: String, description: String? = nil, isOn: Binding<Bool>, size: SwitchSpec.Size = .md,
    placement: SwitchSpec.Placement = .start
  ) {
    self.title = title
    self.description = description
    self._isOn = isOn
    self.size = size
    self.placement = placement
  }

  public var body: some View {
    Toggle(isOn: $isOn) {
      VStack(alignment: .leading, spacing: 0) {
        Text(title)
        if let description {
          Text(description)
            .sbText(.caption)
            .foregroundStyle(SwitchSpec.subtle(theme).resolve(scheme))
        }
      }
    }
    .toggleStyle(.stylebase(size: size, placement: placement))
  }
}
