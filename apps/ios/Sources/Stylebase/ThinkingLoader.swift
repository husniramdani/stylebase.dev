import SwiftUI

/*
 * Thinking Loader – a small "the model is working" chip: a thin eight-ray spinner in the accent blue and a quiet gray
 * label with a light band sweeping over it. The label walks through phases (Thinking → Searching the web → …): the old
 * one rolls up and blurs out, the new one rolls in, and the chip glides to its new width. When done, the spinner turns
 * into a drawn check and the label settles on "Thought for 6s".
 *
 *   StylebaseThinkingLoader()
 *   StylebaseThinkingLoader(phases: ["Thinking", "Searching the web"], phase: streamPhase, done: finished)
 *   StylebaseThinkingLoader(done: true, doneLabel: "Done", size: .sm, variant: .plain)
 *
 * VoiceOver reads it as a status that updates, and announces each new label. With Reduce Motion the rays hold still
 * and the label swaps without the sweep. Sizes, colors and the easing come from ThinkingLoaderSpec, generated from the
 * React file.
 */

public struct StylebaseThinkingLoader: View {
  public static let defaultPhases = ["Thinking", "Searching the web", "Reading sources", "Writing response"]

  var phases: [String]
  /// Time per phase, in seconds
  var interval: Double
  /// Shows this phase instead of advancing on a timer – e.g. from your stream events
  var phase: Int?
  /// Starts over after the last phase instead of holding it
  var loop: Bool
  /// Finished: the spinner turns into a check and the label into doneLabel
  var done: Bool
  /// The label once done, from the seconds since the loader started
  var doneLabel: (Int) -> String
  var size: ThinkingLoaderSpec.Size
  var variant: ThinkingLoaderSpec.Variant

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  @State private var step = 0
  @State private var started = Date()
  @State private var seconds: Int?

  public init(
    phases: [String] = defaultPhases, interval: Double = 2.2, phase: Int? = nil, loop: Bool = false, done: Bool = false,
    doneLabel: @escaping (Int) -> String = { "Thought for \(StylebaseThinkingLoader.took($0))" }, size: ThinkingLoaderSpec.Size = .md,
    variant: ThinkingLoaderSpec.Variant = .pill
  ) {
    // An empty list still says something; a tiny interval never spins the timer every frame
    self.phases = phases.isEmpty ? [Self.defaultPhases[0]] : phases
    self.interval = interval.isFinite && interval > 0 ? max(interval, 0.2) : 2.2
    self.phase = phase
    self.loop = loop
    self.done = done
    self.doneLabel = doneLabel
    self.size = size
    self.variant = variant
  }

  /// A fixed label once done
  public init(
    phases: [String] = defaultPhases, interval: Double = 2.2, phase: Int? = nil, loop: Bool = false, done: Bool = false,
    doneLabel: String, size: ThinkingLoaderSpec.Size = .md, variant: ThinkingLoaderSpec.Variant = .pill
  ) {
    self.init(phases: phases, interval: interval, phase: phase, loop: loop, done: done, doneLabel: { _ in doneLabel }, size: size, variant: variant)
  }

  private var elapsed: Int { seconds ?? max(1, Int(Date().timeIntervalSince(started).rounded())) }

  private var label: String {
    if done { return doneLabel(elapsed) }
    let index = min(max(phase ?? step, 0), phases.count - 1)
    return phases[index]
  }

