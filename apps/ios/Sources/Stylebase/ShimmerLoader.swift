import SwiftUI

/*
 * Shimmer Text – a highlight band runs through the letters of a label, like an AI "Thinking…" state. For placeholder
 * blocks, use StylebaseSkeleton.
 *
 *   StylebaseShimmerText("Thinking…")
 *
 * VoiceOver reads the label once; with Reduce Motion it is plain gray text. Colors come from ShimmerLoaderSpec,
 * generated from the React file.
 */

public struct StylebaseShimmerText: View {
  let label: String
  var style: SBText
  var weight: SBFont.Weight
  /// Seconds for one pass of the highlight
  var duration: Double
  /// false stops the highlight, e.g. once the work is done
  var isActive: Bool

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }

  public init(_ label: String, style: SBText = .body, weight: SBFont.Weight = .regular, duration: Double = 2, isActive: Bool = true) {
    self.isActive = isActive
    self.label = label
    self.style = style
    self.weight = weight
    self.duration = duration
  }

  public var body: some View {
    let base = ShimmerLoaderSpec.text(theme).resolve(scheme)
    Text(label)
      .sbText(style, weight)
      .foregroundStyle(base)
      .overlay {
        if isActive && !reduceMotion {
          TimelineView(.animation) { context in
            let t = context.date.timeIntervalSinceReferenceDate
            Text(label)
              .sbText(style, weight)
              .foregroundStyle(ShimmerLoaderSpec.textGlow(theme).resolve(scheme))
              .modifier(Band(phase: t.truncatingRemainder(dividingBy: duration) / duration))
          }
          .accessibilityHidden(true)
        }
      }
  }

  /// The glow, seen through a band that crosses from just before the leading edge to just past the trailing one: the
  /// web's 300%-wide gradient moving from 100% to 0%, its peak going from -50% to 150% of the width
  private struct Band: ViewModifier {
    let phase: Double
    func body(content: Content) -> some View {
      let center = -0.5 + 2 * phase
      // The band is a tenth of the gradient each side of its peak: 30% of the label's width
      content.mask(
        LinearGradient(
          stops: [
            .init(color: .clear, location: 0), .init(color: .clear, location: 0.4), .init(color: .black, location: 0.5),
            .init(color: .clear, location: 0.6), .init(color: .clear, location: 1),
          ],
          startPoint: UnitPoint(x: center - 1.5, y: 0.5), endPoint: UnitPoint(x: center + 1.5, y: 0.5)
        )
      )
    }
  }
}
