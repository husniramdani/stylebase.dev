import SwiftUI

/*
 * Progress Tracker – a checklist with a progress bar: a white card with a title and a "2/4" count, a thin blue bar, and
 * a row per step that ticks off with a tap. A ticked step's ring fills blue and pops, its check draws itself, and a
 * thin line strikes the label as it grays out; the bar grows and a light band sweeps over it.
 *
 *   StylebaseProgressTracker(title: "Getting started", steps: [
 *     .init(id: "tools", label: "Connect your tools"),
 *     .init(id: "project", label: "Create a project", done: true),
 *   ]) { steps in save(steps) }
 *
 * VoiceOver reads the title as a heading, the bar as "2 of 4 done", and each step as a toggle. Colors, the step
 * padding and the easing come from ProgressTrackerSpec, generated from the React file.
 */

public struct StylebaseProgressTracker: View {
  public struct Step: Identifiable, Equatable {
    public var id: String
    public var label: String
    public var done: Bool
    /// Small icon on the right, e.g. the app the step belongs to
    public var icon: Image?

    public init(id: String, label: String, done: Bool = false, icon: Image? = nil) {
      self.id = id
      self.label = label
      self.done = done
      self.icon = icon
    }
  }

  var title: String
  let steps: [Step]
  /// Ticks the open steps one after another, then starts over – stops as soon as someone taps a step
  var autoPlay: Bool
  /// Pause between two automatic steps, in seconds
  var interval: Double
  var onChange: (([Step]) -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @State private var done: Set<String>
  @State private var seen: Set<String>
  @State private var playing: Bool
  @State private var shown = false
  /// Bumped each time progress grows, to replay the shine
  @State private var shine = 0
  @ScaledMetric(relativeTo: .subheadline) private var lineScale: CGFloat = 1

  public init(
    title: String = "Getting started", steps: [Step], autoPlay: Bool = false, interval: Double = 2.2,
    onChange: (([Step]) -> Void)? = nil
  ) {
    self.title = title
    self.steps = steps
    self.autoPlay = autoPlay
    self.interval = interval
    self.onChange = onChange
    _done = State(initialValue: Set(steps.filter(\.done).map(\.id)))
    _seen = State(initialValue: Set(steps.map(\.id)))
    _playing = State(initialValue: autoPlay)
  }

  private var count: Int { steps.filter { done.contains($0.id) }.count }

  public var body: some View {
    let m = ProgressTrackerSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    let total = steps.count
    VStack(alignment: .leading, spacing: 0) {
      HStack(alignment: .firstTextBaseline, spacing: 12) {
        Text(title)
          .sbText(.subheadline, .medium, lineHeight: 24)
          .foregroundStyle(ProgressTrackerSpec.strong(theme).resolve(scheme))
          .lineLimit(1)
          // One line, exactly its line height (a text's own height is rounded up to a whole pixel)
          .frame(height: 24 * lineScale)
          .accessibilityAddTraits(.isHeader)
        Spacer(minLength: 0)
        counter(total: total)
      }
      .padding(.horizontal, 10)

      Bar(progress: total > 0 ? Double(count) / Double(total) : 0, shine: shine, reduceMotion: reduceMotion)
        .padding(EdgeInsets(top: 10, leading: 10, bottom: 8, trailing: 10))
        .accessibilityElement()
        .accessibilityLabel(title)
        .accessibilityValue("\(num(count)) of \(num(total)) done")

      VStack(spacing: 0) {
        ForEach(Array(steps.enumerated()), id: \.element.id) { i, step in
          StepRow(step: step, checked: done.contains(step.id), padding: m.stepPadding, reduceMotion: reduceMotion) {
            playing = false
            toggle(step.id)
          }
          .opacity(shown ? 1 : 0)
          .blur(radius: shown ? 0 : 1.5)
          .offset(y: shown ? 0 : 8)
          .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(0.64).delay(0.18 + Double(min(i, 12)) * 0.09), value: shown)
        }
      }
    }
    .padding(EdgeInsets(top: 14, leading: 6, bottom: 6, trailing: 6))
    .frame(maxWidth: 340, alignment: .leading)
    .background(ProgressTrackerSpec.card(theme).resolve(scheme), in: shape)
    .sbShadow(ProgressTrackerSpec.shadow(theme).resolve(scheme), in: shape)
    // On appear the card settles in, then the rows fade up one after another
    .opacity(shown ? 1 : 0)
    .offset(y: shown ? 0 : 8)
    .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(0.52), value: shown)
    .accessibilityElement(children: .contain)
    .onAppear { shown = true }
    // Steps added later bring their own done state; steps that go away no longer count
    .onChange(of: steps.map(\.id)) { _, ids in
      let fresh = steps.filter { !seen.contains($0.id) }
      seen.formUnion(ids)
      done.formUnion(fresh.filter(\.done).map(\.id))
    }
    // Auto play: tick the next open step; when all are done, start over
    .task(id: playing ? done : nil) {
      guard playing else { return }
      let open = steps.first { !done.contains($0.id) }
      try? await Task.sleep(for: .seconds(open == nil ? interval * 2 : interval))
      guard !Task.isCancelled, playing else { return }
      if let open { toggle(open.id) } else { done = Set(steps.filter(\.done).map(\.id)) }
    }
  }

  /// "2/4": the done count in the darker ink, rolling in from below whenever it changes
  private func counter(total: Int) -> some View {
    HStack(spacing: 0) {
      Text(num(count))
        .foregroundStyle(ProgressTrackerSpec.ink(theme).resolve(scheme))
        .id(count)
        .transition(reduceMotion ? .identity : .asymmetric(insertion: .opacity.combined(with: .offset(y: 8)), removal: .identity))
      Text("/" + num(total))
    }
    .sbText(.caption)
    .monospacedDigit()
    .foregroundStyle(ProgressTrackerSpec.muted(theme).resolve(scheme))
    .fixedSize()
    .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(0.56), value: count)
    .accessibilityHidden(true)
  }

  private func toggle(_ id: String) {
    let grew = !done.contains(id)
    if grew { done.insert(id) } else { done.remove(id) }
    if grew { shine += 1 }
    let next = done
    onChange?(steps.map { var s = $0; s.done = next.contains(s.id); return s })
  }

  private func num(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }

  /// A thin blue bar on a gray track; a light band sweeps across each time it grows
  private struct Bar: View {
    let progress: Double
    let shine: Int
    let reduceMotion: Bool

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @State private var sweep: CGFloat = 1

    var body: some View {
      let shape = RoundedRectangle(cornerRadius: 2, style: .continuous)
      shape.fill(ProgressTrackerSpec.track(theme).resolve(scheme))
        .frame(height: 4)
        .overlay(alignment: .leading) {
          GeometryReader { box in
            let fill = box.size.width * progress
            shape.fill(ProgressTrackerSpec.accent(theme).resolve(scheme))
              .frame(width: fill)
              .overlay(alignment: .leading) {
                if !reduceMotion && sweep < 1 { band(width: fill) }
              }
              .clipShape(shape)
              .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(1.1), value: progress)
          }
        }
        .clipShape(shape)
        .onChange(of: shine) {
          guard !reduceMotion else { return }
          sweep = 0
          withAnimation(.easeOut(duration: 1.4)) { sweep = 1 }
        }
    }

    /// The web's band: a 220%-wide gradient, its light peak moving from 120% to -20%, fading out as it goes
    private func band(width: CGFloat) -> some View {
      LinearGradient(
        stops: [
          .init(color: .clear, location: 0.3), .init(color: ProgressTrackerSpec.shine(theme).resolve(scheme), location: 0.5),
          .init(color: .clear, location: 0.7),
        ],
        startPoint: .leading, endPoint: .trailing
      )
      .frame(width: width * 2.2)
      .modifier(Sweep(phase: sweep, width: width))
      .allowsHitTesting(false)
    }
  }

  /// background-position 120% → -20% of a 220%-wide band: its left edge goes from -1.44 to 0.24 widths
  /// (offset and opacity are both linear in the phase, so animating them is animating the phase)
  private struct Sweep: ViewModifier {
    var phase: CGFloat
    let width: CGFloat
    func body(content: Content) -> some View {
      let position = 1.2 - 1.4 * phase
      content
        .offset(x: -1.2 * width * position)
        .frame(width: width, alignment: .leading)
        .opacity(1 - phase)
    }
  }

  /// One step: a ring that fills and pops, the check drawing itself, the label struck through when done
  private struct StepRow: View {
    let step: Step
    let checked: Bool
    let padding: CGFloat
    let reduceMotion: Bool
    let action: () -> Void

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
    @State private var pop: CGFloat = 1

    var body: some View {
      Button(action: action) {
        HStack(spacing: 10) {
          check
          Text(step.label.isEmpty ? "\u{00a0}" : step.label)
            .sbText(.footnote)
            .lineLimit(1)
            .frame(height: 20 * scale)
            .foregroundStyle((checked ? ProgressTrackerSpec.muted(theme) : ProgressTrackerSpec.ink(theme)).resolve(scheme))
            .overlay(alignment: .leading) {
              // A thin line strikes through, 60% down the line
              GeometryReader { box in
                Rectangle()
                  .fill(ProgressTrackerSpec.faint(theme).resolve(scheme))
                  .frame(width: checked ? box.size.width : 0, height: 1)
                  .offset(y: box.size.height * 0.6 - 0.5)
                  .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(checked ? 0.62 : 0.38).delay(checked ? 0.22 : 0), value: checked)
              }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .animation(reduceMotion ? nil : .easeInOut(duration: 0.3), value: checked)
          if let icon = step.icon {
            icon.resizable().scaledToFit()
              .frame(width: 16, height: 16)
              .foregroundStyle(ProgressTrackerSpec.icon(theme).resolve(scheme))
              .opacity(checked ? 0.45 : 1)
              .accessibilityHidden(true)
          }
        }
        .padding(.vertical, padding)
        .padding(.horizontal, 10)
        .contentShape(Rectangle())
      }
      .buttonStyle(Press())
      .accessibilityLabel(step.label)
      .accessibilityAddTraits(checked ? [.isToggle, .isSelected] : .isToggle)
      .onChange(of: checked) { _, on in
        guard on, !reduceMotion else { return }
        // 0.9 → 1.08 at 60% → 1, over 560ms
        pop = 0.9
        withAnimation(ProgressTrackerSpec.ease(0.336)) { pop = 1.08 } completion: {
          withAnimation(ProgressTrackerSpec.ease(0.224)) { pop = 1 }
        }
      }
    }

    private var check: some View {
      let side = 16 * scale
      return ZStack {
        Circle().fill(checked ? ProgressTrackerSpec.accent(theme).resolve(scheme) : .clear)
        Circle().strokeBorder(checked ? .clear : ProgressTrackerSpec.ring(theme).resolve(scheme), lineWidth: 1)
        SVGPath(data: "M6.5 12.5l3.5 3.5 7.5-8")
          .trim(from: 0, to: checked ? 1 : 0)
          .stroke(ProgressTrackerSpec.onAccent(theme).resolve(scheme), style: StrokeStyle(lineWidth: 2.2 * 12 / 24 * scale, lineCap: .round, lineJoin: .round))
          .frame(width: 12 * scale, height: 12 * scale)
          .animation(reduceMotion ? nil : checked ? ProgressTrackerSpec.ease(0.42).delay(0.16) : .easeIn(duration: 0.12), value: checked)
      }
      .frame(width: side, height: side)
      .scaleEffect(pop)
      .animation(reduceMotion ? nil : ProgressTrackerSpec.ease(0.22), value: checked)
      .accessibilityHidden(true)
    }
  }

  /// No hover on touch: a press shows the web's hover wash
  private struct Press: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .background(
          configuration.isPressed ? ProgressTrackerSpec.hover(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
        )
    }
  }
}
