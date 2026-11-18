import SwiftUI

/*
 * Badge – a small status label: a soft tint with matching text, a leading dot or icon, a live dot that pulses softly
 * while something runs, or a round count like 3 or 99+.
 *
 *   StylebaseBadge("Running", tone: .info, dot: true, live: true)
 *   StylebaseBadge("New", tone: .success, systemImage: "sparkles")
 *   StylebaseBadge(count: unread, tone: .danger)
 *
 * Its text grows with Dynamic Type. Sizes and colors come from BadgeSpec, generated from the React file.
 */

public struct StylebaseBadge: View {
  private enum Lead { case dot, icon(Image) }

  let text: String
  var tone: BadgeSpec.Tone
  var size: BadgeSpec.Size
  private var lead: Lead?
  var live: Bool
  let isCount: Bool

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  /// The icon grows with Dynamic Type, like the text next to it
  @ScaledMetric(relativeTo: .caption) private var scale: CGFloat = 1

  /// A label. `dot` puts a small dot in the tone's color before it, `live` makes the dot pulse
  public init(
    _ text: String, tone: BadgeSpec.Tone = .neutral, size: BadgeSpec.Size = .sm, dot: Bool = false, live: Bool = false,
    systemImage: String? = nil
  ) {
    self.text = text
    self.tone = tone
    self.size = size
    self.lead = dot || live ? .dot : systemImage.map { .icon(Image(systemName: $0)) }
    self.live = live
    self.isCount = false
  }

  /// A round count: the number, or max+ above max
  public init(count: Int, max: Int = 99, tone: BadgeSpec.Tone = .neutral, size: BadgeSpec.Size = .sm) {
    let n = Swift.max(0, count)
    let top = Swift.max(0, max)
    self.text = n > top ? "\(top.formatted())+" : n.formatted()
    self.tone = tone
    self.size = size
    self.live = false
    self.isCount = true
  }

  public var body: some View {
    let m = BadgeSpec.metrics(size, shape: theme.shape)
    let (bg, fg) = colors
    HStack(spacing: m.gap) {
      switch lead {
      case .dot:
        Dot(color: tone == .neutral ? BadgeSpec.neutralDot(theme).resolve(scheme) : fg, live: live && !reduceMotion)
          .padding(.horizontal, 1)
      case .icon(let image):
        image
          .font(.system(size: m.icon * scale * 0.82, weight: .medium))
          .frame(width: m.icon * scale, height: m.icon * scale)
      case nil: EmptyView()
      }
      Text(text)
        .sbText(m.text, .medium)
        .monospacedDigit()
        .lineLimit(1)
    }
    .foregroundStyle(fg)
    // A dot or icon in front sits a little closer to the edge, so it looks as far in as the text on the other side
    .padding(.leading, isCount ? 5 : lead == nil ? m.paddingX : m.leadPadding)
    .padding(.trailing, isCount ? 5 : m.paddingX)
    .frame(minWidth: isCount ? m.height : nil, minHeight: m.height)
    .background(bg, in: isCount ? AnyShape(Capsule()) : AnyShape(RoundedRectangle(cornerRadius: m.radius, style: .continuous)))
    .fixedSize()
    .accessibilityElement(children: .combine)
  }

  private var colors: (Color, Color) {
    let (bg, fg): (SBColor, SBColor) =
      switch tone {
      case .neutral: (BadgeSpec.neutralBg(theme), BadgeSpec.neutralFg(theme))
      case .info: (BadgeSpec.infoBg(theme), BadgeSpec.infoFg(theme))
      case .success: (BadgeSpec.successBg(theme), BadgeSpec.successFg(theme))
      case .warning: (BadgeSpec.warningBg(theme), BadgeSpec.warningFg(theme))
      case .danger: (BadgeSpec.dangerBg(theme), BadgeSpec.dangerFg(theme))
      case .purple: (BadgeSpec.purpleBg(theme), BadgeSpec.purpleFg(theme))
      }
    return (bg.resolve(scheme), fg.resolve(scheme))
  }

  /// A 6pt dot; live, a soft halo grows out of it and fades, over and over
  private struct Dot: View {
    let color: Color
    let live: Bool

    private struct Halo {
      var scale = 1.0
      var opacity = 0.5
    }

    var body: some View {
      Circle()
        .fill(color)
        .frame(width: 6, height: 6)
        .background {
          if live {
            Circle()
              .fill(color)
              .keyframeAnimator(initialValue: Halo(), repeating: true) { halo, value in
                halo.scaleEffect(value.scale).opacity(value.opacity)
              } keyframes: { _ in
                // 1.8s: grows and fades over the first 70%, then rests
                let ease = UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.22, y: 1), endControlPoint: UnitPoint(x: 0.36, y: 1))
                KeyframeTrack(\.scale) {
                  LinearKeyframe(2.6, duration: 1.26, timingCurve: ease)
                  LinearKeyframe(2.6, duration: 0.54)
                }
                KeyframeTrack(\.opacity) {
                  LinearKeyframe(0, duration: 1.26, timingCurve: ease)
                  LinearKeyframe(0, duration: 0.54)
                }
              }
          }
        }
    }
  }
}
