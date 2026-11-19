import SwiftUI

/*
 * Dialog – a title and a quiet line, any content, the actions at the bottom and a close ×, as a Stylebase-styled sheet
 * from the bottom, the way the web shows it on a phone. AlertDialog asks to confirm one thing: Cancel and the confirm
 * button (red with `danger`), no swipe or tap outside to dismiss, and a busy button while the confirm runs.
 *
 *   Button("Rename") { renaming = true }
 *     .stylebaseDialog(isPresented: $renaming, title: "Rename agent") {
 *       StylebaseTextField("Name", text: $name)
 *     } footer: {
 *       Button("Cancel") { renaming = false }.buttonStyle(.stylebase(.secondary))
 *       Button("Save") { save(); renaming = false }.buttonStyle(.stylebase())
 *     }
 *
 *   Button("Delete") { deleting = true }
 *     .stylebaseAlertDialog(isPresented: $deleting, title: "Delete agent?", confirmLabel: "Delete agent", danger: true) {
 *       try await agent.delete()
 *     }
 *
 * The sheet is fitted to the card's height and as wide as the screen. iOS presents it modally, so VoiceOver stays
 * inside it, starts on the title, and returns to the trigger when it closes. Colors, sizes and the easing come from
 * DialogSpec, generated from the React file.
 */

extension EnvironmentValues {
  /// Inside the sheet: the sheet draws the surface and the corners, so the card leaves out its own and its shadow
  @Entry var sbInSheet = false
}

/// The dialog's card. The modifier `.stylebaseDialog` presents it; on its own it is the open card, as the snapshots show it
public struct StylebaseDialog<Content: View, Footer: View>: View {
  let title: String
  let description: String?
  let size: DialogSpec.Size
  let closeButton: Bool
  let closeLabel: String
  let onClose: () -> Void
  let content: Content
  let footer: Footer

  public init(
    _ title: String, description: String? = nil, size: DialogSpec.Size = .md, closeButton: Bool = true, closeLabel: String = "Close",
    onClose: @escaping () -> Void = {}, @ViewBuilder content: () -> Content, @ViewBuilder footer: () -> Footer
  ) {
    self.title = title
    self.description = description
    self.size = size
    self.closeButton = closeButton
    self.closeLabel = closeLabel
    self.onClose = onClose
    self.content = content()
    self.footer = footer()
  }

  public var body: some View {
    let hasBody = Content.self != EmptyView.self
    let hasFoot = Footer.self != EmptyView.self
    DialogCard(size: size) {
      DialogHead(title: title, description: description, alert: false, last: !hasBody && !hasFoot) {
        if closeButton { CloseButton(label: closeLabel, action: onClose) }
      }
      if hasBody {
        content
          .sbText(.footnote)
          .padding(EdgeInsets(top: 12, leading: 20, bottom: 20, trailing: 20))
          .frame(maxWidth: .infinity, alignment: .leading)
      }
      if hasFoot {
        // The actions at the end; they go under each other, 14 apart, when they don't fit side by side. A footer that
        // turns out empty (an `if` that's false) takes no room, as the web leaves the row out
        Padded(insets: EdgeInsets(top: hasBody ? 0 : 20, leading: 16, bottom: 16, trailing: 16)) {
          ViewThatFits(in: .horizontal) {
            HStack(spacing: DialogSpec.metrics(shape: .init()).actionGap) {
              Spacer(minLength: 0)
              footer
            }
            VStack(alignment: .trailing, spacing: DialogSpec.metrics(shape: .init()).actionRowGap) { footer }
              .frame(maxWidth: .infinity, alignment: .trailing)
          }
        }
      }
    }
  }
}

/// Asks to confirm one thing: Cancel, and the confirm button. On its own it is the open card, as the snapshots show it;
/// `.stylebaseAlertDialog` presents it
public struct StylebaseAlertDialog: View {
  let title: String
  let description: String?
  let confirmLabel: String
  let cancelLabel: String
  let danger: Bool
  let onCancel: () -> Void
  let onConfirm: () async throws -> Void

