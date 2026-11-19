import Accessibility
import SwiftUI

/*
 * Decision Inbox – open decisions with two quick answers each, in one white card: a heading row with the count, and a
 * row per decision under a hairline. Answering confirms it briefly, then folds it away and the count goes down; a
 * folded decision is one muted line that opens on tap.
 *
 *   StylebaseDecisionInbox(decisions: [
 *     .init(id: "rollout", title: "Roll out the new onboarding to everyone?", primary: "Roll out", secondary: "Keep testing"),
 *   ]) { decision, answer in api.decide(decision.id, answer) }
 *
 * VoiceOver announces the count as it changes and the answer once it's given. Colors, the button height and the
 * easing come from DecisionInboxSpec, generated from the React file.
 */

public struct StylebaseDecisionInbox: View {
  public struct Decision: Identifiable, Sendable {
    public var id: String
    public var title: String
    /// Short context under the title
    public var detail: String?
    /// Main answer, shown as the dark button
    public var primary: String
    /// Other answer, shown as the light button
    public var secondary: String
    /// Starts folded to one muted line – tap to open
    public var collapsed: Bool

    public init(id: String, title: String, detail: String? = nil, primary: String, secondary: String, collapsed: Bool = false) {
      self.id = id
      self.title = title
      self.detail = detail
      self.primary = primary
      self.secondary = secondary
      self.collapsed = collapsed
    }
  }

  public enum Answer: Sendable { case primary, secondary }

  private struct RowState {
    var open: Bool
    var answered: String?
    var gone = false
  }

