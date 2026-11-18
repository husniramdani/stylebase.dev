import SwiftUI

/*
 * Reaction Bar – like, comment, repost and share as a row of quiet chips. Tapping one marks it as yours with a light
 * blue tint, its icon pops, and the count rolls in digit by digit while the chip glides to its new width.
 *
 *   StylebaseReactionBar(reactions: [.like: .init(count: 128), .comment: .init(count: 24)]) { key, state in
 *     api.react(key, on: state.active)
 *   }
 *   StylebaseReactionBar(reactions: [.like: .init(count: 3)], actions: [.like, .comment])
 *
 * Counts read like social apps: 1.2K, 13K, 1M. Each chip is a toggle; VoiceOver reads e.g. "Like, 128 likes" and
 * whether it's selected. Colors, the chip height and the easing come from ReactionBarSpec, generated from the React file.
 */

public struct StylebaseReactionBar: View {
  public enum Key: String, CaseIterable, Sendable {
    case like, comment, repost, share
  }

  public struct Reaction: Equatable, Sendable {
    public var count: Int
    /// Taken by you
    public var active: Bool

    public init(count: Int = 0, active: Bool = false) {
      self.count = count
      self.active = active
    }
  }

  var actions: [Key]
  var onReact: ((Key, Reaction) -> Void)?

  @State private var state: [Key: Reaction]
  /// Bumped on every tap, to replay the icon's pop
  @State private var pops: [Key: Int] = [:]

  /// `reactions`: the starting counts and which are already taken. `actions`: the chips to show, in order.
  /// `onReact` is called after a chip was toggled, with its new state.
  public init(reactions: [Key: Reaction] = [:], actions: [Key] = Key.allCases, onReact: ((Key, Reaction) -> Void)? = nil) {
    // Only each action once; counts are whole and never negative
    var seen = Set<Key>()
    self.actions = actions.filter { seen.insert($0).inserted }
    self.onReact = onReact
    _state = State(initialValue: Dictionary(uniqueKeysWithValues: Key.allCases.map { key in
      (key, Reaction(count: max(0, reactions[key]?.count ?? 0), active: reactions[key]?.active ?? false))
    }))
  }

  @Environment(\.stylebaseTheme) private var theme
  private var gap: CGFloat { ReactionBarSpec.metrics(shape: theme.shape).gap }

  public var body: some View {
    if !actions.isEmpty {
      SBFlow(spacing: gap, lineSpacing: gap) {
        ForEach(actions, id: \.self) { key in
          let reaction = state[key] ?? Reaction()
          Chip(key: key, reaction: reaction, pops: pops[key] ?? 0) { toggle(key) }
        }
      }
      .accessibilityElement(children: .contain)
      .accessibilityLabel("Reactions")
    }
  }

  private func toggle(_ key: Key) {
    let cur = state[key] ?? Reaction()
    let next = Reaction(count: max(0, cur.count + (cur.active ? -1 : 1)), active: !cur.active)
    state[key] = next
    pops[key, default: 0] += 1
    onReact?(key, next)
  }

  private struct Chip: View {
    let key: Key
    let reaction: Reaction
    let pops: Int
    let action: () -> Void

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    @Environment(\.stylebaseMotion) private var motion
    private var reduceMotion: Bool { systemReduceMotion || !motion }
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
    @State private var pop: CGFloat = 1