  @Environment(\.dismiss) private var dismiss
  @State private var busy = false
  @Environment(\.dynamicTypeSize) private var typeSize

  /// `onConfirm`: the button stays busy until it returns, and the dialog stays open if it throws
  public init(
    _ title: String, description: String? = nil, confirmLabel: String = "Confirm", cancelLabel: String = "Cancel", danger: Bool = false,
    onCancel: @escaping () -> Void = {}, onConfirm: @escaping () async throws -> Void
  ) {
    self.title = title
    self.description = description
    self.confirmLabel = confirmLabel
    self.cancelLabel = cancelLabel
    self.danger = danger
    self.onCancel = onCancel
    self.onConfirm = onConfirm
  }

  public var body: some View {
    let m = DialogSpec.metrics(shape: .init())
    DialogCard(size: .sm) {
      DialogHead(title: title, description: description, alert: true, last: false) { EmptyView() }
      // Side by side and as wide as each other, as on the web's phone sheet; at accessibility text sizes one under the
      // other, so a label wraps between its words instead of inside them
      let layout =
        typeSize.isAccessibilitySize
        ? AnyLayout(VStackLayout(spacing: m.actionRowGap)) : AnyLayout(HStackLayout(alignment: .top, spacing: m.actionGap))
      layout {
        Button(cancelLabel) {
          onCancel()
          dismiss()
        }
        .buttonStyle(AlertButton(tone: .plain, busy: false))
        .disabled(busy)
        Button(confirmLabel) {
          busy = true
          AccessibilityNotification.Announcement("Working").post()
          Task {
            do {
              try await onConfirm()
              busy = false
              dismiss()
            } catch {
              busy = false
            }
          }
        }
        .buttonStyle(AlertButton(tone: danger ? .danger : .primary, busy: busy))
        .allowsHitTesting(!busy)
        .accessibilityValue(busy ? "Working" : "")
      }
      .padding(EdgeInsets(top: 20, leading: 16, bottom: 16, trailing: 16))
    }
  }
}

extension View {
  /// Presents a Stylebase dialog as a sheet fitted to its height. `closeOnBackdrop` false keeps it open on a swipe down
  /// or a tap outside; the × and your footer's actions close it
  public func stylebaseDialog<C: View, F: View>(
    isPresented: Binding<Bool>, title: String, description: String? = nil, size: DialogSpec.Size = .md,
    closeOnBackdrop: Bool = true, closeButton: Bool = true, closeLabel: String = "Close",
    @ViewBuilder content: @escaping () -> C, @ViewBuilder footer: @escaping () -> F
  ) -> some View {
    sheet(isPresented: isPresented) {
      FittedSheet(dismissable: closeOnBackdrop) {
        StylebaseDialog(
          title, description: description, size: size, closeButton: closeButton, closeLabel: closeLabel,
          onClose: { isPresented.wrappedValue = false }, content: content, footer: footer)
      }
    }
  }

  /// Presents a Stylebase alert dialog as a sheet fitted to its height; only its buttons close it
  public func stylebaseAlertDialog(
    isPresented: Binding<Bool>, title: String, description: String? = nil, confirmLabel: String = "Confirm",
    cancelLabel: String = "Cancel", danger: Bool = false, onCancel: @escaping () -> Void = {},
    onConfirm: @escaping () async throws -> Void
  ) -> some View {
    sheet(isPresented: isPresented) {
      FittedSheet(dismissable: false) {
        StylebaseAlertDialog(
          title, description: description, confirmLabel: confirmLabel, cancelLabel: cancelLabel, danger: danger,
          onCancel: onCancel, onConfirm: onConfirm)
      }
    }
  }
}

// MARK: - Parts

/// The sheet: as tall as the card (it scrolls once the card is taller than the screen allows), the dialog's surface
/// and corner radius
private struct FittedSheet<Card: View>: View {
  let dismissable: Bool
  @ViewBuilder let card: () -> Card
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @State private var height: CGFloat = 200

