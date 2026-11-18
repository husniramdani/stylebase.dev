import SwiftUI

/*
 * Skeleton – a gray shape that stands in for text, an avatar or a button while the data loads; a soft sheen sweeps
 * across it. Give it the size of what it replaces. With `line` it sits in a box one line of that text style tall, so
 * a row keeps its height when the words land – at every Dynamic Type size.
 *
 *   StylebaseLoading("Loading runs") {
 *     HStack(spacing: 10) {
 *       StylebaseSkeleton(width: 32, height: 32, radius: 16)
 *       StylebaseSkeleton(width: 212, height: 10, line: .footnote)
 *     }
 *   }
 *
 * Skeletons are hidden from VoiceOver; StylebaseLoading says once what is loading. Colors and motion come from
 * SkeletonSpec, generated from the React file.
 */

public struct StylebaseSkeleton: View {
  var width: CGFloat?
  var height: CGFloat
  var radius: CGFloat?
  var line: SBText?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  /// `width`: nil fills the row; never wider than the row. `radius`: nil takes the theme's small radius.
  /// `line`: sits the shape in a box one line of this text style tall, centered in it
  public init(width: CGFloat? = nil, height: CGFloat = 12, radius: CGFloat? = nil, line: SBText? = nil) {
    self.width = width
    self.height = height
    self.radius = radius
    self.line = line
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: radius ?? SkeletonSpec.metrics(shape: theme.shape).radius, style: .continuous)
    let bar = shape
      .fill(SkeletonSpec.fill(theme).resolve(scheme))
      .overlay { if !reduceMotion { Sheen(color: SkeletonSpec.sheen(theme).resolve(scheme)) } }
      .clipShape(shape)
      .frame(maxWidth: width ?? .infinity)
      .frame(height: height)
    Group {
      if let line {
        // A line of that text style, invisible, gives the box its height – the same height the text will have
        ZStack(alignment: .leading) {
          Text(" ").sbText(line).hidden()
          bar
        }
        .frame(maxWidth: .infinity, alignment: .leading)
      } else {
        bar
      }
    }
    .accessibilityHidden(true)
  }

  /// A light band that sweeps across in the first 60% of each turn, then rests off the edge
  private struct Sheen: View {
    let color: Color

    var body: some View {
      GeometryReader { proxy in
        let w = proxy.size.width
        LinearGradient(colors: [.clear, color, .clear], startPoint: .leading, endPoint: .trailing)
          .frame(width: w)
          .keyframeAnimator(initialValue: -1.0, repeating: true) { band, x in
            band.offset(x: x * w)
          } keyframes: { _ in
            let ease = UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.22, y: 1), endControlPoint: UnitPoint(x: 0.36, y: 1))
            KeyframeTrack {
              LinearKeyframe(1.0, duration: SkeletonSpec.speed * 0.6, timingCurve: ease)
              LinearKeyframe(1.0, duration: SkeletonSpec.speed * 0.4)
            }
          }
      }
      .allowsHitTesting(false)
    }
  }
}

/// Wraps the skeletons of one area: VoiceOver hears the label once instead of the shapes, and the skeletons fade in
/// a beat late, so a load under 150ms never shows them at all
public struct StylebaseLoading<Content: View>: View {
  let label: String
  let content: Content
  @State private var shown = false

  public init(_ label: String = "Loading", @ViewBuilder content: () -> Content) {
    self.label = label
    self.content = content()
  }

  public var body: some View {
    content
      .opacity(shown ? 1 : 0)
      .onAppear { withAnimation(.easeOut(duration: 0.3).delay(0.15)) { shown = true } }
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(label)
      .accessibilityAddTraits(.updatesFrequently)
  }
}
