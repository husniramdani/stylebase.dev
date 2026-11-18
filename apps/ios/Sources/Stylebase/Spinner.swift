import SwiftUI

/*
 * Spinner – a small arc turning on a faint ring, drawn in the foreground style, for something that works right now.
 * With a label VoiceOver reads it; without one it stays silent next to text that already says what happens.
 *
 *   HStack { StylebaseSpinner(); Text("Syncing…") }
 *   StylebaseSpinner(size: 20, label: "Loading messages")
 *
 * With Reduce Motion it still turns – it is the only sign that work goes on – but three times slower. The speed
 * comes from SpinnerSpec, generated from the React file.
 */

public struct StylebaseSpinner: View {
  var size: CGFloat
  var label: String?

  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @State private var turning = false

  /// `size`: width and height in points
  public init(size: CGFloat = 14, label: String? = nil) {
    self.size = size
    self.label = label
  }

  public var body: some View {
    // The web's 16 × 16 drawing: a ring of radius 6 and a quarter arc from the top, 1.8 wide
    let unit = size / 16
    let line = 1.8 * unit
    ZStack {
      Circle().stroke(.foreground.opacity(0.18), lineWidth: line)
      Circle()
        .trim(from: 0, to: 0.25)
        .stroke(.foreground, style: StrokeStyle(lineWidth: line, lineCap: .round))
        .rotationEffect(.degrees(-90))
    }
    .padding(2 * unit)
    .frame(width: size, height: size)
    .rotationEffect(.degrees(turning ? 360 : 0))
    .onAppear {
      withAnimation(.linear(duration: SpinnerSpec.speed * (reduceMotion ? 3 : 1)).repeatForever(autoreverses: false)) {
        turning = true
      }
    }
    .accessibilityElement()
    .accessibilityLabel(label ?? "")
    .accessibilityAddTraits(.updatesFrequently)
    .accessibilityHidden(label == nil)
  }
}
