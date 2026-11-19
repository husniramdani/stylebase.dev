import CoreText
import SwiftUI

// The types the generated tokens and specs are written in, the theme that carries them through the environment,
// and the Inter font the components use.

/// A color in sRGB: 0–255 channels and an alpha from 0 to 1
public struct RGBA: Sendable, Equatable {
  public var r: Double, g: Double, b: Double, a: Double

  public func opacity(_ factor: Double) -> RGBA { RGBA(r: r, g: g, b: b, a: a * factor) }
  public var color: Color { Color(.sRGB, red: r / 255, green: g / 255, blue: b / 255, opacity: a) }
}

public func rgba(_ r: Double, _ g: Double, _ b: Double, _ a: Double) -> RGBA { RGBA(r: r, g: g, b: b, a: a) }

/// A color with a light and a dark value
public struct SBColor: Sendable, Equatable {
  public var light: RGBA
  public var dark: RGBA

  public init(light: RGBA, dark: RGBA) {
    self.light = light
    self.dark = dark
  }

  public func opacity(_ factor: Double) -> SBColor { SBColor(light: light.opacity(factor), dark: dark.opacity(factor)) }
  public func resolve(_ scheme: ColorScheme) -> Color { (scheme == .dark ? dark : light).color }
}

/// One layer of a CSS box-shadow: a blurred copy of the shape, grown by `spread` and moved by `x` and `y`
public struct SBShadow: Sendable, Equatable {
  public var x: CGFloat, y: CGFloat, blur: CGFloat, spread: CGFloat
  public var color: RGBA
}

/// Shadow layers for light and dark, the first on top as in CSS
public struct SBShadowSet: Sendable, Equatable {
  public var light: [SBShadow]
  public var dark: [SBShadow]

  public func resolve(_ scheme: ColorScheme) -> [SBShadow] { scheme == .dark ? dark : light }
}

/// The tokens every Stylebase view reads. Change any of them and pass the result to `.stylebaseTheme(_:)`.
public struct StylebaseTheme: Sendable, Equatable {
  public var colors: StylebaseColors
  public var shape: StylebaseShape
  public var shadows: StylebaseShadows

  public init(colors: StylebaseColors = .init(), shape: StylebaseShape = .init(), shadows: StylebaseShadows = .init()) {
    self.colors = colors
    self.shape = shape
    self.shadows = shadows
  }
}

extension EnvironmentValues {
  @Entry public var stylebaseTheme = StylebaseTheme()
  /// false holds Stylebase's motion still, as Reduce Motion does – for screenshots and snapshot tests
  @Entry public var stylebaseMotion = true
}

extension View {
  /// Sets the tokens for every Stylebase view inside
  public func stylebaseTheme(_ theme: StylebaseTheme) -> some View { environment(\.stylebaseTheme, theme) }

  /// false holds Stylebase's motion still, as Reduce Motion does – for screenshots and snapshot tests
  public func stylebaseMotion(_ on: Bool) -> some View { environment(\.stylebaseMotion, on) }

  /// Draws CSS-style shadow layers behind the view, in the given shape. `hollow` leaves the inside of the shape
  /// clear, as CSS draws a box-shadow, for a translucent fill that should show the page rather than the shadow.
  func sbShadow<S: InsettableShape>(_ layers: [SBShadow], in shape: S, hollow: Bool = false) -> some View {
    background {
      let shadows = ZStack {
        ForEach(Array(layers.enumerated().reversed()), id: \.offset) { _, layer in
          shape.inset(by: -layer.spread)
            .fill(layer.color.color)
            .offset(x: layer.x, y: layer.y)
            .blur(radius: layer.blur / 2)
        }
      }
      if hollow {
        shadows.mask {
          ZStack {
            Rectangle().padding(-64)
            shape.blendMode(.destinationOut)
          }
          .compositingGroup()
        }
      } else {
        shadows
      }
    }
  }
}

// MARK: - Font

/// Inter, bundled with the package, at a mobile text style that grows with Dynamic Type
public enum SBFont {
  public enum Weight: String, Sendable {
    case regular = "Inter-Regular", medium = "Inter-Medium", semibold = "Inter-SemiBold"
  }