  var body: some View {
    ScrollView {
      card()
        .environment(\.sbInSheet, true)
        .onGeometryChange(for: CGFloat.self, of: { $0.size.height }) { height = $0 }
    }
    .scrollBounceBehavior(.basedOnSize)
    .presentationDetents([.height(height)])
    .presentationBackground(DialogSpec.surface(theme).resolve(scheme))
    .presentationCornerRadius(DialogSpec.metrics(shape: theme.shape).radius)
    .presentationDragIndicator(.hidden)
    .interactiveDismissDisabled(!dismissable)
  }
}

/// The card both build on: the surface with the top corners rounded, as the web's phone sheet is; on a wide screen no
/// wider than its size
private struct DialogCard<Content: View>: View {
  let size: DialogSpec.Size
  @ViewBuilder let content: Content
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.sbInSheet) private var inSheet

  var body: some View {
    let m = DialogSpec.metrics(shape: theme.shape)
    let shape = UnevenRoundedRectangle(topLeadingRadius: m.radius, topTrailingRadius: m.radius, style: .continuous)
    let width: CGFloat =
      switch size {
      case .sm: m.widthSm
      case .md: m.widthMd
      case .lg: m.widthLg
      }
    SheetWidth(max: width) {
      VStack(alignment: .leading, spacing: 0) { content }
        .foregroundStyle(DialogSpec.ink(theme).resolve(scheme))
        .background(inSheet ? .clear : DialogSpec.surface(theme).resolve(scheme), in: shape)
        .sbCardShadow(inSheet ? [] : DialogSpec.shadow(theme).resolve(scheme), in: shape)
    }
    .accessibilityElement(children: .contain)
    .accessibilityAddTraits(inSheet ? .isModal : [])
  }
}

/// Its content inside `insets`, or nothing at all when the content has no height
private struct Padded: Layout {
  let insets: EdgeInsets
  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    let width = proposal.width.map { max(0, $0 - insets.leading - insets.trailing) }
    let size = view.sizeThatFits(ProposedViewSize(width: width, height: nil))
    guard size.height > 0 else { return CGSize(width: proposal.width ?? 0, height: 0) }
    return CGSize(width: (width ?? size.width) + insets.leading + insets.trailing, height: size.height + insets.top + insets.bottom)
  }
  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let width = max(0, bounds.width - insets.leading - insets.trailing)
    subviews.first?.place(
      at: CGPoint(x: bounds.minX + insets.leading, y: bounds.minY + insets.top), proposal: ProposedViewSize(width: width, height: nil))
  }
}

/// Full width on a phone (520 and narrower, as the web's sheet), at most the size's width on a wider screen
private struct SheetWidth: Layout {
  let max: CGFloat
  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let room = proposal.width ?? max
    let width = room <= 520 ? room : Swift.min(room, max)
    let size = subviews.first?.sizeThatFits(ProposedViewSize(width: width, height: proposal.height)) ?? .zero
    return CGSize(width: width, height: size.height)
  }
  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let width = bounds.width <= 520 ? bounds.width : Swift.min(bounds.width, max)
    subviews.first?.place(at: CGPoint(x: bounds.midX, y: bounds.minY), anchor: .top, proposal: ProposedViewSize(width: width, height: bounds.height))
  }
}

/// The title and the quiet line; the × sits on the title's first line
private struct DialogHead<Close: View>: View {
  let title: String
  let description: String?
  let alert: Bool
  /// Nothing under it: it keeps the bottom padding itself
  let last: Bool
  @ViewBuilder let close: Close
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  var body: some View {
    let hasClose = Close.self != EmptyView.self
    HStack(alignment: .top, spacing: 12) {
      VStack(alignment: .leading, spacing: 4) {
        Text(title)
          .sbText(.subheadline, .medium, snap: true)
          .foregroundStyle(DialogSpec.strong(theme).resolve(scheme))
          .accessibilityAddTraits(.isHeader)
        if let description, !description.isEmpty {
          Text(description)
            .sbText(.footnote, snap: true)
            .foregroundStyle(DialogSpec.text(theme).resolve(scheme))
        }
      }
      .fixedSize(horizontal: false, vertical: true)
      .multilineTextAlignment(.leading)
      .frame(maxWidth: .infinity, alignment: .leading)
      close
    }
    .padding(EdgeInsets(top: alert ? 20 : 16, leading: 20, bottom: last ? 16 : 0, trailing: hasClose ? 12 : 20))
  }
}

