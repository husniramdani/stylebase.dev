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
}

extension View {
  /// Sets the tokens for every Stylebase view inside
  public func stylebaseTheme(_ theme: StylebaseTheme) -> some View { environment(\.stylebaseTheme, theme) }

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
}

/// Sets the font and pads each line to the style's line height, as CSS line-height does: SwiftUI's lineSpacing only
/// adds space between lines, so a single line would otherwise be the font's own height.
private struct SBTextStyle: ViewModifier {
  let text: SBText
  let weight: SBFont.Weight
  var lineHeight: CGFloat?
  @Environment(\.dynamicTypeSize) private var dynamicType

  func body(content: Content) -> some View {
    let scale = scaleFactor
    let size = text.size * scale
    // Inter's own line height: (ascender - descender) / units per em = (1984 + 494) / 2048
    let natural = size * 2478 / 2048
    let extra = max(0, (lineHeight ?? text.lineHeight) * scale - natural)
    return content
      .font(SBFont.font(text, weight))
      .lineSpacing(extra)
      .padding(.vertical, extra / 2)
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

// MARK: - Touch area

extension View {
  /// Grows the touch area to the platform minimum without changing the layout
  func sbHitTarget(height: CGFloat) -> some View {
    let extra = max(0, (SBMotion.hitTarget - height) / 2)
    return padding(.vertical, extra).contentShape(Rectangle()).padding(.vertical, -extra)
  }
}
