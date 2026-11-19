import SwiftUI

/*
 * Profile Menu – an account card: the signed-in user, a list of actions and, optionally, the profile setup progress as
 * its last row.
 *
 *   StylebaseProfileMenu(name: "Ada Lovelace", email: "ada@stylebase.dev",
 *                        setup: .init(done: 3, total: 5, next: "Add a profile photo") { openSetup() })
 *
 * VoiceOver reads the user, then the actions as buttons in an "Account" group (a badge is read after its label), then
 * the setup progress as "Profile setup" with its count and percentage. Colors, sizes and the easing come from
 * ProfileMenuSpec, generated from the React file.
 */

public struct StylebaseProfileMenu: View {
  /// Profile Menu's own line icons, as the web file draws them
  public enum Glyph: String, CaseIterable, Sendable {
    case settings, docs, apps, logout
  }

  public struct Item: Identifiable {
    public var id: String
    public var label: String
    public var icon: Image?
    /// One of the built-in glyphs, drawn when there is no `icon`
    public var glyph: Glyph?
    /// A small pill on the right, e.g. "New"
    public var badge: String?
    public var action: () -> Void

    public init(id: String, _ label: String, icon: Image? = nil, glyph: Glyph? = nil, badge: String? = nil, action: @escaping () -> Void = {}) {
      self.id = id
      self.label = label
      self.icon = icon
      self.glyph = glyph
      self.badge = badge
      self.action = action
    }

    /// Settings, Docs, Apps (New) and Logout, with the web's glyphs
    public static var defaults: [Item] {
      [
        Item(id: "settings", "Settings", glyph: .settings),
        Item(id: "docs", "Docs", glyph: .docs),
        Item(id: "apps", "Apps", glyph: .apps, badge: "New"),
        Item(id: "logout", "Logout", glyph: .logout),
      ]
    }
  }

  public struct Setup {
    /// Steps finished so far
    public var done: Int
    public var total: Int
    /// The next open step, shown as a shortcut under the bar while steps are left
    public var next: String?
    public var onContinue: (() -> Void)?

    public init(done: Int, total: Int, next: String? = nil, onContinue: (() -> Void)? = nil) {
      self.done = done
      self.total = total
      self.next = next
      self.onContinue = onContinue
    }
  }

  let name: String
  let email: String
  let avatar: Image?
  let items: [Item]
  let setup: Setup?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  @Environment(\.dynamicTypeSize) private var typeSize
  /// One line with an ellipsis, as on the web; at accessibility text sizes the 260-wide card would cut most words, so
  /// they wrap instead
  private var lines: Int? { typeSize.isAccessibilitySize ? nil : 1 }
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  /// The bar fills once the card is on screen
  @State private var filled = false

  public init(name: String, email: String, avatar: Image? = nil, items: [Item] = Item.defaults, setup: Setup? = nil) {
    self.name = name
    self.email = email
    self.avatar = avatar
    self.items = items
    self.setup = setup
  }

