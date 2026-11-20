import SwiftUI
#if canImport(UIKit)
  import UIKit
#endif

/*
 * Message Actions – the small bar under an AI chat message: Copy, Regenerate (with a "‹ 2 / 3 ›" version switcher once
 * there are two versions), thumbs up and down, and Read aloud. Thumbs down unfolds a short feedback row with reasons,
 * "Other" with a text field, and Send.
 *
 *   StylebaseMessageActions(text: reply.text, versions: reply.versions.count) { index in show(index) }
 *     onFeedback: { kind, reason in api.feedback(kind, reason) }
 *
 * Copy writes `text` to the pasteboard and turns into a green check. Read aloud is only a state: it plays for the web's
 * estimate from `text`, and the caller plays the speech through `onSpeak`. The web's tooltips are hover-only, so they
 * aren't here; what they'd say is announced. Colors, sizes and the easing come from MessageActionsSpec.
 */

public struct StylebaseMessageActions: View {
  public enum Action: CaseIterable, Sendable { case copy, regenerate, feedback, speak }
  public enum Feedback: Sendable { case up, down }

  /// The web's quick reasons; "Other" opens a small text field
  public static let defaultReasons = ["Not accurate", "Too long", "Didn't follow instructions", "Other"]

  let text: String?
  let actions: [Action]
  let versions: Int
  let reasons: [String]
  let regenerating: Bool
  var onVersionChange: ((Int) -> Void)?
  var onCopy: ((String?) -> Void)?
  var onRegenerate: (() -> Void)?
  var onFeedback: ((Feedback?, String?) -> Void)?
  var onSpeak: ((Bool) -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  @State private var index: Int
  @State private var seenCount: Int
  @State private var vote: Feedback?
  @State private var panel = false
  @State private var reason: String?
  @State private var other = ""
  @State private var sent = false
  @State private var copied = 0
  @State private var spins = 0
  @State private var playing = false
  @State private var pops = 0
  @FocusState private var otherFocused: Bool

  public init(
    text: String? = nil, actions: [Action] = Action.allCases, versions: Int = 1, defaultVersion: Int? = nil,
    regenerating: Bool = false, reasons: [String] = StylebaseMessageActions.defaultReasons,
    onVersionChange: ((Int) -> Void)? = nil, onCopy: ((String?) -> Void)? = nil, onRegenerate: (() -> Void)? = nil,
    onFeedback: ((Feedback?, String?) -> Void)? = nil, onSpeak: ((Bool) -> Void)? = nil
  ) {
    // Known actions only, each once, in the given order
    var seen = Set<Action>()
    self.actions = actions.filter { seen.insert($0).inserted }
    self.text = text
    let count = max(1, versions)
    self.versions = count
    self.regenerating = regenerating
    self.reasons = reasons
    self.onVersionChange = onVersionChange
    self.onCopy = onCopy
    self.onRegenerate = onRegenerate
    self.onFeedback = onFeedback
    self.onSpeak = onSpeak
    // Starts on the newest version unless told otherwise
    _index = State(initialValue: min(count - 1, max(0, defaultVersion ?? count - 1)))
    _seenCount = State(initialValue: count)
  }

  public var body: some View {
    let m = MessageActionsSpec.metrics(shape: theme.shape)
    VStack(alignment: .leading, spacing: 0) {
      // Wraps to a second row in a very narrow message instead of running out of it
      SBFlow(spacing: m.gap, lineSpacing: m.gap) {
        ForEach(actions, id: \.self) { action in
          switch action {
          case .copy: copyButton
          case .regenerate: regenerate
          case .feedback:
            thumb(.up)
            thumb(.down)
          case .speak: speakButton
          }
        }
      }
      .accessibilityElement(children: .contain)
      .accessibilityLabel("Message actions")
      if actions.contains(.feedback) {
        SBFold(shown: panel ? 1 : 0) { feedbackPanel }
          // Room around the panel, as the web's 3px, so the clip never cuts a hairline
          .mask { Rectangle().padding(-3) }
          .opacity(panel ? 1 : 0)
          .animation(reduceMotion ? nil : .easeOut(duration: panel ? 0.32 : 0.22).delay(panel ? 0.08 : 0), value: panel)
          .allowsHitTesting(panel)
          .accessibilityHidden(!panel)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .onChange(of: versions) { old, count in
      // A new version arrived: show it, and its vote starts fresh
      if count > old {
        index = count - 1
        vote = nil
        withAnimation(fold) { panel = false }
      } else {
        index = min(index, count - 1)
      }
    }
    .task(id: copied) {
      guard copied > 0 else { return }
      try? await Task.sleep(for: .seconds(1.6))
      if !Task.isCancelled { copied = 0 }
    }
    .task(id: playing) {
      // Plays for the web's estimate: 380ms a word, at least 2.6s
      guard playing else { return }
      let words = text?.split(whereSeparator: \.isWhitespace).count ?? 0
      try? await Task.sleep(for: .milliseconds(max(2600, words * 380)))
      guard !Task.isCancelled, playing else { return }
      playing = false
      onSpeak?(false)
      announce("Finished reading")
    }
    .task(id: sent) {
      // The thanks shows for a moment, then the row folds away
      guard sent else { return }
      try? await Task.sleep(for: .seconds(reduceMotion ? 1.2 : 1.5))
      if !Task.isCancelled { withAnimation(fold) { panel = false } }
    }
  }

  private var fold: Animation? { reduceMotion ? nil : MessageActionsSpec.ease(0.42) }

  // MARK: Buttons

  private var copyButton: some View {
    let done = copied > 0
    return Button {
      #if canImport(UIKit)
        if let text { UIPasteboard.general.string = text }
      #elseif canImport(AppKit)
        if let text {
          NSPasteboard.general.clearContents()
          NSPasteboard.general.setString(text, forType: .string)
        }
      #endif
      onCopy?(text)
      copied += 1
      announce("Copied")
    } label: {
      ZStack {
        Morph(on: !done, reduceMotion: reduceMotion) { Glyph(data: Self.copy, scale: scale, solid: true) }
        Morph(on: done, reduceMotion: reduceMotion) { Glyph(data: Self.check, scale: scale, solid: true) }
      }
    }
    .buttonStyle(IconStyle(side: MessageActionsSpec.metrics(shape: theme.shape).button, on: false, tint: done ? MessageActionsSpec.ok(theme) : nil))
    .accessibilityLabel(done ? "Copied" : "Copy message")
  }

  private var regenerate: some View {
    let m = MessageActionsSpec.metrics(shape: theme.shape)
    return HStack(spacing: 0) {
      Button {
        spins += 1
        onRegenerate?()
        announce("Regenerating")
      } label: {
        Group {
          if regenerating && !reduceMotion {
            // Keeps turning while a new version is written
            TimelineView(.animation) { context in
              Glyph(data: Self.redo, scale: scale)
                .rotationEffect(.degrees(context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 0.9) / 0.9 * 360))
            }
          } else {
            // Spins once per press
            Glyph(data: Self.redo, scale: scale)
              .rotationEffect(.degrees(Double(spins) * 360))
              .animation(reduceMotion ? nil : MessageActionsSpec.ease(0.64), value: spins)
          }
        }
      }
      .buttonStyle(IconStyle(side: m.button, on: false, tint: regenerating ? MessageActionsSpec.ink(theme) : nil))
      .accessibilityLabel("Regenerate response")
      .accessibilityValue(regenerating ? "Writing" : "")
      // The version switcher unfolds next to it once there are two versions
      SBFold(shown: versions > 1 ? 1 : 0, axis: .horizontal) { switcher }
        .mask { Rectangle().padding(.vertical, -6) }
        .opacity(versions > 1 ? 1 : 0)
        .animation(reduceMotion ? nil : MessageActionsSpec.ease(0.42), value: versions > 1)
        .allowsHitTesting(versions > 1)
        .accessibilityHidden(versions < 2)
    }
  }

  private var switcher: some View {
    let m = MessageActionsSpec.metrics(shape: theme.shape)
    return HStack(spacing: 0) {
      Button { goTo(index - 1) } label: {
        Glyph(data: Self.next, scale: scale, solid: true).scaleEffect(x: -1)
      }
      .buttonStyle(IconStyle(side: m.step, on: false))
      .disabled(index == 0)
      .accessibilityLabel("Previous version")
      // Regenerate's 48pt target clears it, as the web's touch margin-inline-start: 12px
      .padding(.leading, 12)
      HStack(spacing: 2) {
        Text(Self.number(index + 1))
          .foregroundStyle(MessageActionsSpec.ink(theme).resolve(scheme))
          .fontWeight(.medium)
          .contentTransition(.opacity)
        Text("/").foregroundStyle(MessageActionsSpec.faint(theme).resolve(scheme))
        Text(Self.number(versions))
          .foregroundStyle(MessageActionsSpec.muted(theme).resolve(scheme))
          .contentTransition(.opacity)
      }
      .sbText(.caption)
      .monospacedDigit()
      .fixedSize()
      .padding(.horizontal, 2)
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("Version \(Self.number(index + 1)) of \(Self.number(versions))")
      // Text, not a control: without the trait the audit took it for a 24pt target
      .accessibilityAddTraits(.isStaticText)
      Button { goTo(index + 1) } label: {
        Glyph(data: Self.next, scale: scale, solid: true)
      }
      .buttonStyle(IconStyle(side: m.step, on: false))
      .disabled(index >= versions - 1)
      .accessibilityLabel("Next version")
    }
    .padding(.trailing, 2)
    .accessibilityElement(children: .contain)
    .accessibilityLabel("Versions")
    // Here, not on the fold around it: hiding the fold leaves its buttons readable (seen in the accessibility tree)
    .accessibilityHidden(versions < 2)
  }

  private func goTo(_ i: Int) {
    let next = min(versions - 1, max(0, i))
    guard next != index else { return }
    withAnimation(reduceMotion ? nil : .easeOut(duration: 0.3)) { index = next }
    onVersionChange?(next)
    announce("Version \(Self.number(next + 1)) of \(Self.number(versions))")
  }

  private func thumb(_ kind: Feedback) -> some View {
    let on = vote == kind
    return Button {
      kind == .up ? thumbsUp() : thumbsDown()
    } label: {
      Glyph(data: Self.thumb, scale: scale, solid: true)
        // Thumbs down is the same glyph upside down
        .scaleEffect(y: kind == .down ? -1 : 1)
        // A vote gives it a little pop
        .keyframeAnimator(initialValue: Pop(), trigger: on && !reduceMotion ? pops : 0) { view, pop in
          view.scaleEffect(pop.scale).rotationEffect(.degrees(pop.angle))
        } keyframes: { _ in
          KeyframeTrack(\.scale) {
            CubicKeyframe(1.22, duration: 0.168)
            CubicKeyframe(1, duration: 0.252)
          }
          KeyframeTrack(\.angle) {
            CubicKeyframe(-8, duration: 0.168)
            CubicKeyframe(0, duration: 0.252)
          }
        }
    }
    .buttonStyle(IconStyle(side: MessageActionsSpec.metrics(shape: theme.shape).button, on: on))
    .accessibilityLabel(kind == .up ? "Good response" : "Bad response")
    .accessibilityAddTraits(on ? [.isToggle, .isSelected] : .isToggle)
    .accessibilityHint(kind == .down && !on ? "Opens a short feedback form" : "")
  }

  private func thumbsUp() {
    if vote == .up {
      vote = nil
      onFeedback?(nil, nil)
      return
    }
    vote = .up
    pops += 1
    withAnimation(fold) { panel = false }
    onFeedback?(.up, nil)
    announce("Marked as good response")
  }

  private func thumbsDown() {
    if vote == .down {
      vote = nil
      withAnimation(fold) { panel = false }
      onFeedback?(nil, nil)
      return
    }
    vote = .down
    pops += 1
    sent = false
    reason = nil
    other = ""
    withAnimation(fold) { panel = true }
    onFeedback?(.down, nil)
    announce("Marked as bad response. Tell us what went wrong below")
  }

  private var speakButton: some View {
    Button {
      playing.toggle()
      onSpeak?(playing)
      announce(playing ? "Reading aloud" : "Stopped reading")
    } label: {
      ZStack {
        Morph(on: !playing, reduceMotion: reduceMotion) { Speaker(scale: scale) }
        Morph(on: playing, reduceMotion: reduceMotion) {
          Equalizer(playing: playing, still: reduceMotion, color: MessageActionsSpec.accent(theme).resolve(scheme), scale: scale)
        }
      }
    }
    .buttonStyle(IconStyle(side: MessageActionsSpec.metrics(shape: theme.shape).button, on: playing))
    .accessibilityLabel(playing ? "Stop reading" : "Read aloud")
    .accessibilityAddTraits(playing ? [.isToggle, .isSelected] : .isToggle)
  }

  // MARK: Feedback row

  private var feedbackPanel: some View {
    let m = MessageActionsSpec.metrics(shape: theme.shape)
    let hasOther = reasons.contains("Other")
    return VStack(alignment: .leading, spacing: 0) {
      HStack(spacing: 8) {
        Text("What went wrong?")
          .sbText(.footnote, .medium)
          .foregroundStyle(MessageActionsSpec.strong(theme).resolve(scheme))
          .accessibilityAddTraits(.isHeader)
        Spacer(minLength: 0)
        Button {
          withAnimation(fold) { panel = false }
        } label: {
          Glyph(data: Self.close, scale: scale)
        }
        .buttonStyle(IconStyle(side: 32, on: false))
        .padding(.trailing, -4)
        .accessibilityLabel("Close feedback")
      }
      .frame(minHeight: 24)
      SBFlow(spacing: m.chipGap, lineSpacing: m.chipGap) {
        ForEach(Array(reasons.enumerated()), id: \.offset) { _, r in
          let on = reason == r
          Button {
            withAnimation(fold) { reason = on ? nil : r }
            if r == "Other" && !on { otherFocused = true }
          } label: {
            Text(r).lineLimit(1)
          }
          .buttonStyle(Chip(on: on, height: m.chip))
          .disabled(sent)
          .opacity(sent && !on ? 0.45 : 1)
          .accessibilityAddTraits(on ? [.isToggle, .isSelected] : .isToggle)
        }
        // Send sits at the end of the last row
        TrailingFill {
          Button(action: send) {
            ZStack {
              if sent {
                HStack(spacing: 4) {
                  Glyph(data: Self.tick, scale: scale, size: 14, lineWidth: 1.5)
                  Text("Thanks!")
                }
                .transition(.opacity)
              } else {
                Text("Send").transition(.opacity)
              }
            }
            .animation(reduceMotion ? nil : .easeOut(duration: 0.3), value: sent)
          }
          .buttonStyle(SendStyle(sent: sent, height: m.chip))
          .disabled(reason == nil)
          .allowsHitTesting(!sent)
          .accessibilityLabel(sent ? "Thanks!" : "Send")
        }
        .sbFlowFill()
      }
      .padding(.top, 8)
      if hasOther {
        let showInput = reason == "Other" && !sent
        SBFold(shown: showInput ? 1 : 0) {
          TextField("What went wrong, in your words", text: $other, prompt: Text("Tell us more (optional)").foregroundStyle(MessageActionsSpec.faint(theme).resolve(scheme)))
            .textFieldStyle(.plain)
            .font(SBFont.font(.footnote))
            .foregroundStyle(MessageActionsSpec.ink(theme).resolve(scheme))
            .tint(MessageActionsSpec.accent(theme).resolve(scheme))
            .focused($otherFocused)
            .submitLabel(.send)
            .onSubmit(send)
            .padding(.horizontal, 10)
            .frame(minHeight: m.input)
            .background(MessageActionsSpec.card(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous))
            .sbShadow(MessageActionsSpec.shadow(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous))
            .padding(.top, 8)
            .accessibilityLabel("What went wrong, in your words")
        }
        .mask { Rectangle().padding(-3) }
        .opacity(showInput ? 1 : 0)
        .allowsHitTesting(showInput)
        .accessibilityHidden(!showInput)
      }
    }
    .padding(EdgeInsets(top: 10, leading: 8, bottom: 8, trailing: 8))
    .accessibilityElement(children: .contain)
    .accessibilityLabel("What went wrong?")
  }

  private func send() {
    guard let reason, !sent else { return }
    let trimmed = other.trimmingCharacters(in: .whitespacesAndNewlines)
    onFeedback?(.down, reason == "Other" ? (trimmed.isEmpty ? "Other" : trimmed) : reason)
    otherFocused = false
    withAnimation(fold) { sent = true }
    announce("Thanks for the feedback")
  }

  private func announce(_ message: String) {
    AccessibilityNotification.Announcement(message).post()
  }

  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }

  // MARK: Icons, from the web file's 16 × 16 paths

  static let copy =
    "M5.5 2A1.5 1.5 0 0 0 4 3.5V4h5A3 3 0 0 1 12 7v5h.5a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 12.5 2h-7ZM3.5 5A1.5 1.5 0 0 0 2 6.5v6A1.5 1.5 0 0 0 3.5 14H9a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 9 5H3.5Z"
  static let check =
    "M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z"
  static let tick = "M3.5 8.5 6.5 11.5 12.5 4.5"
  static let redo = "M13 8a5 5 0 1 1-1.46-3.54M13 2.5v2.5h-2.5"
  static let thumb =
    "M4.5 7v6.5H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1.5Zm1 6.5h5.95a1.5 1.5 0 0 0 1.47-1.2l.86-4.3A1.5 1.5 0 0 0 12.31 6.2H9.5l.42-2.08A1.4 1.4 0 0 0 7.3 3.1L5.5 6.8v6.7Z"
  static let next = "M10.85 7.65a.5.5 0 0 1 0 .7L7.2 12a.5.5 0 0 1-.7-.7L9.79 8 6.5 4.7a.5.5 0 1 1 .7-.7l3.65 3.65Z"
  static let close = "m4.5 4.5 7 7m0-7-7 7"

  private struct Pop {
    var scale: CGFloat = 1
    var angle: Double = 0
  }

  /// A 16pt glyph on the web's 16 × 16 grid: solid, or a thin line
  private struct Glyph: View {
    let data: String
    let scale: CGFloat
    var solid = false
    var size: CGFloat = 16
    var lineWidth: CGFloat = 1.1
    var body: some View {
      Group {
        if solid {
          SVGPath(data: data, viewBox: 16).fill(style: FillStyle(eoFill: false))
        } else {
          SVGPath(data: data, viewBox: 16).stroke(style: StrokeStyle(lineWidth: lineWidth * scale, lineCap: .round, lineJoin: .round))
        }
      }
      .frame(width: size * scale, height: size * scale)
      .accessibilityHidden(true)
    }
  }

  /// The speaker: a solid body with two thin sound waves
  private struct Speaker: View {
    let scale: CGFloat
    var body: some View {
      ZStack {
        SVGPath(data: "M7.4 3.2a.6.6 0 0 1 1 .46v8.68a.6.6 0 0 1-1 .46L4.6 10.5H3A1.5 1.5 0 0 1 1.5 9V7A1.5 1.5 0 0 1 3 5.5h1.6l2.8-2.3Z", viewBox: 16).fill()
        SVGPath(data: "M10.6 6.2a2.6 2.6 0 0 1 0 3.6M12.4 4.4a5.2 5.2 0 0 1 0 7.2", viewBox: 16)
          .stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
      }
      .frame(width: 16 * scale, height: 16 * scale)
      .accessibilityHidden(true)
    }
  }

  /// Four accent bars that bounce while it plays; held at two heights when motion is off
  private struct Equalizer: View {
    let playing: Bool
    let still: Bool
    let color: Color
    let scale: CGFloat
    /// Each bar's cycle and how far into it it starts, from the web's durations and negative delays
    private static let bars: [(duration: Double, offset: Double)] = [(0.9, 0), (0.76, 0.3), (1.0, 0.52), (0.82, 0.14)]
    var body: some View {
      TimelineView(.animation(paused: still || !playing)) { context in
        let t = context.date.timeIntervalSinceReferenceDate
        HStack(spacing: 2 * scale) {
          ForEach(0..<4, id: \.self) { i in
            RoundedRectangle(cornerRadius: 1 * scale)
              .fill(color)
              .frame(width: 2 * scale, height: 11 * scale)
              .scaleEffect(y: height(i, t), anchor: .center)
          }
        }
      }
      .frame(width: 16 * scale, height: 16 * scale)
      .accessibilityHidden(true)
    }

    private func height(_ i: Int, _ t: TimeInterval) -> CGFloat {
      guard playing else { return 0.3 }
      if still { return i % 2 == 0 ? 0.8 : 0.5 }
      let bar = Self.bars[i]
      let p = ((t + bar.offset).truncatingRemainder(dividingBy: bar.duration)) / bar.duration
      // ease-in-out from 0.3 up to 1 at the middle, and back
      let half = p < 0.5 ? p * 2 : (1 - p) * 2
      let eased = half * half * (3 - 2 * half)
      return 0.3 + 0.7 * eased
    }
  }

  /// Two icons on top of each other: one blurs away while the other comes in
  private struct Morph<Content: View>: View {
    let on: Bool
    let reduceMotion: Bool
    @ViewBuilder let content: Content
    var body: some View {
      content
        .opacity(on ? 1 : 0)
        .scaleEffect(on ? 1 : 0.6)
        .blur(radius: on ? 0 : 1)
        .animation(reduceMotion ? nil : MessageActionsSpec.ease(0.3), value: on)
    }
  }

  /// As wide as the rest of its row, its content at the end, as the web's margin-left: auto does
  private struct TrailingFill: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      let ideal = subviews.first?.sizeThatFits(.unspecified) ?? .zero
      return CGSize(width: max(ideal.width, proposal.width ?? 0), height: ideal.height)
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      subviews.first?.place(at: CGPoint(x: bounds.maxX, y: bounds.midY), anchor: .trailing, proposal: .unspecified)
    }
  }

  /// The bar's ghost icon buttons: a press shows the web's hover wash; pressed-in (a vote, playing) the selected-tab
  /// look. The touch area is 44 × 44 around the square.
  private struct IconStyle: ButtonStyle {
    let side: CGFloat
    let on: Bool
    var tint: SBColor? = nil
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed && isEnabled
      let ink = tint ?? (on || pressed ? MessageActionsSpec.ink(theme) : MessageActionsSpec.icon(theme))
      let box = max(side, 16 * scale + 12)
      configuration.label
        .scaleEffect(pressed ? 0.9 : 1)
        .foregroundStyle(ink.resolve(scheme))
        .frame(width: box, height: box)
        .background(on ? MessageActionsSpec.fill(theme).resolve(scheme) : pressed ? MessageActionsSpec.wash(theme).resolve(scheme) : .clear, in: shape)
        .overlay { if on { shape.strokeBorder(MessageActionsSpec.line(theme).resolve(scheme), lineWidth: 0.5) } }
        .opacity(isEnabled ? 1 : 0.45)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.16), value: on)
        .animation(reduceMotion ? nil : MessageActionsSpec.ease(0.16), value: pressed)
        .padding(max(0, (SBMotion.hitTarget - box) / 2))
        .contentShape(Rectangle())
        .padding(-max(0, (SBMotion.hitTarget - box) / 2))
    }
  }

  /// A reason: the tab-button look, a hairline and gray text; picked, the gray fill
  private struct Chip: ButtonStyle {
    let on: Bool
    let height: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed
      configuration.label
        .sbText(.footnote, .medium)
        .foregroundStyle((on || pressed ? MessageActionsSpec.ink(theme) : MessageActionsSpec.text(theme)).resolve(scheme))
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .frame(minHeight: height)
        .background(on ? MessageActionsSpec.fill(theme).resolve(scheme) : pressed ? MessageActionsSpec.wash(theme).resolve(scheme) : .clear, in: shape)
        .overlay { shape.strokeBorder(MessageActionsSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
        .sbHitTarget(height: height)
    }
  }

  /// Send: the dark chip; once sent a soft green fill
  private struct SendStyle: ButtonStyle {
    let sent: Bool
    let height: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed && !sent
      configuration.label
        .sbText(.footnote, .medium)
        .lineLimit(1)
        .foregroundStyle((sent ? MessageActionsSpec.ok(theme) : MessageActionsSpec.onSolid(theme)).resolve(scheme))
        .padding(.horizontal, 10)
        .padding(.vertical, 7)
        .frame(minWidth: 60, minHeight: height)
        .background(
          (sent ? MessageActionsSpec.okBg(theme) : pressed ? MessageActionsSpec.solidHover(theme) : MessageActionsSpec.solid(theme)).resolve(scheme),
          in: shape
        )
        .opacity(isEnabled || sent ? 1 : 0.3)
        .animation(.easeOut(duration: 0.22), value: sent)
        .sbHitTarget(height: height)
    }
  }
}