  public static func font(_ text: SBText, _ weight: Weight = .regular) -> Font {
    _ = registered
    return .custom(weight.rawValue, size: text.size, relativeTo: text.relativeTo)
  }

  /// Inter at a fixed size, for text inside a fixed-size shape (an avatar's initials) that mustn't outgrow it
  public static func fixed(_ size: CGFloat, _ weight: Weight = .regular) -> Font {
    _ = registered
    return .custom(weight.rawValue, fixedSize: size)
  }

  /// Inter at a size off the type scale (a chip's 14pt text), grown by Dynamic Type like the given text style
  static func font(size: CGFloat, relativeTo style: Font.TextStyle, _ weight: Weight = .regular) -> Font {
    _ = registered
    return .custom(weight.rawValue, size: size, relativeTo: style)
  }

  /// Registers the bundled font files once
  private static let registered: Bool = {
    for weight in ["Regular", "Medium", "SemiBold"] {
      guard let url = Bundle.module.url(forResource: "Inter-\(weight)", withExtension: "ttf") else { continue }
      CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
    }
    return true
  }()
}

extension View {
  /// A Stylebase text style: Inter at its size and line height, both grown by Dynamic Type. `lineHeight` replaces the
  /// style's own, for a component whose lines are taller than its text style's
  public func sbText(_ text: SBText, _ weight: SBFont.Weight = .regular, lineHeight: CGFloat? = nil) -> some View {
    modifier(SBTextStyle(text: text, weight: weight, lineHeight: lineHeight))
  }

  /// The same, with the block's height a whole number of lines, as CSS lays them out: a text's own height is rounded
  /// up to a whole pixel, which adds a third of a point per text and adds up in a card of many
  func sbText(_ text: SBText, _ weight: SBFont.Weight = .regular, lineHeight: CGFloat? = nil, snap: Bool) -> some View {
    modifier(SBTextStyle(text: text, weight: weight, lineHeight: lineHeight, snap: snap))
  }
}

/// Sets the font and pads each line to the style's line height, as CSS line-height does: SwiftUI's lineSpacing only
/// adds space between lines, so a single line would otherwise be the font's own height.
private struct SBTextStyle: ViewModifier {
  let text: SBText
  let weight: SBFont.Weight
  var lineHeight: CGFloat?
  var snap = false
  @Environment(\.dynamicTypeSize) private var dynamicType

  func body(content: Content) -> some View {
    let scale = scaleFactor
    let size = text.size * scale
    // Inter's own line height: (ascender - descender) / units per em = (1984 + 494) / 2048
    let natural = size * 2478 / 2048
    let line = (lineHeight ?? text.lineHeight) * scale
    let extra = max(0, line - natural)
    let styled =
      content
      .font(SBFont.font(text, weight))
      .lineSpacing(extra)
      .padding(.vertical, extra / 2)
    if snap {
      SBSnap(step: line) { styled }
    } else {
      styled
    }
  }

  /// How much Dynamic Type grows this style, as Font.custom(_:size:relativeTo:) grows it
  private var scaleFactor: CGFloat {
    #if canImport(UIKit)
      let style: UIFont.TextStyle =
        switch text.relativeTo {
        case .caption2: .caption2
        case .caption: .caption1
        case .footnote: .footnote
        case .subheadline: .subheadline
        case .callout: .callout
        default: .body
        }
      let traits = UITraitCollection(preferredContentSizeCategory: UIContentSizeCategory(dynamicType))
      return UIFontMetrics(forTextStyle: style).scaledValue(for: 100, compatibleWith: traits) / 100
    #else
      return 1
    #endif
  }
}

/// As tall as its content rounded to the nearest whole number of steps, the content centred in it
struct SBSnap: Layout {
  var step: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    let size = view.sizeThatFits(proposal)
    return CGSize(width: size.width, height: step > 0 ? max(step, (size.height / step).rounded() * step) : size.height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    subviews.first?.place(at: CGPoint(x: bounds.minX, y: bounds.midY), anchor: .leading, proposal: ProposedViewSize(width: bounds.width, height: nil))
  }
}

// MARK: - Touch area

extension View {
  /// Grows the touch area to the platform minimum without changing the layout
  func sbHitTarget(height: CGFloat) -> some View {
    let extra = max(0, (SBMotion.hitTarget - height) / 2)
    return padding(.vertical, extra).contentShape(Rectangle()).padding(.vertical, -extra)
  }
}

