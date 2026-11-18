import SwiftUI

/*
 * Tips Panel – short tips, each with one action, in one white card. Taking an action marks the tip as done; only the
 * tip list scrolls (past 420pt) – the heading and the Close row stay in place. On a phone the tips sit in one column.
 *
 *   StylebaseTipsPanel(tips: [
 *     .init(id: "invite", title: "Invite your team", description: "Work on projects together.", action: "Invite",
 *           doneLabel: "Invite sent") { showInvite() },
 *   ]) { dismissTips() }
 *
 * VoiceOver reads the title as a heading and the "0/3 done" count as it changes; a taken action turns into its done
 * text, announced as a status. Colors, the button height, the list's height and the easing come from TipsPanelSpec,
 * generated from the React file.
 */

public struct StylebaseTipsPanel: View {
  public struct Tip: Identifiable {
    public var id: String
    public var title: String
    /// Short explanation, plain text
    public var description: String
    /// Button text
    public var action: String
    /// Text after the action was taken, e.g. "Enabled"; "Done" when nil
    public var doneLabel: String?
    /// Shows the action as the dark button – use once, for the most important tip
    public var primary: Bool
    public var onAction: (() -> Void)?

    public init(
      id: String, title: String, description: String, action: String, doneLabel: String? = nil, primary: Bool = false,
      onAction: (() -> Void)? = nil
    ) {
      self.id = id
      self.title = title
      self.description = description
      self.action = action
      self.doneLabel = doneLabel
      self.primary = primary
      self.onAction = onAction
    }
  }

  var title: String
  let tips: [Tip]
  var closeLabel: String
  /// Shows the Close button in the last row
  var onClose: (() -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  @State private var done: Set<String> = []
  @State private var shown = false

  public init(title: String = "Tips", tips: [Tip], closeLabel: String = "Close", onClose: (() -> Void)? = nil) {
    self.title = title
    self.tips = tips
    self.closeLabel = closeLabel
    self.onClose = onClose
  }

  /// Tips that share an id still get their own key, so marking one never marks the other
  private var keyed: [(key: String, tip: Tip)] {
    var seen: [String: Int] = [:]
    return tips.map { tip in
      let n = seen[tip.id, default: 0]
      seen[tip.id] = n + 1
      return (n == 0 ? tip.id : "\(tip.id)#\(n)", tip)
    }
  }

  public var body: some View {
    let m = TipsPanelSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    let line = TipsPanelSpec.line(theme).resolve(scheme)
    let list = keyed
    let doneCount = list.filter { done.contains($0.key) }.count
    VStack(spacing: 0) {
      let titleText = Text(title)
        .sbText(.subheadline, .medium, lineHeight: 24, snap: true)
        .foregroundStyle(TipsPanelSpec.strong(theme).resolve(scheme))
        .accessibilityAddTraits(.isHeader)
      let countText = Text("\(Self.number(doneCount))/\(Self.number(tips.count)) done")
        .sbText(.caption, snap: true)
        .monospacedDigit()
        .foregroundStyle(TipsPanelSpec.muted(theme).resolve(scheme))
        .fixedSize()
      // Side by side as on the web; with large text that doesn't fit, the count goes under the title
      ViewThatFits(in: .horizontal) {
        HStack(spacing: 12) {
          titleText.fixedSize()
          Spacer(minLength: 0)
          countText
        }
        VStack(alignment: .leading, spacing: 0) { titleText; countText }
          .frame(maxWidth: .infinity, alignment: .leading)
      }
      .padding(.vertical, 12)
      .padding(.horizontal, 16)
      .hairline(.bottom, line)

      // The only part that scrolls
      SBMaxHeight(max: m.maxHeight) {
        ScrollView {
          VStack(spacing: 8) {
            ForEach(Array(list.enumerated()), id: \.element.key) { i, item in
              tip(item.tip, done: done.contains(item.key), m: m) {
                withAnimation(reduceMotion ? nil : TipsPanelSpec.ease(0.36)) { _ = done.insert(item.key) }
                item.tip.onAction?()
              }
              .opacity(shown || reduceMotion ? 1 : 0)
              .offset(y: shown || reduceMotion ? 0 : 4)
              .animation(reduceMotion ? nil : TipsPanelSpec.ease(0.48).delay(0.08 + Double(min(i, 12)) * 0.05), value: shown)
            }
          }
          .padding(12)
        }
        .scrollBounceBehavior(.basedOnSize)
      }

      if let onClose {
        HStack {
          Spacer(minLength: 0)
          Button(closeLabel, action: onClose).buttonStyle(chip(primary: false, m: m))
        }
        .padding(8)
        .hairline(.top, line)
      }
    }
    .frame(maxWidth: 760)
    .background(TipsPanelSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(TipsPanelSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(title)
    .onAppear { shown = true }
    .onChange(of: doneCount) { _, n in
      AccessibilityNotification.Announcement("\(Self.number(n))/\(Self.number(tips.count)) done").post()
    }
  }

  /// A quiet tile: title, description, then the action or – once taken – its done text
  private func tip(_ tip: Tip, done: Bool, m: TipsPanelSpec.Metrics, action: @escaping () -> Void) -> some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg - 2, style: .continuous)
    return VStack(alignment: .leading, spacing: 0) {
      Text(tip.title)
        .sbText(.footnote, .medium, snap: true)
        .foregroundStyle(TipsPanelSpec.strong(theme).resolve(scheme))
      Text(tip.description)
        .sbText(.footnote, snap: true)
        .foregroundStyle(TipsPanelSpec.text(theme).resolve(scheme))
        .padding(.top, 2)
        .padding(.bottom, 12)
      if done {
        HStack(spacing: 6) {
          ZStack {
            Circle().fill(TipsPanelSpec.ok(theme).resolve(scheme)).padding(1.5 * scale)
            SVGPath(data: "m5.6 8.1 1.7 1.7 3.2-3.4", viewBox: 16)
              .stroke(.white, style: StrokeStyle(lineWidth: 1.3 * scale, lineCap: .round, lineJoin: .round))
          }
          .frame(width: 16 * scale, height: 16 * scale)
          .accessibilityHidden(true)
          Text(tip.doneLabel ?? "Done").sbText(.footnote, .medium, snap: true)
        }
        .foregroundStyle(TipsPanelSpec.ok(theme).resolve(scheme))
        .frame(minHeight: m.button)
        .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.94)))
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.updatesFrequently)
        .onAppear { AccessibilityNotification.Announcement(tip.doneLabel ?? "Done").post() }
      } else {
        Button(tip.action, action: action).buttonStyle(chip(primary: tip.primary, m: m))
      }
    }
    .fixedSize(horizontal: false, vertical: true)
    .multilineTextAlignment(.leading)
    .padding(12)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(done ? TipsPanelSpec.wash(theme).resolve(scheme) : .clear, in: shape)
    .overlay { shape.strokeBorder(TipsPanelSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
    .accessibilityElement(children: .contain)
  }

  private func chip(primary: Bool, m: TipsPanelSpec.Metrics) -> SBChipButton {
    SBChipButton(
      primary: primary, minHeight: m.button, padding: EdgeInsets(top: 4, leading: 10, bottom: 4, trailing: 10), pressedScale: 0.98,
      fill: TipsPanelSpec.card(theme), shadows: (TipsPanelSpec.shadow(theme), TipsPanelSpec.shadowHover(theme)))
  }

  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }
}