  let decisions: [Decision]
  var onDecide: ((Decision, Answer) -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  @State private var state: [String: RowState]

  public init(decisions: [Decision], onDecide: ((Decision, Answer) -> Void)? = nil) {
    self.decisions = decisions
    self.onDecide = onDecide
    _state = State(initialValue: Dictionary(decisions.map { ($0.id, RowState(open: !$0.collapsed)) }, uniquingKeysWith: { a, _ in a }))
  }

  private var openCount: Int { decisions.filter { state[$0.id]?.answered == nil }.count }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    let line = DecisionInboxSpec.line(theme).resolve(scheme)
    let gone = { (d: Decision) in state[d.id]?.gone ?? false }
    VStack(alignment: .leading, spacing: 0) {
      head
      // An answered row stays in place and folds its height away inside a clip, as the web's grid rows do; removing it
      // would let the next decision slide up underneath it while it still fades
      ForEach(Array(decisions.enumerated()), id: \.element.id) { i, decision in
        let folded = gone(decision)
        Fold(shown: folded ? 0 : 1) {
          // A line above every row that has a visible row before it
          row(decision).modifier(TopLine(on: decisions[..<i].contains { !gone($0) }, color: line))
        }
        .clipped()
        .opacity(folded ? 0 : 1)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.3), value: folded)
        .accessibilityHidden(folded)
        .allowsHitTesting(!folded)
      }
      if openCount == 0 {
        Text("Nothing waiting on you – new decisions show up here.")
          .sbText(.footnote, snap: true)
          .foregroundStyle(DecisionInboxSpec.muted(theme).resolve(scheme))
          .fixedSize(horizontal: false, vertical: true)
          .padding(.vertical, 14)
          .padding(.horizontal, 16)
          .frame(maxWidth: .infinity, alignment: .leading)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 3)).animation(DecisionInboxSpec.ease(0.42).delay(0.3)))
      }
    }
    .frame(maxWidth: 440)
    .background(DecisionInboxSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(DecisionInboxSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .onChange(of: openCount) { _, n in
      // Posted a moment after the answer's own announcement: queued, so it follows that one instead of cutting it off,
      // as the web's two polite live regions do
      var count = AttributedString(n > 0 ? "\(Self.number(n)) \(n == 1 ? "needs" : "need") your input" : "All caught up")
      count.accessibilitySpeechAnnouncementsQueued = true
      AccessibilityNotification.Announcement(count).post()
    }
  }

  /// An amber mark and the count while something waits, a green check and "All caught up" when all is done
  private var head: some View {
    let n = openCount
    let clear = n == 0
    let card = DecisionInboxSpec.card(theme).resolve(scheme)
    return HStack(spacing: 8) {
      Group {
        if clear {
          DoneMark(color: DecisionInboxSpec.ok(theme).resolve(scheme), cut: card, scale: scale)
        } else {
          AlertMark(color: DecisionInboxSpec.alert(theme).resolve(scheme), cut: card, scale: scale)
        }
      }
      .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.6)))
      .accessibilityHidden(true)
      Text(clear ? "All caught up" : "\(Self.number(n)) \(n == 1 ? "needs" : "need") your input")
        .sbText(.footnote, .medium, snap: true)
        .foregroundStyle(DecisionInboxSpec.ink(theme).resolve(scheme))
        .id(clear)
        .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 3)))
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 8)
    // 44 with the hairline under it
    .frame(maxWidth: .infinity, minHeight: 43, alignment: .leading)
    .hairline(.bottom, DecisionInboxSpec.line(theme).resolve(scheme))
    .animation(reduceMotion ? nil : DecisionInboxSpec.ease(0.36), value: clear)
  }

  /// The title stays put when a folded decision opens – only its look changes – and the detail and answers unfold below
  /// it, as the web's grid rows do; swapping one block for another would cross-fade two copies of the title
  private func row(_ d: Decision) -> some View {
    let s = state[d.id] ?? RowState(open: true)
    let shown: CGFloat = s.open ? 1 : 0
    let open: () -> Void = {
      withAnimation(reduceMotion ? nil : DecisionInboxSpec.ease(0.42)) { state[d.id]?.open = true }
    }
    return VStack(alignment: .leading, spacing: 0) {
      Button(action: open) {
        Text(d.title)
          .sbText(.footnote, s.open ? .medium : .regular, snap: true)
          .lineLimit(s.open ? nil : 1)
      }
      .buttonStyle(Title(open: s.open))
      // Open, it reads and behaves as plain text
      .allowsHitTesting(!s.open)
      .accessibilityRemoveTraits(s.open ? .isButton : [])
      .accessibilityAddTraits(s.open ? .isStaticText : [])
      .accessibilityHint(s.open ? "" : "Shows the answers")
      Group {
        if let detail = d.detail {
          Fold(shown: shown) {
            Text(detail)
              .sbText(.footnote, snap: true)
              .foregroundStyle(DecisionInboxSpec.text(theme).resolve(scheme))
              .padding(.top, 2)
          }
          .clipped()
        }
        Fold(shown: shown) {
          actions(d, answered: s.answered)
            .padding(.top, 12)
        }
        // Room around the buttons, as on the web, so the clip never cuts their shadow
        .mask { Rectangle().padding(EdgeInsets(top: 0, leading: -4, bottom: -4, trailing: -4)) }
      }
      .allowsHitTesting(s.open)
      .accessibilityHidden(!s.open)
    }
    .fixedSize(horizontal: false, vertical: true)
    .multilineTextAlignment(.leading)
    .padding(EdgeInsets(top: 14, leading: 16, bottom: s.open ? 16 : 14, trailing: 16))
    .frame(maxWidth: .infinity, alignment: .leading)
    // Folded, the whole row opens it, as the web's full-width title button does
    .contentShape(Rectangle())
    .simultaneousGesture(TapGesture().onEnded { open() }, including: s.open ? .none : .all)
    .accessibilityElement(children: .contain)
  }

  @ViewBuilder private func actions(_ d: Decision, answered: String?) -> some View {
    let m = DecisionInboxSpec.metrics(shape: theme.shape)
    if let answered {
      // The answer: a minimal green fill in the place of the buttons
      HStack(spacing: 6) {
        DoneMark(color: DecisionInboxSpec.ok(theme).resolve(scheme), cut: DecisionInboxSpec.card(theme).resolve(scheme), scale: scale)
          .accessibilityHidden(true)
        Text(answered).sbText(.footnote, .medium, snap: true)
      }
      .foregroundStyle(DecisionInboxSpec.ok(theme).resolve(scheme))
      .padding(EdgeInsets(top: 8, leading: 12, bottom: 8, trailing: 14))
      .frame(minHeight: m.button)
      .background(DecisionInboxSpec.okBg(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous))
      .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 3)))
      .accessibilityElement(children: .combine)
    } else {
      SBFlow(spacing: 8, lineSpacing: 8, alignment: .top) {
        Button(d.primary) { decide(d, .primary) }
          .buttonStyle(SBChipButton(primary: true, minHeight: m.button, padding: EdgeInsets(top: 8, leading: 14, bottom: 8, trailing: 14)))
        Button(d.secondary) { decide(d, .secondary) }
          .buttonStyle(SBChipButton(primary: false, minHeight: m.button, padding: EdgeInsets(top: 8, leading: 14, bottom: 8, trailing: 14)))
      }
      .frame(minHeight: m.button)
    }
  }

  private func decide(_ d: Decision, _ answer: Answer) {
    let label = answer == .primary ? d.primary : d.secondary
    withAnimation(reduceMotion ? nil : DecisionInboxSpec.ease(0.36)) { state[d.id]?.answered = label }
    AccessibilityNotification.Announcement(label).post()
    onDecide?(d, answer)
    // Show the confirmation for a moment, then fold the row away and open the next folded one
    Task {
      try? await Task.sleep(for: .seconds(1.1))
      withAnimation(reduceMotion ? nil : DecisionInboxSpec.ease(0.46)) {
        state[d.id]?.gone = true
        if let folded = decisions.first(where: { $0.id != d.id && !(state[$0.id]?.open ?? true) && state[$0.id]?.answered == nil }) {
          state[folded.id]?.open = true
        }
      }
    }
  }

  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }

  /// Shows its content at `shown` (0–1) of its height, top aligned; animatable, so a row can fold away smoothly
  private struct Fold: Layout, Animatable {
    var shown: CGFloat
    var animatableData: CGFloat {
      get { shown }
      set { shown = newValue }
    }
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      let size = subviews.first?.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil)) ?? .zero
      return CGSize(width: size.width, height: size.height * shown)
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(width: bounds.width, height: nil))
    }
  }

  /// A hairline above every row but the first
  private struct TopLine: ViewModifier {
    let on: Bool
    let color: Color
    func body(content: Content) -> some View {
      // One structure either way, as .hairline draws it: a branch would give the row a new identity when the row above
      // folds, and SwiftUI would cross-fade two copies of it
      content
        .padding(.top, on ? 1 : 0)
        .overlay(alignment: .top) { Rectangle().fill(color).frame(height: 0.5).opacity(on ? 1 : 0) }
    }
  }

  /// A decision's title: open, strong; folded, muted and darker with the web's hover wash, across the whole row, while
  /// pressed
  private struct Title: ButtonStyle {
    let open: Bool
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let pressed = configuration.isPressed && !open
      configuration.label
        .foregroundStyle((open ? DecisionInboxSpec.strong(theme) : pressed ? DecisionInboxSpec.ink(theme) : DecisionInboxSpec.muted(theme)).resolve(scheme))
        .background {
          (pressed ? DecisionInboxSpec.wash(theme).resolve(scheme) : .clear)
            .padding(EdgeInsets(top: -14, leading: -16, bottom: -14, trailing: -16))
        }
    }
  }

  /// A solid triangle with the mark cut out in the card's color
  private struct AlertMark: View {
    let color: Color
    let cut: Color
    let scale: CGFloat
    var body: some View {
      ZStack {
        SVGPath(data: "M6.7 2.3a1.5 1.5 0 0 1 2.6 0l5.4 9.4A1.5 1.5 0 0 1 13.4 14H2.6a1.5 1.5 0 0 1-1.3-2.3Z", viewBox: 16).fill(color)
        SVGPath(data: "M8 5.8v3.2", viewBox: 16).stroke(cut, style: StrokeStyle(lineWidth: 1.4 * scale, lineCap: .round))
        SVGPath(data: "M7.2 11.3a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0Z", viewBox: 16).fill(cut)
      }
      .frame(width: 16 * scale, height: 16 * scale)
    }
  }
}