  public var body: some View {
    let m = ThinkingLoaderSpec.metrics(size, shape: theme.shape)
    let pill = variant == .pill
    let sm = size == .sm
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius + (sm ? -1 : 1), style: .continuous)
    let accent = ThinkingLoaderSpec.accent(theme).resolve(scheme)
    let text = label
    HStack(spacing: sm ? 5 : 6) {
      ZStack {
        Rays(color: accent, still: reduceMotion)
          .opacity(done ? 0 : 1)
          .scaleEffect(done ? 0.6 : 1)
          .rotationEffect(.degrees(done ? -45 : 0))
        Tick()
          .trim(from: 0, to: done ? 1 : 0)
          .stroke(accent, style: StrokeStyle(lineWidth: 1.2 * scale * m.icon / 16, lineCap: .round, lineJoin: .round))
          .animation(reduceMotion ? nil : ThinkingLoaderSpec.ease(0.36).delay(0.12), value: done)
          .opacity(done ? 1 : 0)
          .scaleEffect(done ? 1 : 0.6)
      }
      .frame(width: m.icon * scale, height: m.icon * scale)
      .animation(reduceMotion ? nil : ThinkingLoaderSpec.ease(0.42), value: done)
      .accessibilityHidden(true)

      LabelBox {
        Text(text)
          .sbText(m.text, .medium, lineHeight: m.lineHeight)
          .tracking(-0.003 * m.text.size * scale)
          .lineLimit(1)
          .foregroundStyle((done ? ThinkingLoaderSpec.ink(theme) : ThinkingLoaderSpec.text(theme)).resolve(scheme))
          .overlay {
            if !done && !reduceMotion {
              Shine(text: text, metrics: m, color: ThinkingLoaderSpec.shine(theme).resolve(scheme))
            }
          }
          .id(text)
          .transition(reduceMotion ? .identity : .asymmetric(
            insertion: .modifier(active: RollLabel(y: 0.7, opacity: 0, blur: 1.5), identity: RollLabel(y: 0, opacity: 1, blur: 0))
              .animation(ThinkingLoaderSpec.ease(0.46)),
            removal: .modifier(active: RollLabel(y: -0.7, opacity: 0, blur: 1.5), identity: RollLabel(y: 0, opacity: 1, blur: 0))
              .animation(ThinkingLoaderSpec.ease(0.32))
          ))
      }
      .frame(height: m.lineHeight * scale)
      .clipped()
      .animation(reduceMotion ? nil : ThinkingLoaderSpec.ease(0.46), value: text)
    }
    .padding(.leading, pill ? (sm ? 6 : 8) : 0)
    .padding(.trailing, pill ? (sm ? 8 : 10) : 0)
    // The web's fixed height, grown with the text: the line plus the same room above and below
    .padding(.vertical, pill ? (m.height - m.lineHeight) / 2 : 0)
    .background { if pill { shape.fill(ThinkingLoaderSpec.bg(theme).resolve(scheme)) } }
    .sbShadow(pill ? ThinkingLoaderSpec.shadow(theme).resolve(scheme) : [], in: shape)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(text)
    .accessibilityAddTraits(.updatesFrequently)
    .onChange(of: text) { _, new in AccessibilityNotification.Announcement(new).post() }
    .onAppear { if done && seconds == nil { seconds = elapsed } }
    // Read the clock as it turns done – and restart it when work starts again
    .onChange(of: done) { _, now in
      if now {
        seconds = max(1, Int(Date().timeIntervalSince(started).rounded()))
      } else {
        seconds = nil
        started = Date()
        step = 0
      }
    }
    // Advance through the phases on a timer – unless the phase is given
    .task(id: done || phase != nil || phases.count < 2 ? nil : "\(interval) \(loop) \(phases.count)") {
      guard !done, phase == nil, phases.count > 1 else { return }
      while !Task.isCancelled {
        try? await Task.sleep(for: .seconds(interval))
        guard !Task.isCancelled else { return }
        step = step + 1 < phases.count ? step + 1 : loop ? 0 : step
      }
    }
  }

  /// The eight rays: each fades from full to faint over 800ms, one after another, so the spinner turns without turning
  private struct Rays: View {
    let color: Color
    let still: Bool

    var body: some View {
      if still {
        canvas(t: nil)
      } else {
        TimelineView(.animation) { context in canvas(t: context.date.timeIntervalSinceReferenceDate) }
      }
    }

    private func canvas(t: Double?) -> some View {
      Canvas { ctx, size in
        let s = size.width / 16
        for i in 0..<8 {
          // The ray's place in its 800ms cycle, started (i - 8) × 100ms ago
          var opacity = 0.6
          if let t {
            let cycle: Double = (t + Double(8 - i) * 0.1) / 0.8
            opacity = 1 - 0.8 * cycle.truncatingRemainder(dividingBy: 1)
          }
          var line = Path()
          line.move(to: CGPoint(x: 8 * s, y: 1.75 * s))
          line.addLine(to: CGPoint(x: 8 * s, y: 4.75 * s))
          let angle: CGFloat = CGFloat(i) * .pi / 4
          let turn = CGAffineTransform(translationX: 8 * s, y: 8 * s).rotated(by: angle).translatedBy(x: -8 * s, y: -8 * s)
          ctx.stroke(line.applying(turn), with: .color(color.opacity(opacity)), style: StrokeStyle(lineWidth: 1.1 * s, lineCap: .round))
        }
      }
    }
  }

  /// The check, on the web's 16 × 16 grid
  private struct Tick: Shape {
    func path(in rect: CGRect) -> Path { SVGPath(data: "M3.5 8.4 6.6 11.3 12.5 4.9", viewBox: 16).path(in: rect) }
  }

  /// The label in a lighter color, seen through a band that runs from before the leading edge to past the trailing
  /// one: the web's 300%-wide gradient moving from 100% to 0% over 1.6s
  private struct Shine: View {
    let text: String
    let metrics: ThinkingLoaderSpec.Metrics
    let color: Color
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    var body: some View {
      TimelineView(.animation) { context in
        let phase = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.6) / 1.6
        let center = -0.5 + 2 * phase
        Text(text)
          .sbText(metrics.text, .medium, lineHeight: metrics.lineHeight)
          .tracking(-0.003 * metrics.text.size * scale)
          .lineLimit(1)
          .foregroundStyle(color)
          .mask(
            LinearGradient(
              stops: [
                .init(color: .clear, location: 0), .init(color: .clear, location: 0.38), .init(color: .black, location: 0.5),
                .init(color: .clear, location: 0.62), .init(color: .clear, location: 1),
              ],
              startPoint: UnitPoint(x: center - 1.5, y: 0.5), endPoint: UnitPoint(x: center + 1.5, y: 0.5)
            )
          )
      }
      .allowsHitTesting(false)
      .accessibilityHidden(true)
    }
  }

  /// Moves a label by a share of its height, fades and blurs it – for the roll in and out
  private struct RollLabel: ViewModifier {
    let y: CGFloat
    let opacity: Double
    let blur: CGFloat
    func body(content: Content) -> some View {
      content.visualEffect { view, proxy in view.offset(y: proxy.size.height * y) }.opacity(opacity).blur(radius: blur)
    }
  }

  /// As wide as the incoming label (the last one) plus a point, as the web measures it; a label that doesn't fit the
  /// room ends in "…". The outgoing label keeps its own width while it rolls out.
  private struct LabelBox: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      guard let current = subviews.last else { return .zero }
      let natural = current.sizeThatFits(.unspecified)
      let full = natural.width.rounded() + 1
      return CGSize(width: min(full, proposal.width ?? full), height: natural.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      for (i, view) in subviews.enumerated() {
        let last = i == subviews.count - 1
        let width = last ? bounds.width : view.sizeThatFits(.unspecified).width
        view.place(at: bounds.origin, proposal: ProposedViewSize(width: width, height: nil))
      }
    }
  }

  /// 75 reads "1m 15s", a long run "2h 05m" or "3d 4h"
  public static func took(_ s: Int) -> String {
    if s < 60 { return "\(s)s" }
    let m = s / 60
    if m < 60 { return "\(m)m \(s % 60)s" }
    let h = m / 60
    return h < 24 ? "\(h)h \(String(format: "%02d", m % 60))m" : "\(h / 24)d \(h % 24)h"
  }
}
