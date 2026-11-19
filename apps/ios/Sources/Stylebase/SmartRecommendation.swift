import SwiftUI

/*
 * Smart Recommendation – a suggestion card with a confidence signal, alternatives and one-tap accept: a heading row
 * that folds the reason in and out, and a last row with the signal and the actions. Pick an alternative instead,
 * accept, and undo.
 *
 *   StylebaseSmartRecommendation(options: [
 *     .init(id: "incremental", label: "Incremental sync", reason: "Only 4% of rows changed – **Incremental sync** saves 40 minutes.", signal: 3),
 *     .init(id: "full", label: "Full refresh", reason: "Rebuilds every table.", signal: 1),
 *   ]) { option in api.apply(option.id) }
 *
 * The first option is the recommendation, the rest are offered as alternatives in the system Menu. `**bold**` in a
 * reason is set in medium weight. Colors, sizes and the easing come from SmartRecommendationSpec.
 */

public struct StylebaseSmartRecommendation: View {
  public struct Option: Identifiable, Sendable {
    public var id: String
    /// Short name, used in the accept button, e.g. "Incremental sync"
    public var label: String
    /// One sentence why; `**bold**` is set in medium weight
    public var reason: String
    /// 0 = no signal, 1 = weak, 2 = good, 3 = strong
    public var signal: Int

    public init(id: String, label: String, reason: String, signal: Int) {
      self.id = id
      self.label = label
      self.reason = reason
      self.signal = signal
    }
  }

  static let signalText = ["No signal", "Weak signal", "Good signal", "Strong signal"]

