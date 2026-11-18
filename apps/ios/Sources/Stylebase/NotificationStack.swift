import SwiftUI

#if canImport(UIKit)
  import UIKit
#endif

/*
 * Notification Stack – notices stacked behind each other: one white card per notice with quiet line art in its corner.
 * Only the front card can be read; the others peek out below it, a little lower and smaller each. Dismissing the front
 * card slides it away and the next one moves up – one notice at a time.
 *
 *   StylebaseNotificationStack(notices: [
 *     .init(id: "dark-mode", badge: "New", title: "Dark mode is here", text: "Every screen now follows your theme.",
 *           action: .init(label: "Try it") { openSettings() }),
 *   ]) { notice in markRead(notice.id) }
 *
 * VoiceOver reads only the front card: its badge, title (a heading), text, action and a "Dismiss …" button. Colors,
 * the touch sizes and the easing come from NotificationStackSpec, generated from the React file.
 */

public struct StylebaseNotificationStack: View {
  public struct Notice: Identifiable {
    public struct Action {
      public var label: String
      /// Leads out of the app: shows a small arrow
      public var external: Bool
      public var perform: () -> Void

      public init(label: String, external: Bool = false, perform: @escaping () -> Void = {}) {
        self.label = label
        self.external = external
        self.perform = perform
      }
    }

    public var id: String
    /// Small label in the pill, e.g. "Notice"
    public var badge: String?
    public var title: String
    public var text: String
    public var action: Action?
    /// Line art in the top-right corner
    public var pattern: NotificationStackSpec.Pattern

    public init(
      id: String, badge: String? = nil, title: String, text: String, action: Action? = nil,
      pattern: NotificationStackSpec.Pattern = .orbit
    ) {
      self.id = id
      self.badge = badge
      self.title = title
      self.text = text
      self.action = action
      self.pattern = pattern
    }
  }

  var onDismiss: ((Notice) -> Void)?

  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @State private var items: [Notice]
  @State private var leaving: Set<String> = []

  public init(notices: [Notice], onDismiss: ((Notice) -> Void)? = nil) {
    self.onDismiss = onDismiss
    _items = State(initialValue: notices)
  }

  public var body: some View {
    let visible = items.filter { !leaving.contains($0.id) }
    StackLayout {
      // Only the cards that can show are drawn – a long list stays light
      ForEach(items.filter { item in leaving.contains(item.id) || (visible.firstIndex { $0.id == item.id } ?? 3) < 3 }) { notice in
        let depth = visible.firstIndex { $0.id == notice.id }
        Card(notice: notice, depth: depth, reduceMotion: reduceMotion) { dismiss(notice) }
          .layoutValue(key: Depth.self, value: depth ?? -1)
          .zIndex(depth.map { Double(10 - $0) } ?? 10)
      }
    }
    .frame(maxWidth: 380)
    .animation(reduceMotion ? nil : NotificationStackSpec.ease(0.46), value: visible.map(\.id))
    .accessibilityElement(children: .contain)
    .accessibilityLabel("Notifications")
  }

  private func dismiss(_ notice: Notice) {
    withAnimation(reduceMotion ? nil : NotificationStackSpec.ease(0.32)) { _ = leaving.insert(notice.id) }
    onDismiss?(notice)
    Task {
      try? await Task.sleep(for: .seconds(reduceMotion ? 0 : 0.32))
      items.removeAll { $0.id == notice.id }
      leaving.remove(notice.id)
    }
  }

  /// A card's place in the stack: 0 in front, -1 while it slides away
  private struct Depth: LayoutValueKey { static let defaultValue = 0 }

  /// How far each card behind peeks out below the one in front
  private nonisolated static let peek: CGFloat = 12