/// A solid circle with a check cut out in the card's color – Decision Inbox's answer and all-done mark
struct DoneMark: View {
  let color: Color
  let cut: Color
  let scale: CGFloat
  var check = "m5.3 8.2 1.8 1.8 3.6-3.8"
  var lineWidth: CGFloat = 1.4
  var body: some View {
    ZStack {
      Circle().fill(color).padding(1.5 * scale)
      SVGPath(data: check, viewBox: 16).stroke(cut, style: StrokeStyle(lineWidth: lineWidth * scale, lineCap: .round, lineJoin: .round))
    }
    .frame(width: 16 * scale, height: 16 * scale)
  }
}

/// The composites' buttons: the dark chip, or white with the card's hairline shadow. They grow with a long label
/// instead of leaving their card; a press shows the web's hover look and a small scale.
struct SBChipButton: ButtonStyle {
  var primary: Bool
  var minHeight: CGFloat
  var padding: EdgeInsets
  var pressedScale: CGFloat = 0.97
  /// The secondary's fill, where a composite's differs from the card
  var fill: SBColor? = nil
  /// The secondary's shadow and its pressed (the web's hover) shadow, where a composite's differ
  var shadows: (rest: SBShadowSet, pressed: SBShadowSet)? = nil

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  func makeBody(configuration: Configuration) -> some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
    let pressed = configuration.isPressed && isEnabled
    let fill: Color =
      primary
      ? (pressed ? DecisionInboxSpec.solidHover(theme) : DecisionInboxSpec.solid(theme)).resolve(scheme)
      : (fill ?? DecisionInboxSpec.card(theme)).resolve(scheme)
    configuration.label
      .sbText(.footnote, .medium, snap: true)
      .foregroundStyle((primary ? DecisionInboxSpec.onSolid(theme) : DecisionInboxSpec.strong(theme)).resolve(scheme))
      .multilineTextAlignment(.leading)
      .padding(padding)
      .frame(minHeight: minHeight)
      .background(fill, in: shape)
      .sbShadow(primary ? [] : (pressed ? shadows?.pressed ?? DecisionInboxSpec.shadowHover(theme) : shadows?.rest ?? DecisionInboxSpec.shadow(theme)).resolve(scheme), in: shape, hollow: true)
      .scaleEffect(pressed ? pressedScale : 1)
      .animation(reduceMotion ? nil : DecisionInboxSpec.ease(0.16), value: pressed)
      .sbHitTarget(height: minHeight)
  }
}