  let title: String
  let options: [Option]
  var onAccept: ((Option) -> Void)?
  var onUndo: ((Option) -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  /// By position, so two options with the same id stay apart
  @State private var chosen = 0
  @State private var accepted: Int?
  @State private var open: Bool

  public init(
    title: String = "Smart recommendation", options: [Option], defaultOpen: Bool = true,
    onAccept: ((Option) -> Void)? = nil, onUndo: ((Option) -> Void)? = nil
  ) {
    self.title = title
    self.options = options
    self.onAccept = onAccept
    self.onUndo = onUndo
    _open = State(initialValue: defaultOpen)
  }

  public var body: some View {
    let at = chosen < options.count ? chosen : 0
    // Nothing to recommend: nothing to show
    if options.indices.contains(at) {
      card(at)
    }
  }

  private func card(_ at: Int) -> some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    let current = options[at]
    return VStack(spacing: 0) {
      head(alternative: at != 0)
      // Only the reason folds – the last row never gets clipped
      SBFold(shown: open ? 1 : 0) {
        Self.styled(current.reason, ink: SmartRecommendationSpec.ink(theme).resolve(scheme))
          .sbText(.footnote, snap: true)
          .foregroundStyle(SmartRecommendationSpec.text(theme).resolve(scheme))
          .fixedSize(horizontal: false, vertical: true)
          .frame(maxWidth: .infinity, alignment: .leading)
          .id(at)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 2)).animation(SmartRecommendationSpec.ease(0.36)))
          .padding(.horizontal, 16)
          .padding(.bottom, 14)
      }
      .clipped()
      .allowsHitTesting(open)
      .accessibilityHidden(!open)
      foot(at, current)
        .hairline(.top, SmartRecommendationSpec.line(theme).resolve(scheme))
    }
    .frame(maxWidth: 440)
    .background(SmartRecommendationSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(SmartRecommendationSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(title)
  }

  // MARK: Head

  private func head(alternative: Bool) -> some View {
    let m = SmartRecommendationSpec.metrics(shape: theme.shape)
    return Button {
      withAnimation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.34)) { open.toggle() }
    } label: {
      HStack(spacing: 8) {
        ZStack {
          SVGPath(data: "M6.5 2.2c.2 0 .36.14.4.33.53 2.6 1.4 3.48 4 4.02a.4.4 0 0 1 0 .79c-2.6.53-3.47 1.4-4 4a.4.4 0 0 1-.8 0c-.53-2.6-1.4-3.47-4-4a.4.4 0 0 1 0-.79c2.6-.54 3.47-1.42 4-4.02a.4.4 0 0 1 .4-.33Z", viewBox: 16).fill()
          SVGPath(data: "M12 9.6c.12 0 .22.08.25.2.28 1.3.72 1.75 2.03 2.03a.25.25 0 0 1 0 .49c-1.31.28-1.75.72-2.03 2.03a.25.25 0 0 1-.5 0c-.28-1.31-.72-1.75-2.03-2.03a.25.25 0 0 1 0-.49c1.31-.28 1.75-.73 2.03-2.03a.25.25 0 0 1 .25-.2Z", viewBox: 16).fill()
        }
        .foregroundStyle(SmartRecommendationSpec.accent(theme).resolve(scheme))
        .frame(width: 16 * scale, height: 16 * scale)
        .accessibilityHidden(true)
        Text(title)
          .sbText(.footnote, .medium)
          .foregroundStyle(SmartRecommendationSpec.strong(theme).resolve(scheme))
          .lineLimit(1)
        if alternative {
          Text("Alternative")
            .sbText(.caption, .medium, lineHeight: 20)
            .foregroundStyle(SmartRecommendationSpec.alt(theme).resolve(scheme))
            .padding(.horizontal, 6)
            .background(SmartRecommendationSpec.altBg(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
            .fixedSize()
            .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 2)))
        }
        Spacer(minLength: 0)
        SVGPath(data: "m4.5 6.25 3.5 3.5 3.5-3.5", viewBox: 16)
          .stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
          .foregroundStyle(SmartRecommendationSpec.icon(theme).resolve(scheme))
          .frame(width: 16 * scale, height: 16 * scale)
          .frame(width: 20 * scale, height: 20 * scale)
          .rotationEffect(.degrees(open ? 0 : -90))
          .animation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.28), value: open)
          .accessibilityHidden(true)
      }
      .animation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.3), value: alternative)
      .padding(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 12))
      .frame(minHeight: m.head)
      .contentShape(Rectangle())
    }
    .buttonStyle(Wash())
    .accessibilityValue(open ? "Expanded" : "Collapsed")
  }

  // MARK: Last row

  private func foot(_ at: Int, _ current: Option) -> some View {
    let level = Self.level(current.signal)
    let signal = HStack(spacing: 8) {
      Bars(level: level, height: 11)
      Text(Self.signalText[level])
        .sbText(.caption)
        .foregroundStyle(SmartRecommendationSpec.text(theme).resolve(scheme))
        .lineLimit(1)
    }
    .fixedSize()
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(Self.signalText[level])
    // Text, not a control: without the trait the audit took it for a small target
    .accessibilityAddTraits(.isStaticText)
    // The actions move below the signal when the row runs out of room, and under each other when even they don't fit
    return SBSplit(spacing: 10, lineSpacing: 8) {
      signal
      actions(at, current)
    }
    .padding(EdgeInsets(top: 10, leading: 16, bottom: 10, trailing: 10))
    .frame(minHeight: 47)
  }

  private func actions(_ at: Int, _ current: Option) -> some View {
    let m = SmartRecommendationSpec.metrics(shape: theme.shape)
    let done = accepted == at
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
    // The new one comes in as on the web; the old one goes at once, so the row never holds both
    let swap: AnyTransition = reduceMotion ? .identity : .asymmetric(insertion: .opacity.combined(with: .offset(y: 2)), removal: .identity)
    return SBSplit(spacing: 8, lineSpacing: 8, firstLeading: false) {
      if options.count > 1 {
        // Folded to nothing while accepted rather than removed, as the web removes it: taking a system menu's button
        // out of the hierarchy leaves a stale, dimmed copy of the row on screen until the next change
        // Only a frame and a clip: opacity, a mask or a transition on the menu's UIKit button freeze the whole row's
        // drawing (seen live: the row stayed blank or showed a dimmed old copy)
        alternatives(at)
          .frame(width: done ? 0 : nil, alignment: .leading)
          .clipped()
          .allowsHitTesting(!done)
          .accessibilityHidden(done)
      }
      if done {
        HStack(spacing: 6) {
          Icon(data: "m3.5 8.5 3 3 6-7", scale: scale)
          (Text(current.label) + Text(" accepted"))
            .sbText(.footnote, .medium)
            .lineLimit(1)
        }
        .foregroundStyle(SmartRecommendationSpec.ok(theme).resolve(scheme))
        .padding(EdgeInsets(top: 0, leading: 12, bottom: 0, trailing: 14))
        .frame(minHeight: m.button)
        .background(SmartRecommendationSpec.okBg(theme).resolve(scheme), in: shape)
        .accessibilityElement(children: .combine)
        .transition(swap)
        Button {
          withAnimation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.3)) { accepted = nil }
          onUndo?(current)
        } label: {
          HStack(spacing: 6) {
            Icon(data: "M3.5 6.5h6.25a2.75 2.75 0 0 1 0 5.5H8M5.75 4.25 3.5 6.5l2.25 2.25", scale: scale)
              .foregroundStyle(SmartRecommendationSpec.icon(theme).resolve(scheme))
            Text("Undo")
          }
        }
        .buttonStyle(ChipStyle(primary: false, height: m.button, leading: 12))
        .transition(swap)
      } else {
        Button {
          withAnimation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.3)) { accepted = at }
          AccessibilityNotification.Announcement("\(current.label) accepted").post()
          onAccept?(current)
        } label: {
          Text("Accept \(Self.lowerFirst(current.label))").lineLimit(1)
        }
        .buttonStyle(ChipStyle(primary: true, height: m.button, leading: 14))
        .transition(swap)
      }
    }
  }

  /// Alternatives: the system menu of every option, the chosen one checked
  private func alternatives(_ at: Int) -> some View {
    let m = SmartRecommendationSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
    let items = options.enumerated().map { i, o in
      StylebaseDropdownMenu<EmptyView>.Item(
        o.label, description: i == 0 ? "Recommended · \(Self.signalText[Self.level(o.signal)])" : Self.signalText[Self.level(o.signal)],
        checked: i == at
      ) {
        withAnimation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.34)) {
          chosen = i
          open = true
        }
      }
    }
    return Menu {
      StylebaseDropdownMenu<EmptyView>.content(items, title: nil)
    } label: {
      HStack(spacing: 6) {
        Icon(data: "M5 12.5v-9M2.75 5.75 5 3.5l2.25 2.25M11 3.5v9M8.75 10.25 11 12.5l2.25-2.25", scale: scale)
          .foregroundStyle(SmartRecommendationSpec.icon(theme).resolve(scheme))
        Text("Alternatives")
          .sbText(.footnote, .medium)
          .foregroundStyle(SmartRecommendationSpec.strong(theme).resolve(scheme))
          .lineLimit(1)
      }
      .padding(EdgeInsets(top: 0, leading: 12, bottom: 0, trailing: 14))
      .frame(minHeight: m.button)
      .background(SmartRecommendationSpec.card(theme).resolve(scheme), in: shape)
      .sbShadow(SmartRecommendationSpec.shadow(theme).resolve(scheme), in: shape)
      .contentShape(shape)
      .sbHitTarget(height: m.button)
    }
    .menuStyle(.button)
    .buttonStyle(.plain)
    .fixedSize()
    .accessibilityLabel("Alternatives")
  }

  /// Any signal outside 0–3 is read as the nearest valid level
  static func level(_ s: Int) -> Int { min(3, max(0, s)) }

  /// "Incremental sync" → "incremental sync", but "AWS backup" and "S3 sync" keep their capitals
  static func lowerFirst(_ s: String) -> String {
    let chars = Array(s)
    guard chars.count > 1, chars[0].isUppercase, chars[1].isLowercase else { return s }
    return chars[0].lowercased() + String(chars.dropFirst())
  }

  /// The reason with `**bold**` set in medium weight, in the ink color
  static func styled(_ reason: String, ink: Color) -> Text {
    reason.components(separatedBy: "**").enumerated().reduce(Text("")) { text, part in
      part.offset % 2 == 1
        ? text + Text(part.element).font(SBFont.font(.footnote, .medium)).foregroundColor(ink)
        : text + Text(part.element)
    }
  }

  // MARK: - Pieces

  /// A thin line icon on the web's 16 × 16 grid
  private struct Icon: View {
    let data: String
    let scale: CGFloat
    var body: some View {
      SVGPath(data: data, viewBox: 16)
        .stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
        .frame(width: 16 * scale, height: 16 * scale)
        .accessibilityHidden(true)
    }
  }

  /// Three bars, 5, 8 and 11 tall, lit up to the level: amber when weak, blue when good, green when strong
  private struct Bars: View {
    let level: Int
    let height: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    var body: some View {
      let on: SBColor =
        switch level {
        case 1: SmartRecommendationSpec.warn(theme)
        case 2: SmartRecommendationSpec.accent(theme)
        default: SmartRecommendationSpec.ok(theme)
        }
      HStack(alignment: .bottom, spacing: 2) {
        ForEach(1...3, id: \.self) { n in
          RoundedRectangle(cornerRadius: 1)
            .fill(
              (level >= n ? on : level == 0 && n == 1 ? SmartRecommendationSpec.faint(theme) : SmartRecommendationSpec.bar(theme)).resolve(scheme)
            )
            .frame(width: 3, height: CGFloat(2 + 3 * n))
        }
      }
      .animation(.easeOut(duration: 0.26), value: level)
      .accessibilityHidden(true)
    }
  }

  /// No hover on touch: a press shows the web's hover wash over the head
  private struct Wash: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label.background(configuration.isPressed ? SmartRecommendationSpec.wash(theme).resolve(scheme) : .clear)
    }
  }

  /// Accept, the dark chip; Undo, white with the card's hairline shadow. A press scales them down a little.
  private struct ChipStyle: ButtonStyle {
    let primary: Bool
    let height: CGFloat
    let leading: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
      let pressed = configuration.isPressed
      configuration.label
        .sbText(.footnote, .medium)
        .foregroundStyle((primary ? SmartRecommendationSpec.onSolid(theme) : SmartRecommendationSpec.strong(theme)).resolve(scheme))
        .padding(EdgeInsets(top: 0, leading: leading, bottom: 0, trailing: 14))
        .frame(minHeight: height)
        .background(
          (primary ? (pressed ? SmartRecommendationSpec.solidHover(theme) : SmartRecommendationSpec.solid(theme)) : SmartRecommendationSpec.card(theme)).resolve(scheme),
          in: shape
        )
        .sbShadow(primary ? [] : (pressed ? SmartRecommendationSpec.shadowHover(theme) : SmartRecommendationSpec.shadow(theme)).resolve(scheme), in: shape)
        .scaleEffect(pressed ? 0.97 : 1)
        .animation(reduceMotion ? nil : SmartRecommendationSpec.ease(0.16), value: pressed)
        .sbHitTarget(height: height)
    }
  }
}