    var body: some View {
      let m = ReactionBarSpec.metrics(shape: theme.shape)
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let active = reaction.active
      let tint = ReactionBarSpec.accent(theme).resolve(scheme)
      Button(action: action) {
        HStack(spacing: 0) {
          ReactionIcon(key: key, filled: active)
            .foregroundStyle(active ? tint : ReactionBarSpec.icon(theme).resolve(scheme))
            .frame(width: 16 * scale, height: 16 * scale)
            .scaleEffect(pop)
          Count(text: reaction.count > 0 ? compactCount(reaction.count) : "", reduceMotion: reduceMotion)
        }
        .sbText(.footnote, .medium)
        .foregroundStyle(active ? tint : ReactionBarSpec.text(theme).resolve(scheme))
        .padding(.horizontal, 10)
        .frame(minHeight: m.height)
        .background(active ? ReactionBarSpec.mine(theme).resolve(scheme) : .clear, in: shape)
        .overlay { shape.strokeBorder((active ? ReactionBarSpec.mineLine(theme) : ReactionBarSpec.line(theme)).resolve(scheme), lineWidth: 0.5) }
        .contentShape(shape)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.16), value: active)
      }
      .buttonStyle(Press())
      .sbHitTarget(height: m.height)
      .accessibilityLabel(label)
      .accessibilityAddTraits(active ? [.isToggle, .isSelected] : .isToggle)
      .onChange(of: pops) { pulse() }
    }

    /// "Like", or "Like, 1,284 likes" – the exact count, as the web's aria-label
    private var label: String {
      let (verb, noun) = Self.words[key]!
      let count = reaction.count
      guard count > 0 else { return verb }
      return "\(verb), \(count.formatted(.number.locale(Locale(identifier: "en_US")))) \(count == 1 ? String(noun.dropLast()) : noun)"
    }

    private static let words: [Key: (String, String)] = [
      .like: ("Like", "likes"), .comment: ("Comment", "comments"), .repost: ("Repost", "reposts"), .share: ("Share", "shares"),
    ]

    /// Shrinks, springs past full size, settles – the web's 320ms pop (0.75 at 35%, 1.12 at 70%)
    private func pulse() {
      guard !reduceMotion else { return }
      let ease = { (d: Double) in Animation.timingCurve(0.65, 0, 0.35, 1, duration: d) }
      withAnimation(ease(0.112)) { pop = 0.75 } completion: {
        withAnimation(ease(0.112)) { pop = 1.12 } completion: {
          withAnimation(ease(0.096)) { pop = 1 }
        }
      }
    }
  }

  /// No hover on touch: a press shows the web's hover wash
  private struct Press: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .background(
          configuration.isPressed ? ReactionBarSpec.wash(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
        )
    }
  }

  /// The count: the width glides to the new text, each changed digit rolls in from below
  private struct Count: View {
    let text: String
    let reduceMotion: Bool

    var body: some View {
      let chars = Array(text)
      // Measured as one text: a text per digit is each rounded up to a whole pixel, which adds up
      RoundedWidth {
        Text(text).hidden()
          .padding(.leading, text.isEmpty ? 0 : 6)
          .padding(.trailing, text.isEmpty ? 0 : 2)
        HStack(spacing: 0) {
          // Keyed by place from the right and the digit, so only the digits that changed roll in
          ForEach(Array(chars.enumerated()), id: \.offset) { i, c in
            Text(String(c))
              .id("\(chars.count - i)-\(c)")
              .transition(reduceMotion ? .identity : .asymmetric(insertion: .modifier(active: Roll(y: 0.7, opacity: 0), identity: Roll(y: 0, opacity: 1)), removal: .identity))
          }
        }
        .fixedSize()
        .padding(.leading, text.isEmpty ? 0 : 6)
      }
      .monospacedDigit()
      .clipped()
      .animation(reduceMotion ? nil : ReactionBarSpec.ease(0.4), value: text)
      .accessibilityHidden(true)
    }
  }

  /// Moves a digit down by a share of its height and fades it, for the roll in
  private struct Roll: ViewModifier {
    let y: CGFloat
    let opacity: Double
    func body(content: Content) -> some View {
      content.visualEffect { view, proxy in view.offset(y: proxy.size.height * y) }.opacity(opacity)
    }
  }

  private struct ReactionIcon: View {
    let key: Key
    let filled: Bool

    var body: some View {
      let stroke = StrokeStyle(lineWidth: 1.65 * 16 / 24, lineCap: .round, lineJoin: .round)
      ZStack {
        switch key {
        case .like, .comment:
          let shape = SVGPath(data: key == .like ? heart : bubble)
          shape.fill(.foreground.opacity(filled ? 1 : 0))
          shape.stroke(.foreground, style: stroke)
        case .repost:
          SVGPath(data: "M16.5 3.5 19 6l-2.5 2.5 M19 6H8a4 4 0 0 0-4 4v1 M7.5 20.5 5 18l2.5-2.5 M5 18h11a4 4 0 0 0 4-4v-1").stroke(.foreground, style: stroke)
        case .share:
          SVGPath(data: "M21 3 10.5 13.5 M21 3 14.6 20.6a.5.5 0 0 1-.93.05L10.5 13.5 3.35 10.33a.5.5 0 0 1 .05-.93Z").stroke(.foreground, style: stroke)
        }
      }
      .accessibilityHidden(true)
    }

    // The web file's 24 × 24 icons; the stroke is 1.65 there, and the icon is drawn at 16, so it is 1.1 on screen
    private var heart: String {
      "M19.46 4c-2.68-1.65-5.02-.99-6.43.07-.57.43-.86.65-1.03.65s-.46-.22-1.03-.65C9.56 3.01 7.22 2.35 4.54 4 1.02 6.15.22 13.27 8.34 19.28 9.89 20.43 10.66 21 12 21s2.11-.57 3.66-1.72C23.78 13.27 22.98 6.15 19.46 4Z"
    }
    private var bubble: String {
      "M12 21.5c5.52 0 10-4.25 10-9.5S17.52 2.5 12 2.5 2 6.75 2 12c0 1.36.3 2.65.84 3.82.15.31.2.66.1 1l-.6 2.23a1.08 1.08 0 0 0 1.6 1.59l2.22-.6c.34-.09.69-.04 1 .1 1.17.55 2.46.86 4.84.86Z"
    }
  }
}

/// 1234 → "1.2K", like social apps (Intl's compact notation with one decimal); 10K–1M round to whole thousands, so
/// 999,950 reads "1M", not "1000K"
func compactCount(_ n: Int) -> String {
  let value = n >= 10_000 && n < 1_000_000 ? Double((Double(n) / 1000).rounded() * 1000) : Double(n)
  guard value >= 1000 else { return String(Int(value)) }
  let units: [(Double, String)] = [(1e12, "T"), (1e9, "B"), (1e6, "M"), (1e3, "K")]
  for (i, (size, suffix)) in units.enumerated() {
    guard value >= size else { continue }
    let short = (value / size * 10).rounded() / 10
    // Rounding up to 1000 of a unit moves to the next one, as Intl does
    if short >= 1000, i > 0 { return format(short / 1000) + units[i - 1].1 }
    return format(short) + suffix
  }
  return String(Int(value))
}

private func format(_ x: Double) -> String {
  x == x.rounded() ? String(Int(x)) : String(format: "%.1f", x)
}

/// As wide as its first view rounded to a whole point, as the web sizes the count to its text's offsetWidth; the
/// other views are drawn over it
private struct RoundedWidth: Layout {
  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    let size = view.sizeThatFits(.unspecified)
    return CGSize(width: size.width.rounded(), height: size.height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    for view in subviews { view.place(at: bounds.origin, proposal: .unspecified) }
  }
}
