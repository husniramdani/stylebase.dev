import SwiftUI

/*
 * Popover – a small card attached to its trigger: a short form, a few settings, an explanation. It is the system
 * popover, kept a popover on iPhone too, so iOS places it, points its arrow at the trigger, dismisses it on a tap
 * outside and returns VoiceOver to the trigger; the content sits in the Stylebase card.
 *
 *   Button("Schedule") { showing = true }
 *     .stylebasePopover(isPresented: $showing, title: "Schedule", description: "The digest runs on its own.") {
 *       Text("Every Monday at 9:00, in your time zone.")
 *     }
 *
 * Without a width it fits its content up to 360. VoiceOver reads the title as a heading, then the description and the
 * content. Colors, sizes and the easing come from PopoverSpec, generated from the React file.
 */

extension EnvironmentValues {
  /// Inside the system popover: it draws the surface, the corners and the shadow, so the card leaves out its own
  @Entry var sbInPopover = false
}

/// The popover's card on its own: the modifier `.stylebasePopover` shows it in the system popover; the snapshots and
/// any inline use show it as a card
public struct StylebasePopoverCard<Content: View>: View {
  let title: String?
  let description: String?
  let width: CGFloat?
  let content: Content

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.sbInPopover) private var inPopover

  /// `width` in points, padding included; without it the card fits its content up to 360
  public init(title: String? = nil, description: String? = nil, width: CGFloat? = nil, @ViewBuilder content: () -> Content) {
    self.title = title
    self.description = description
    self.width = width
    self.content = content()
  }

  public var body: some View {
    let m = PopoverSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let hasHead = (title?.isEmpty == false) || (description?.isEmpty == false)
    let hasContent = Content.self != EmptyView.self
    let card = VStack(alignment: .leading, spacing: 0) {
      if hasHead {
        VStack(alignment: .leading, spacing: 2) {
          if let title, !title.isEmpty {
            Text(title)
              .sbText(m.text, .medium, snap: true)
              .foregroundStyle(PopoverSpec.strong(theme).resolve(scheme))
              .accessibilityAddTraits(.isHeader)
          }
          if let description, !description.isEmpty {
            Text(description)
              .sbText(.footnote, lineHeight: 18, snap: true)
              .foregroundStyle(PopoverSpec.muted(theme).resolve(scheme))
          }
        }
        .padding(.bottom, hasContent ? m.headGap : 0)
      }
      content
        .sbText(m.text, snap: true)
        .foregroundStyle(PopoverSpec.ink(theme).resolve(scheme))
    }
    .fixedSize(horizontal: false, vertical: true)
    .multilineTextAlignment(.leading)
    .padding(m.padding)
    Group {
      if let width {
        card.frame(width: width, alignment: .leading)
      } else {
        SBWidthCap(max: 360) { card }
      }
    }
    .background(inPopover ? .clear : PopoverSpec.surface(theme).resolve(scheme), in: shape)
    .sbCardShadow(inPopover ? [] : PopoverSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
  }
}

extension View {
  /// Shows a Stylebase popover attached to this view, on `side` of it; it stays a popover on iPhone
  public func stylebasePopover<C: View>(
    isPresented: Binding<Bool>, title: String? = nil, description: String? = nil, side: PopoverSpec.Side = .bottom,
    width: CGFloat? = nil, @ViewBuilder content: @escaping () -> C
  ) -> some View {
    // The arrow sits on the card's edge that faces the trigger
    let edge: Edge =
      switch side {
      case .bottom: .top
      case .top: .bottom
      case .right: .leading
      case .left: .trailing
      }
    return popover(isPresented: isPresented, arrowEdge: edge) {
      PopoverSheet { StylebasePopoverCard(title: title, description: description, width: width, content: content) }
    }
  }
}

private struct PopoverSheet<Card: View>: View {
  @ViewBuilder let card: () -> Card
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    card()
      .environment(\.sbInPopover, true)
      .presentationCompactAdaptation(.popover)
      .presentationBackground(PopoverSpec.surface(theme).resolve(scheme))
  }
}