  /// The front card's height sets the stack's; the cards behind line up on its bottom edge, 12 lower each (at most two),
  /// cut to the front card's height so they never show above it
  private struct StackLayout: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      let width = proposal.width ?? 380
      let depths = subviews.map { $0[Depth.self] }
      guard let front = subviews.indices.first(where: { depths[$0] == 0 }) else { return CGSize(width: width, height: 0) }
      let full = subviews[front].sizeThatFits(ProposedViewSize(width: width, height: nil)).height
      let behind = min(depths.filter { $0 > 0 }.count, 2)
      return CGSize(width: width, height: full + CGFloat(behind) * peek)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      let width = ProposedViewSize(width: bounds.width, height: nil)
      let front = subviews.first { $0[Depth.self] == 0 }.map { $0.sizeThatFits(width).height } ?? 0
      for view in subviews {
        let depth = view[Depth.self]
        let own = view.sizeThatFits(width).height
        if depth <= 0 {
          view.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: own))
        } else {
          let y = front - min(own, front) + CGFloat(min(depth, 2)) * peek
          view.place(at: CGPoint(x: bounds.minX, y: bounds.minY + y), proposal: ProposedViewSize(width: bounds.width, height: min(own, front)))
        }
      }
    }
  }

  /// One notice: art in the corner (drawn at 220 × 160 behind the body and clipped by the card, so it never adds height), the badge and close, the title, the text and the action
  private struct Card: View {
    let notice: Notice
    /// nil while it slides away
    let depth: Int?
    let reduceMotion: Bool
    let dismiss: () -> Void

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    var body: some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
      let front = depth == 0
      let behind = (depth ?? 0) > 0
      let m = NotificationStackSpec.metrics(shape: theme.shape)
      VStack(alignment: .leading, spacing: 0) {
        HStack(spacing: 8) {
          if let badge = notice.badge {
            Text(badge.uppercased())
              .font(SBFont.font(size: 10, relativeTo: .caption2, .medium))
              .tracking(0.5)
              .lineLimit(1)
              .foregroundStyle(NotificationStackSpec.text(theme).resolve(scheme))
              .frame(minHeight: 16 * scale)
              .padding(.horizontal, 6)
              .padding(.vertical, 2)
              .background(NotificationStackSpec.fill(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
          }
          Spacer(minLength: 0)
          Button(action: dismiss) {
            SVGPath(data: "m4 4 8 8M12 4l-8 8", viewBox: 16)
              .stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round))
              .frame(width: 16 * scale, height: 16 * scale)
          }
          .buttonStyle(Close(side: m.close))
          // 36 square, pulled 4 into the row above, below and to the right, as the web's negative margins do
          .padding(EdgeInsets(top: -4, leading: 0, bottom: -4, trailing: -4))
          .accessibilityLabel("Dismiss \(notice.title)")
        }
        .frame(minHeight: 28)
        .padding(.bottom, 8)

        Text(notice.title)
          .sbText(.subheadline, .medium, lineHeight: 24, snap: true)
          .foregroundStyle(NotificationStackSpec.strong(theme).resolve(scheme))
          .padding(.trailing, 4)
          .accessibilityAddTraits(.isHeader)
        Text(notice.text)
          .sbText(.footnote, snap: true)
          .foregroundStyle(NotificationStackSpec.text(theme).resolve(scheme))
          .padding(.trailing, 4)
          .frame(maxWidth: 38 * Self.ch(scale: scale), alignment: .leading)
          .padding(.top, 2)
        if let action = notice.action {
          Button(action: action.perform) {
            HStack(spacing: 6) {
              Text(action.label)
              if action.external {
                SVGPath(data: "M5 11 11 5M6 5h5v5", viewBox: 16)
                  .stroke(NotificationStackSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
                  .frame(width: 16 * scale, height: 16 * scale)
                  .accessibilityHidden(true)
              }
            }
          }
          .buttonStyle(
            SBChipButton(
              primary: false, minHeight: m.button,
              padding: EdgeInsets(top: 8, leading: 14, bottom: 8, trailing: action.external ? 12 : 14),
              fill: SBColor(light: NotificationStackSpec.card(theme).light, dark: rgba(255, 255, 255, 0.04)),
              shadows: (NotificationStackSpec.shadow(theme), NotificationStackSpec.shadowHover(theme))
            )
          )
          .padding(.top, 12)
          .accessibilityHint(action.external ? "Opens outside the app" : "")
        }
      }
      .fixedSize(horizontal: false, vertical: true)
      .multilineTextAlignment(.leading)
      .padding(EdgeInsets(top: 12, leading: 16, bottom: 16, trailing: 12))
      .frame(maxWidth: .infinity, alignment: .topLeading)
      // Cards behind show only their edge
      .opacity(front ? 1 : 0)
      .background(alignment: .topTrailing) { Art(pattern: notice.pattern).opacity(front ? 1 : 0) }
      .frame(maxHeight: .infinity, alignment: .top)
      .background(NotificationStackSpec.card(theme).resolve(scheme), in: shape)
      .clipShape(shape)
      .sbShadow(theme.shadows.card.resolve(scheme), in: shape)
      .scaleEffect(depth.map { 1 - CGFloat(min($0, 2)) * 0.05 } ?? 0.98, anchor: .bottom)
      .offset(x: depth == nil ? 40 : 0)
      .opacity(depth == nil || (depth ?? 0) > 2 ? 0 : 1)
      .animation(reduceMotion ? nil : NotificationStackSpec.ease(0.46), value: depth)
      .allowsHitTesting(front)
      .accessibilityHidden(!front)
      .accessibilityElement(children: .contain)
      .disabled(behind)
    }

    /// The width of "0" in Inter 13 – the web's 38ch
    static func ch(scale: CGFloat) -> CGFloat {
      #if canImport(UIKit)
        _ = SBFont.font(.footnote)
        if let font = UIFont(name: SBFont.Weight.regular.rawValue, size: 13 * scale) {
          return ("0" as NSString).size(withAttributes: [.font: font]).width
        }
      #endif
      return 8.2 * scale
    }
  }

  /// Quiet hairline art for the top-right corner, with one blue mark – fades out towards the text
  private struct Art: View {
    let pattern: NotificationStackSpec.Pattern

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
      let line = NotificationStackSpec.art(theme).resolve(scheme)
      let accent = NotificationStackSpec.accent(theme).resolve(scheme)
      let tint = NotificationStackSpec.accentBg(theme).resolve(scheme)
      Canvas { ctx, _ in
        let stroke = StrokeStyle(lineWidth: 0.75)
        func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path { Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)) }
        func dot(_ x: CGFloat, _ y: CGFloat) { ctx.fill(circle(x, y, 3.5), with: .color(accent)) }
        switch pattern {
        case .orbit:
          for r: CGFloat in [46, 86, 128] { ctx.stroke(circle(190, 10, r), with: .color(line), style: stroke) }
          ctx.stroke(SVGPath.parse("M60 160 220 0M0 58h220M150 0v160"), with: .color(line), style: stroke)
          dot(150, 58)
        case .grid:
          var grid = Path()
          for x: CGFloat in stride(from: 30, through: 210, by: 30) { grid.move(to: CGPoint(x: x, y: 0)); grid.addLine(to: CGPoint(x: x, y: 160)) }
          for y: CGFloat in stride(from: 20, through: 140, by: 30) { grid.move(to: CGPoint(x: 0, y: y)); grid.addLine(to: CGPoint(x: 220, y: y)) }
          ctx.stroke(grid, with: .color(line), style: stroke)
          let cell = Path(CGRect(x: 150, y: 50, width: 30, height: 30))
          ctx.fill(cell, with: .color(tint))
          ctx.stroke(cell, with: .color(line), style: stroke)
          dot(180, 50)
        case .rays:
          var rays = Path()
          for i in 0..<8 {
            let a = CGFloat(i) * .pi / 16
            rays.move(to: CGPoint(x: 210, y: 6))
            rays.addLine(to: CGPoint(x: 210 - cos(a) * 230, y: 6 + sin(a) * 230))
          }
          rays.addPath(SVGPath.parse("M120 6a90 90 0 0 0 90 90"))
          ctx.stroke(rays, with: .color(line), style: stroke)
          dot(146, 70)
        }
      }
      .frame(width: 220, height: 160)
      // radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%): an ellipse 264 × 176 from the top-right corner
      .mask {
        RadialGradient(stops: [.init(color: .black, location: 0.2), .init(color: .clear, location: 0.7)], center: .topTrailing, startRadius: 0, endRadius: 264)
          .frame(width: 264, height: 264)
          .scaleEffect(x: 1, y: 176.0 / 264, anchor: .topTrailing)
          .frame(width: 220, height: 160, alignment: .topTrailing)
      }
      .allowsHitTesting(false)
      .accessibilityHidden(true)
    }
  }

  /// A ghost icon button; a press shows the web's hover wash
  private struct Close: ButtonStyle {
    let side: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let pressed = configuration.isPressed
      configuration.label
        .foregroundStyle((pressed ? NotificationStackSpec.ink(theme) : NotificationStackSpec.icon(theme)).resolve(scheme))
        .frame(width: side, height: side)
        .background(pressed ? NotificationStackSpec.wash(theme).resolve(scheme) : .clear, in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous))
        .padding(4)
        .contentShape(Rectangle())
        .padding(-4)
    }
  }
}