// MARK: - Flow

/// Lays its views out in rows, left to right, starting a new row when the next one doesn't fit – as inline text and
/// flex-wrap do. Views marked `.sbFlowFill()` take the rest of their row, at least their own width.
struct SBFlow: Layout {
  var spacing: CGFloat = 0
  var lineSpacing: CGFloat = 0
  var alignment: VerticalAlignment = .center
  /// Centres each row in the width, as justify-content: center does
  var centered = false

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let rows = rows(proposal.width ?? .infinity, subviews)
    let width = rows.map { $0.width }.max() ?? 0
    let height = rows.map(\.height).reduce(0, +) + lineSpacing * CGFloat(max(0, rows.count - 1))
    // As wide as its widest row; a row with a filling view is as wide as the room
    return CGSize(width: width, height: height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    var y = bounds.minY
    for row in rows(bounds.width, subviews) {
      var x = bounds.minX + (centered ? max(0, bounds.width - row.width) / 2 : 0)
      for item in row.items {
        let dy: CGFloat = alignment == .top ? 0 : (row.height - item.size.height) / 2
        subviews[item.index].place(at: CGPoint(x: x, y: y + dy), proposal: ProposedViewSize(item.size))
        x += item.size.width + spacing
      }
      y += row.height + lineSpacing
    }
  }

  private struct Row {
    var items: [(index: Int, size: CGSize)] = []
    var width: CGFloat = 0
    var height: CGFloat = 0
  }

  private func rows(_ maxWidth: CGFloat, _ subviews: Subviews) -> [Row] {
    var rows: [Row] = []
    var row = Row()
    for (index, view) in subviews.enumerated() {
      // A filling view (a text field takes all the width it's offered) wraps only when its smallest width doesn't fit
      let fill = view[SBFlowFill.self]
      var size = view.sizeThatFits(ProposedViewSize(width: fill ? 0 : maxWidth, height: nil))
      size.width = min(size.width, maxWidth)
      let start = row.items.isEmpty ? 0 : row.width + spacing
      if !row.items.isEmpty && start + size.width > maxWidth {
        rows.append(row)
        row = Row()
      }
      let x = row.items.isEmpty ? 0 : row.width + spacing
      // A filling view takes what's left of its row
      if fill && maxWidth.isFinite { size.width = max(size.width, maxWidth - x) }
      row.items.append((index, size))
      row.width = x + size.width
      row.height = max(row.height, size.height)
    }
    if !row.items.isEmpty { rows.append(row) }
    return rows
  }
}

struct SBFlowFill: LayoutValueKey { static let defaultValue = false }

extension View {
  /// In an SBFlow: take the rest of the row
  func sbFlowFill() -> some View { layoutValue(key: SBFlowFill.self, value: true) }
}

// MARK: - Max height

/// As tall as its content up to `max`, as CSS max-height does: put a ScrollView inside, so only that part scrolls
/// once the content is taller
struct SBMaxHeight: Layout {
  var max: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    let natural = view.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
    return CGSize(width: proposal.width ?? natural.width, height: min(natural.height, max))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
  }
}

extension View {
  /// `sbShadow` for an opaque card whose drop shadow is wide and soft (a popover's, a dialog's): the wide layers are
  /// SwiftUI shadows of a copy of the shape hidden under the card, which also draw when a snapshot renders the layer
  /// tree (it leaves out blur filters); the thin edge layers stay `sbShadow`'s
  func sbCardShadow<S: InsettableShape>(_ layers: [SBShadow], in shape: S) -> some View {
    let soft = layers.filter { $0.blur >= 8 }
    return sbShadow(layers.filter { $0.blur < 8 }, in: shape)
      .background {
        ZStack {
          ForEach(Array(soft.enumerated()), id: \.offset) { _, layer in
            shape.inset(by: -layer.spread)
              .fill(.black)
              .shadow(color: layer.color.color, radius: layer.blur / 2, x: layer.x, y: layer.y)
          }
        }
      }
  }
}

// MARK: - Max width

