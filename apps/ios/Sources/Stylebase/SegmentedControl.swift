import SwiftUI

/*
 * Segmented Control – switch between two to six options: "buttons" (separate quiet chips, the active one filled light
 * gray), "tray" (a light-gray track with a white raised pill) or "underline" (text tabs with a sliding line). The
 * indicator slides to the picked option; an option can carry a count or a small tinted badge.
 *
 *   StylebaseSegmentedControl("Range", selection: $range, options: [
 *     .init("Day", value: Range.day), .init("Week", value: .week), .init("Month", value: .month),
 *   ])
 *
 * VoiceOver reads each option as a button, the picked one selected. If it doesn't fit, it scrolls sideways. Sizes,
 * colors and motion come from SegmentedControlSpec, generated from the React file.
 */

public struct StylebaseSegmentedControl<Value: Hashable>: View {
  public struct Option: Identifiable {
    public var value: Value
    public var label: String
    /// A small gray number after the label, e.g. unread items
    public var count: Int?
    /// A small tinted tag after the label, e.g. "Save 20%"
    public var badge: String?
    public var disabled: Bool
    public var id: Value { value }

    public init(_ label: String, value: Value, count: Int? = nil, badge: String? = nil, disabled: Bool = false) {
      self.label = label
      self.value = value
      self.count = count
      self.badge = badge
      self.disabled = disabled
    }
  }

  let label: String
  @Binding var selection: Value
  let options: [Option]
  var variant: SegmentedControlSpec.Variant
  var size: SegmentedControlSpec.Size
  /// Fill the width with equal segments
  var fullWidth: Bool

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @Namespace private var indicator

  /// `label` names the control for VoiceOver; it isn't shown
  public init(
    _ label: String, selection: Binding<Value>, options: [Option], variant: SegmentedControlSpec.Variant = .buttons,
    size: SegmentedControlSpec.Size = .md, fullWidth: Bool = false
  ) {
    self.label = label
    self._selection = selection
    self.options = options
    self.variant = variant
    self.size = size
    self.fullWidth = fullWidth
  }

  public var body: some View {
    let m = SegmentedControlSpec.metrics(size, shape: theme.shape)
    let trayPad: CGFloat = variant == .tray ? m.pad : 0

    ViewThatFits(in: .horizontal) {
      row(m)
      ScrollView(.horizontal, showsIndicators: false) { row(m) }
    }
    .padding(trayPad)
    .background {
      switch variant {
      case .tray: RoundedRectangle(cornerRadius: m.radius, style: .continuous).fill(SegmentedControlSpec.track(theme).resolve(scheme))
      case .underline:
        Rectangle().fill(SegmentedControlSpec.line(theme).resolve(scheme)).frame(height: 0.5).frame(maxHeight: .infinity, alignment: .bottom)
      case .buttons: EmptyView()
      }
    }
    .opacity(isEnabled ? 1 : 0.5)
    .sensoryFeedback(.selection, trigger: selection)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(label)
  }

  private func row(_ m: SegmentedControlSpec.Metrics) -> some View {
    // Tray options sit inside the track's padding, which on touch is 44 tall at every size
    let height = variant == .tray ? 44 - m.pad * 2 : m.height
    let gap: CGFloat = variant == .tray ? 0 : variant == .underline ? 20 : m.gap
    return HStack(spacing: fullWidth && variant == .underline ? 0 : gap) {
      ForEach(options) { option in
        optionView(option, m: m, height: height)
      }
    }
    .fixedSize(horizontal: !fullWidth, vertical: false)
  }

  private func optionView(_ option: Option, m: SegmentedControlSpec.Metrics, height: CGFloat) -> some View {
    let active = option.value == selection
    let radius = m.optionRadius
    let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
    let px: CGFloat = variant == .underline ? (fullWidth ? 10 : 2) : m.paddingX
    let ink = SegmentedControlSpec.ink(theme).resolve(scheme)
    let text = SegmentedControlSpec.text(theme).resolve(scheme)

    return Button {
      guard !option.disabled, option.value != selection else { return }
      withAnimation(reduceMotion ? nil : SegmentedControlSpec.ease(0.2)) { selection = option.value }
    } label: {
      HStack(spacing: size == .sm ? 5 : 6) {
        Text(option.label)
          .sbText(m.text, .medium)
          .lineLimit(1)
        if let count = option.count {
          Text(count.formatted())
            .sbText(.caption2, .medium)
            .monospacedDigit()
            .lineLimit(1)
            .padding(.horizontal, size == .sm ? 3 : 4)
            .frame(minWidth: size == .sm ? 14 : 16, minHeight: size == .sm ? 14 : 16)
            .background(
              (active ? SegmentedControlSpec.card(theme) : SegmentedControlSpec.fill(theme)).resolve(scheme),
              in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous)
            )
            .sbShadow(
              active ? [SBShadow(x: 0, y: 0, blur: 0, spread: 0.5, color: pick(SegmentedControlSpec.line(theme)))] : [],
              in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous)
            )
            .foregroundStyle(active ? ink : text)
        }
        if let badge = option.badge {
          Text(badge)
            .sbText(.caption2, .medium)
            .lineLimit(1)
            .padding(.horizontal, size == .sm ? 5 : 6)
            .frame(minHeight: size == .sm ? 16 : 18)
            .background(SegmentedControlSpec.accentSoft(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
            .foregroundStyle(SegmentedControlSpec.accent(theme).resolve(scheme))
        }
      }
      .fixedSize()
      .foregroundStyle(active ? ink : text)
      .padding(.horizontal, px)
      .frame(maxWidth: fullWidth ? .infinity : nil, minHeight: height)
      .background {
        if active { indicatorView(shape: shape, px: px) }
      }
      .overlay {
        // Buttons: every chip keeps its hairline
        if variant == .buttons { shape.strokeBorder(pick(SegmentedControlSpec.line(theme)).color, lineWidth: 0.5) }
      }
      .contentShape(shape)
    }
    .buttonStyle(.plain)
    .disabled(option.disabled)
    .opacity(option.disabled ? 0.4 : 1)
    .accessibilityAddTraits(active ? .isSelected : [])
  }

  @ViewBuilder
  private func indicatorView(shape: RoundedRectangle, px: CGFloat) -> some View {
    switch variant {
    case .buttons:
      shape.fill(SegmentedControlSpec.fill(theme).resolve(scheme))
        .matchedGeometryEffect(id: "indicator", in: indicator)
    case .tray:
      shape.fill(SegmentedControlSpec.card(theme).resolve(scheme))
        .sbShadow(SegmentedControlSpec.cardShadow(theme).resolve(scheme), in: shape)
        .matchedGeometryEffect(id: "indicator", in: indicator)
    case .underline:
      // The line sits under the text only, not under the whole option
      UnevenRoundedRectangle(topLeadingRadius: 1.5, topTrailingRadius: 1.5)
        .fill(SegmentedControlSpec.ink(theme).resolve(scheme))
        .frame(height: 1.5)
        .padding(.horizontal, px)
        .frame(maxHeight: .infinity, alignment: .bottom)
        .matchedGeometryEffect(id: "indicator", in: indicator)
    }
  }

  private func pick(_ color: SBColor) -> RGBA { scheme == .dark ? color.dark : color.light }
}
