import SwiftUI

/*
 * Change Summary – what moved since last time, one metric per row: a white card whose heading is its first row, and
 * under it each metric with a small tinted trend mark (a green or red arrow, or a gray dash) and quiet gray text.
 *
 *   StylebaseChangeSummary(period: "This week", changes: [
 *     .init("Active users", change: "Up 6.1% to 18.2K", tone: .good),
 *     .init("Churn", change: "Down to 2.1% from 2.6%", tone: .good, direction: .down),
 *   ])
 *
 * On a phone each metric stacks above its change (the web's narrow layout), so the change wraps – up to three lines –
 * instead of being cut off. The rows fade up one after another when it appears. VoiceOver reads the title as a heading
 * and each row as its label and change; the marks are decoration. Colors, the shadow, the row height and the easing
 * come from ChangeSummarySpec, generated from the React file.
 */

public struct StylebaseChangeSummary: View {
  public struct Change: Identifiable, Sendable {
    public var label: String
    /// What happened, in words, e.g. "Up 6.1% to 18.2K"
    public var change: String
    public var tone: ChangeSummarySpec.Tone
    /// Direction of the arrow – up for good, down for bad unless given
    public var direction: ChangeSummarySpec.Direction?
    public var id: String { label + "\u{1F}" + change }

    public init(_ label: String, change: String, tone: ChangeSummarySpec.Tone = .neutral, direction: ChangeSummarySpec.Direction? = nil) {
      self.label = label
      self.change = change
      self.tone = tone
      self.direction = direction
    }
  }

  var title: String
  /// Small text on the right of the heading, e.g. "This week"
  var period: String?
  var icon: Image?
  let changes: [Change]

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @State private var shown = false
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  public init(title: String = "What's changed", period: String? = nil, icon: Image? = nil, changes: [Change]) {
    self.title = title
    self.period = period
    self.icon = icon
    self.changes = changes
  }

  public var body: some View {
    let m = ChangeSummarySpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    VStack(alignment: .leading, spacing: 0) {
      head
      ForEach(Array(changes.enumerated()), id: \.offset) { i, change in
        row(change, m: m)
          .opacity(shown ? 1 : 0)
          .offset(y: shown ? 0 : 4)
          // The stagger stops after twelve rows, so a long list is all there at once
          .animation(reduceMotion ? nil : ChangeSummarySpec.ease(0.52).delay(0.12 + Double(min(i, 12)) * 0.07), value: shown)
      }
    }
    .frame(maxWidth: 480)
    .background(ChangeSummarySpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(ChangeSummarySpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(title)
    .onAppear { shown = true }
  }

  /// Icon and title, the period on the right; the period shortens before it pushes the title out
  private var head: some View {
    HStack(spacing: 12) {
      HStack(spacing: 8) {
        Group {
          if let icon { icon.resizable().scaledToFit() } else { ChangesIcon().stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round)) }
        }
        // Grows with the title, as the system's icons next to text do
        .frame(width: 16 * scale, height: 16 * scale)
        .foregroundStyle(ChangeSummarySpec.icon(theme).resolve(scheme))
        .accessibilityHidden(true)
        Text(title)
          .sbText(.footnote, .medium)
          .foregroundStyle(ChangeSummarySpec.strong(theme).resolve(scheme))
          .lineLimit(1)
          .accessibilityAddTraits(.isHeader)
          .layoutPriority(1)
      }
      Spacer(minLength: 0)
      if let period {
        Text(period)
          .sbText(.caption)
          .foregroundStyle(ChangeSummarySpec.muted(theme).resolve(scheme))
          .lineLimit(1)
      }
    }
    .padding(.horizontal, 14)
    // 44 tall on the web; it grows with the text
    .frame(minHeight: 44 * scale)
  }

  private func row(_ change: Change, m: ChangeSummarySpec.Metrics) -> some View {
    let tone = change.tone
    let down = (change.direction ?? (tone == .bad ? .down : .up)) == .down
    let (ink, fill): (SBColor, SBColor) =
      switch tone {
      case .good: (ChangeSummarySpec.good(theme), ChangeSummarySpec.goodFill(theme))
      case .bad: (ChangeSummarySpec.bad(theme), ChangeSummarySpec.badFill(theme))
      case .neutral: (ChangeSummarySpec.icon(theme), ChangeSummarySpec.neutralFill(theme))
      }
    return VStack(alignment: .leading, spacing: 4) {
      Text(change.label)
        .sbText(.footnote, .medium)
        .foregroundStyle(ChangeSummarySpec.ink(theme).resolve(scheme))
      HStack(alignment: .top, spacing: 8) {
        Group {
          if tone == .neutral { TrendDash(scale: scale) } else { TrendArrow(down: down, scale: scale) }
        }
        .foregroundStyle(ink.resolve(scheme))
        .frame(width: 12 * scale, height: 12 * scale)
        .frame(width: 20 * scale, height: 20 * scale)
        .background(fill.resolve(scheme), in: RoundedRectangle(cornerRadius: 5 * scale, style: .continuous))
        // On the first line of the change, as the line grows with Dynamic Type
        .frame(height: 20 * scale)
        .accessibilityHidden(true)
        Text(change.change)
          .sbText(.footnote)
          .foregroundStyle(ChangeSummarySpec.text(theme).resolve(scheme))
          .lineLimit(3)
      }
    }
    .multilineTextAlignment(.leading)
    .fixedSize(horizontal: false, vertical: true)
    .padding(.horizontal, 14)
    .padding(.vertical, 10)
    .frame(maxWidth: .infinity, minHeight: m.row, alignment: .leading)
    // The hairline above, inside the row as the web's border is
    .padding(.top, 0.5)
    .overlay(alignment: .top) {
      Rectangle().fill(ChangeSummarySpec.line(theme).resolve(scheme)).frame(height: 0.5)
    }
    .accessibilityElement(children: .combine)
  }

  /// The heading glyph, on the web's 16 × 16 grid: "M2.5 4h4M2.5 8h8M6.5 12h7M9.5 4h1"
  private struct ChangesIcon: Shape {
    func path(in rect: CGRect) -> Path {
      SVGPath(data: "M2.5 4h4M2.5 8h8M6.5 12h7M9.5 4h1", viewBox: 16).path(in: rect)
    }
  }

  private struct TrendArrow: View {
    let down: Bool
    let scale: CGFloat
    var body: some View {
      SVGPath(data: down ? "M6 2.5v7M3 6.5l3 3 3-3" : "M6 9.5v-7M3 5.5l3-3 3 3", viewBox: 12)
        .stroke(style: StrokeStyle(lineWidth: 1.25 * scale, lineCap: .round, lineJoin: .round))
    }
  }

  private struct TrendDash: View {
    let scale: CGFloat
    var body: some View {
      SVGPath(data: "M3 6h6", viewBox: 12).stroke(style: StrokeStyle(lineWidth: 1.25 * scale, lineCap: .round))
    }
  }
}