/// As wide as its content up to `max`, as CSS max-width on a fit-content box does: unlike `.frame(maxWidth:)`, it
/// doesn't grow to the room it is offered
struct SBWidthCap: Layout {
  var max: CGFloat

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    let width = Swift.min(proposal.width ?? max, max)
    let size = view.sizeThatFits(ProposedViewSize(width: width, height: proposal.height))
    return CGSize(width: Swift.min(size.width, width), height: size.height)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
  }
}

// MARK: - Split row

/// Its views in one row when their own widths fit – the first at the leading edge (or with the rest, with
/// `firstLeading` false), the rest at the trailing edge – and otherwise each on a row of its own, as a wrapping flex
/// row with `margin-left: auto` does. One set of views either way, unlike ViewThatFits, so a view that changes width
/// keeps its identity and its transitions.
struct SBSplit: Layout {
  var spacing: CGFloat
  var lineSpacing: CGFloat
  var firstLeading = true

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let ideal = subviews.map { $0.sizeThatFits(.unspecified) }
    let row = rowWidth(ideal)
    if row <= (proposal.width ?? .infinity) {
      return CGSize(width: proposal.width ?? row, height: ideal.map(\.height).max() ?? 0)
    }
    let sizes = stacked(proposal.width, subviews)
    return CGSize(width: proposal.width ?? 0, height: sizes.map(\.height).reduce(0, +) + lineSpacing * CGFloat(max(0, sizes.count - 1)))
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let ideal = subviews.map { $0.sizeThatFits(.unspecified) }
    if rowWidth(ideal) <= bounds.width {
      // The trailing group, packed against the end
      var x = bounds.maxX
      for i in subviews.indices.reversed() where !(firstLeading && i == 0) {
        x -= ideal[i].width
        subviews[i].place(at: CGPoint(x: x, y: bounds.midY), anchor: .leading, proposal: ProposedViewSize(ideal[i]))
        x -= spacing
      }
      if firstLeading, let first = subviews.first {
        first.place(at: CGPoint(x: bounds.minX, y: bounds.midY), anchor: .leading, proposal: ProposedViewSize(ideal[0]))
      }
      return
    }
    var y = bounds.minY
    for (i, size) in stacked(bounds.width, subviews).enumerated() {
      let x = firstLeading && i == 0 ? bounds.minX : bounds.maxX - size.width
      subviews[i].place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
      y += size.height + lineSpacing
    }
  }

  private func rowWidth(_ sizes: [CGSize]) -> CGFloat {
    sizes.map(\.width).reduce(0, +) + spacing * CGFloat(max(0, sizes.count - 1))
  }

  private func stacked(_ width: CGFloat?, _ subviews: Subviews) -> [CGSize] {
    subviews.map { view in
      let size = view.sizeThatFits(ProposedViewSize(width: width, height: nil))
      return CGSize(width: min(size.width, width ?? size.width), height: size.height)
    }
  }
}

// MARK: - Fold

/// Shows its content at `shown` (0–1) of its natural height, or width with `.horizontal`, from the top (leading) edge,
/// as the web's `grid-template-rows: 0fr → 1fr` does. Animatable, so a part unfolds smoothly; clip it to hide the rest.
struct SBFold: Layout, Animatable {
  var shown: CGFloat
  var axis: Axis = .vertical
  var animatableData: CGFloat {
    get { shown }
    set { shown = newValue }
  }

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    guard let view = subviews.first else { return .zero }
    if axis == .horizontal {
      let size = view.sizeThatFits(ProposedViewSize(width: nil, height: proposal.height))
      return CGSize(width: size.width * shown, height: size.height)
    }
    let size = view.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
    return CGSize(width: size.width, height: size.height * shown)
  }

  func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
    let size = axis == .horizontal ? ProposedViewSize(width: nil, height: bounds.height) : ProposedViewSize(width: bounds.width, height: nil)
    subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: size)
  }
}

// MARK: - Hairline

extension View {
  /// A 0.5pt hairline on one edge that takes a whole point of the layout, as the web's 0.5px border does in Chromium
  /// (it rounds a thinner border up to one pixel)
  func hairline(_ edge: VerticalEdge, _ color: Color) -> some View {
    padding(edge == .top ? .top : .bottom, 1)
      .overlay(alignment: edge == .top ? .top : .bottom) { Rectangle().fill(color).frame(height: 0.5) }
  }
}
