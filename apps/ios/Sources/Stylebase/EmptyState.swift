import SwiftUI

/*
 * Empty State – what a list, table or panel shows while there is nothing in it: an icon on a soft tile, a title, one
 * line on what will show up here, and buttons for the first step. Framed in a quiet drop area, or bare inside a panel.
 *
 *   StylebaseEmptyState("No schedules yet", text: "Schedules you create show up here, with their next run.") {
 *     Button("New schedule") { create() }.buttonStyle(.stylebase(.secondary, size: .sm))
 *   }
 *   StylebaseEmptyState("Nothing selected", text: "Pick a run on the left to see its steps.", bare: true)
 *   StylebaseEmptyState("No results", icon: .none)
 *
 * VoiceOver reads the title and the text; the tile is decoration. Colors and the tile come from EmptyStateSpec,
 * generated from the React file; the frame's phone padding (36/18/40) and the spacing are the web's.
 */

/// The glyph on an empty state's tile
public enum StylebaseEmptyStateIcon {
  /// The web's default: a file
  case file
  /// No tile at all; the title moves up
  case none
  case image(Image)
  case systemImage(String)
}

public struct StylebaseEmptyState<Actions: View>: View {
  let title: String
  var text: String?
  var icon: StylebaseEmptyStateIcon
  /// Without the frame – for a panel or page where it is the only content
  var bare: Bool
  /// Fills the height it's offered and centres itself in it – for a list or table area that keeps its size
  var tall: Bool
  let actions: Actions

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  /// The tile grows with the title, as the system's icons next to text do
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  public init(
    _ title: String, text: String? = nil, icon: StylebaseEmptyStateIcon = .file, bare: Bool = false, tall: Bool = false,
    @ViewBuilder actions: () -> Actions
  ) {
    self.title = title
    self.text = text
    self.icon = icon
    self.bare = bare
    self.tall = tall
    self.actions = actions()
  }

  public var body: some View {
    let m = EmptyStateSpec.metrics(shape: theme.shape)
    let frame = RoundedRectangle(cornerRadius: theme.shape.radiusLg + 2, style: .continuous)
    VStack(spacing: 0) {
      if let glyph {
        glyph
          .foregroundStyle(EmptyStateSpec.icon(theme).resolve(scheme))
          .frame(width: 18 * scale, height: 18 * scale)
          .frame(width: m.tile * scale, height: m.tile * scale)
          .background(EmptyStateSpec.tile(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: m.tileRadius * scale, style: .continuous))
          .padding(.bottom, 16)
          .accessibilityHidden(true)
      }
      Text(title)
        .sbText(.footnote, .medium)
        .foregroundStyle(EmptyStateSpec.title(theme).resolve(scheme))
        .accessibilityAddTraits(.isHeader)
      if let text {
        BalancedText {
          Text(text)
            .sbText(.footnote)
            .foregroundStyle(EmptyStateSpec.text(theme).resolve(scheme))
        }
        .frame(maxWidth: 430)
        .padding(.top, 4)
      }
      // 18 above the buttons, only when there are any
      ActionRow { actions }
    }
    .multilineTextAlignment(.center)
    .fixedSize(horizontal: false, vertical: true)
    // Framed: the web's padding on a phone-width screen (its max-width: 560px rule)
    .padding(.top, bare ? 0 : 36)
    .padding(.horizontal, bare ? 0 : 18)
    .padding(.bottom, bare ? 0 : 40)
    .frame(maxWidth: .infinity, maxHeight: tall ? .infinity : nil)
    .background {
      if !bare {
        frame.fill(EmptyStateSpec.frame(theme).resolve(scheme))
        frame.strokeBorder(EmptyStateSpec.line(theme).resolve(scheme), lineWidth: 0.5)
      }
    }
    .accessibilityElement(children: .contain)
  }

  private var glyph: AnyView? {
    switch icon {
    case .file: AnyView(SVGPath(data: fileGlyph).stroke(style: StrokeStyle(lineWidth: 1.9 * 18 / 24 * scale, lineCap: .round, lineJoin: .round)))
    case .none: nil
    case .image(let image): AnyView(image.resizable().scaledToFit())
    case .systemImage(let name): AnyView(Image(systemName: name).font(.system(size: 15 * scale, weight: .medium)))
    }
  }
}

extension StylebaseEmptyState where Actions == EmptyView {
  public init(_ title: String, text: String? = nil, icon: StylebaseEmptyStateIcon = .file, bare: Bool = false, tall: Bool = false) {
    self.init(title, text: text, icon: icon, bare: bare, tall: tall) { EmptyView() }
  }
}

/// The web's file glyph – Hugeicons Free (MIT, © Hugeicons, hugeicons.com), drawn with its stroke at 1.9 as the web does
private let fileGlyph = """
  M8 17H16 M8 13H12 M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 \
  20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 \
  6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 \
  2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 \
  7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z
  """

/// CSS text-wrap: balance – the text takes the narrowest width that keeps its number of lines, so the lines come out
/// about even instead of a full line and a short one
struct BalancedText: Layout {
  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let text = subviews.first else { return .zero }
    let width = balanced(text, proposal.width)
    return text.sizeThatFits(ProposedViewSize(width: width, height: nil))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    guard let text = subviews.first else { return }
    text.place(at: CGPoint(x: bounds.midX, y: bounds.minY), anchor: .top, proposal: ProposedViewSize(width: balanced(text, bounds.width), height: nil))
  }

  private func balanced(_ text: LayoutSubview, _ width: CGFloat?) -> CGFloat? {
    guard let width, width.isFinite else { return width }
    let height = text.sizeThatFits(ProposedViewSize(width: width, height: nil)).height
    // One line needs no balancing
    let single = text.sizeThatFits(.unspecified)
    if single.width <= width { return single.width }
    var low: CGFloat = 0, high = width
    while high - low > 0.5 {
      let mid = (low + high) / 2
      if text.sizeThatFits(ProposedViewSize(width: mid, height: nil)).height > height { low = mid } else { high = mid }
    }
    return ceil(high)
  }
}

/// The buttons in centred, wrapping rows, 18 under the text – or nothing at all when there are none
private struct ActionRow: Layout {
  private let flow = SBFlow(spacing: 8, lineSpacing: 8, centered: true)

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard !subviews.isEmpty else { return .zero }
    var none: Void = ()
    let size = flow.sizeThatFits(proposal: proposal, subviews: subviews, cache: &none)
    return CGSize(width: size.width, height: size.height + 18)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    guard !subviews.isEmpty else { return }
    var none: Void = ()
    let rect = CGRect(x: bounds.minX, y: bounds.minY + 18, width: bounds.width, height: bounds.height - 18)
    flow.placeSubviews(in: rect, proposal: proposal, subviews: subviews, cache: &none)
  }
}