  public var body: some View {
    let m = ProfileMenuSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let line = ProfileMenuSpec.line(theme).resolve(scheme)
    VStack(alignment: .leading, spacing: 0) {
      user
        .padding(EdgeInsets(top: 8, leading: 12, bottom: 10, trailing: 12))
        .frame(maxWidth: .infinity, alignment: .leading)
        .hairline(.bottom, line)
        .padding(.bottom, m.padding)
      // A long list scrolls
      SBMaxHeight(max: m.listMaxHeight) {
        ScrollView {
          VStack(spacing: 0) {
            ForEach(Array(items.enumerated()), id: \.offset) { _, item in row(item) }
          }
        }
        .scrollBounceBehavior(.basedOnSize)
      }
      .padding(.horizontal, m.padding)
      .accessibilityElement(children: .contain)
      .accessibilityLabel("Account")
      if let setup {
        progress(setup)
          .hairline(.top, line)
          .padding(.top, m.padding)
      } else {
        Spacer().frame(height: m.padding)
      }
    }
    .padding(.top, m.padding)
    .frame(maxWidth: m.maxWidth)
    .background(ProfileMenuSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbCardShadow(ProfileMenuSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .onAppear {
      if reduceMotion {
        filled = true
      } else {
        withAnimation(ProfileMenuSpec.ease(0.9).delay(0.15)) { filled = true }
      }
    }
  }

  // MARK: User

  private var user: some View {
    let m = ProfileMenuSpec.metrics(shape: theme.shape)
    let shown = name.trimmingCharacters(in: .whitespaces)
    return HStack(spacing: 10) {
      Group {
        if let avatar {
          avatar.resizable().scaledToFill()
        } else {
          DefaultAvatar().foregroundStyle(ProfileMenuSpec.accent(theme).resolve(scheme))
        }
      }
      .frame(width: m.avatar, height: m.avatar)
      .clipShape(Circle())
      .accessibilityHidden(true)
      VStack(alignment: .leading, spacing: 0) {
        if !shown.isEmpty {
          Text(shown)
            .sbText(.footnote, .medium, snap: lines != nil)
            .foregroundStyle(ProfileMenuSpec.strong(theme).resolve(scheme))
            .lineLimit(lines)
        }
        Text(email)
          .sbText(.caption, snap: lines != nil)
          .foregroundStyle(ProfileMenuSpec.muted(theme).resolve(scheme))
          .lineLimit(lines)
      }
    }
    .accessibilityElement(children: .combine)
  }

  // MARK: Actions

  private func row(_ item: Item) -> some View {
    let m = ProfileMenuSpec.metrics(shape: theme.shape)
    return Button(action: item.action) {
      HStack(spacing: 10) {
        Group {
          if let icon = item.icon {
            icon.resizable().scaledToFit()
          } else if let glyph = item.glyph {
            SVGPath(data: Self.paths[glyph] ?? "", viewBox: 24)
              .stroke(style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
          }
        }
        .foregroundStyle(ProfileMenuSpec.icon(theme).resolve(scheme))
        .frame(width: 16 * scale, height: 16 * scale)
        .accessibilityHidden(true)
        // At accessibility text sizes the badge goes under the label, so neither is cut
        let labelAndBadge =
          typeSize.isAccessibilitySize
          ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4)) : AnyLayout(HStackLayout(spacing: 10))
        labelAndBadge {
          Text(item.label)
            .sbText(.footnote)
            .foregroundStyle(ProfileMenuSpec.ink(theme).resolve(scheme))
            .lineLimit(lines)
            .frame(maxWidth: .infinity, alignment: .leading)
          if let badge = item.badge {
            Text(badge)
              .sbText(.caption2, .medium, lineHeight: 18)
              .foregroundStyle(ProfileMenuSpec.badge(theme).resolve(scheme))
              .lineLimit(1)
              .fixedSize()
              .padding(.horizontal, 6)
              .background(ProfileMenuSpec.badgeWash(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
          }
        }
      }
      .padding(.horizontal, 8)
      .frame(maxWidth: .infinity, minHeight: m.item)
      .contentShape(Rectangle())
    }
    .buttonStyle(Press(radius: m.rowRadius))
  }

  // MARK: Setup

  private func progress(_ setup: Setup) -> some View {
    let m = ProfileMenuSpec.metrics(shape: theme.shape)
    let total = max(0, setup.total)
    let done = min(total, max(0, setup.done))
    let ratio = total > 0 ? CGFloat(done) / CGFloat(total) : 0
    let next = done < total ? setup.next : nil
    return VStack(alignment: .leading, spacing: 0) {
      VStack(alignment: .leading, spacing: 0) {
        HStack(spacing: 8) {
          Text("Profile setup")
            .sbText(.caption, .medium, snap: true)
            .foregroundStyle(ProfileMenuSpec.text(theme).resolve(scheme))
          Spacer(minLength: 0)
          Text("\(Self.number(done))/\(Self.number(total))")
            .sbText(.caption, snap: true)
            .monospacedDigit()
            .foregroundStyle(ProfileMenuSpec.muted(theme).resolve(scheme))
        }
        Capsule()
          .fill(ProfileMenuSpec.track(theme).resolve(scheme))
          .frame(height: m.track)
          .overlay(alignment: .leading) {
            Capsule()
              .fill(ProfileMenuSpec.accent(theme).resolve(scheme))
              .scaleEffect(x: filled || reduceMotion ? ratio : 0, y: 1, anchor: .leading)
          }
          .clipShape(Capsule())
          .padding(.top, 8)
      }
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("Profile setup")
      .accessibilityValue("\(Self.number(done)) of \(Self.number(total)), \(Int((ratio * 100).rounded()))%")
      if let next {
        Button { setup.onContinue?() } label: {
          HStack(spacing: 8) {
            (Text("Next:").foregroundStyle(ProfileMenuSpec.muted(theme).resolve(scheme)) + Text(" \(next)"))
              .sbText(.footnote)
              .foregroundStyle(ProfileMenuSpec.ink(theme).resolve(scheme))
              .lineLimit(lines)
              .frame(maxWidth: .infinity, alignment: .leading)
            SVGPath(data: "M5 12h14M13 6l6 6-6 6", viewBox: 24)
              .stroke(ProfileMenuSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
              .frame(width: 16 * scale, height: 16 * scale)
              .accessibilityHidden(true)
          }
          .padding(.horizontal, 8)
          .frame(maxWidth: .infinity, minHeight: m.next)
          .contentShape(Rectangle())
        }
        .buttonStyle(Press(radius: m.rowRadius, fill: ProfileMenuSpec.wash(theme)))
        .padding(.horizontal, -8)
        .padding(.top, 6)
      }
    }
    .padding(EdgeInsets(top: 10, leading: 12, bottom: next == nil ? 12 : 6, trailing: 12))
  }

  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en"))) }

  // MARK: Parts

  /// The web's glyphs, on a 24 grid; its circles and rounded squares written as paths
  static let paths: [Glyph: String] = [
    .settings: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z",
    .docs: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8",
    .apps: "M4.5 3h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3ZM4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14ZM15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5ZM17.5 3v7M14 6.5h7",
    .logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  ]

  /// A person on a soft disc, in the foreground style
  private struct DefaultAvatar: View {
    var body: some View {
      ZStack {
        Circle().opacity(0.1)
        SVGPath(data: "M24.75 16a4.75 4.75 0 1 1-9.5 0a4.75 4.75 0 1 1 9.5 0Z", viewBox: 40).fill()
        SVGPath(data: "M11.5 28.25c.9-4 4.3-6.75 8.5-6.75s7.6 2.75 8.5 6.75c.15.7-.4 1.25-1.1 1.25H12.6c-.7 0-1.25-.55-1.1-1.25Z", viewBox: 40).fill()
      }
    }
  }

  /// A row: a subtle fill while pressed
  private struct Press: ButtonStyle {
    let radius: CGFloat
    var fill: SBColor? = nil
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .background(
          configuration.isPressed ? (fill ?? ProfileMenuSpec.hover(theme)).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
  }
}