/// The ×: a quiet square, 32 on a touch screen, with a 44pt target
private struct CloseButton: View {
  let label: String
  let action: () -> Void
  @Environment(\.stylebaseTheme) private var theme
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  var body: some View {
    Button(action: action) {
      SVGPath(data: "M18 6L6.00081 17.9992M17.9992 18L6 6.00085", viewBox: 24)
        .stroke(style: StrokeStyle(lineWidth: 1.9 * scale, lineCap: .round, lineJoin: .round))
        .frame(width: 15 * scale, height: 15 * scale)
    }
    .buttonStyle(Look(side: DialogSpec.metrics(shape: theme.shape).close))
    .padding(.top, -5)
    .padding(.trailing, -2)
    .accessibilityLabel(label)
  }

  private struct Look: ButtonStyle {
    let side: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .foregroundStyle((configuration.isPressed ? DialogSpec.ink(theme) : DialogSpec.icon(theme)).resolve(scheme))
        .frame(width: side, height: side)
        .background(
          configuration.isPressed ? DialogSpec.wash(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: theme.shape.radius, style: .continuous))
        .scaleEffect(configuration.isPressed ? 0.94 : 1)
        .animation(reduceMotion ? nil : DialogSpec.ease(0.16), value: configuration.isPressed)
        .contentShape(Rectangle().inset(by: -(44 - side) / 2))
    }
  }
}

/// AlertDialog's two buttons, as wide as each other: the secondary, the dark chip and the red fill. Busy, the label
/// keeps its width and a small arc turns in its place
private struct AlertButton: ButtonStyle {
  enum Tone { case plain, primary, danger }
  let tone: Tone
  let busy: Bool
  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion

  func makeBody(configuration: Configuration) -> some View {
    let m = DialogSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius, style: .continuous)
    let pressed = configuration.isPressed && isEnabled && !busy
    let fill: SBColor =
      switch tone {
      case .plain: DialogSpec.btn(theme)
      case .primary: pressed ? DialogSpec.solidHover(theme) : DialogSpec.solid(theme)
      case .danger: pressed ? DialogSpec.dangerBgHover(theme) : DialogSpec.dangerBg(theme)
      }
    let ink: SBColor =
      switch tone {
      case .plain: DialogSpec.strong(theme)
      case .primary: DialogSpec.onSolid(theme)
      case .danger: DialogSpec.danger(theme)
      }
    configuration.label
      .sbText(.footnote, .medium, snap: true)
      .multilineTextAlignment(.center)
      .fixedSize(horizontal: false, vertical: true)
      .opacity(busy ? 0 : 1)
      .overlay {
        if busy { StylebaseSpinner(size: 14) }
      }
      .foregroundStyle(ink.resolve(scheme))
      .padding(.horizontal, 14)
      .frame(maxWidth: .infinity, minHeight: m.button)
      .background(fill.resolve(scheme), in: shape)
      .sbShadow(tone == .plain ? (pressed ? DialogSpec.btnShadowHover(theme) : DialogSpec.btnShadow(theme)).resolve(scheme) : [], in: shape)
      .opacity(isEnabled ? 1 : 0.4)
      .scaleEffect(pressed ? 0.97 : 1)
      .animation(systemReduceMotion || !motion ? nil : DialogSpec.ease(0.16), value: pressed)
      .sbHitTarget(height: m.button)
  }
}
