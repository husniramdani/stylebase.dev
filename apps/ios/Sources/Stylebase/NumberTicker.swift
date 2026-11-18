import SwiftUI

/*
 * Number Ticker – animated numbers like an odometer. Every digit is a small column that rolls to its new value: up
 * when the number grows, down when it shrinks. It counts in from zero when it first appears. The format style decides
 * currency signs, separators and percent signs, which stay put while only the digits move.
 *
 *   StylebaseNumberTicker(revenue, format: .currency(code: "USD"))
 *   StylebaseNumberTicker(share, format: .percent, style: .footnote)
 *
 * VoiceOver reads the whole number. Motion values come from NumberTickerSpec, generated from the React file.
 */

public struct StylebaseNumberTicker: View {
  let value: Double
  let formatted: (Double) -> String
  var style: SBText
  var weight: SBFont.Weight
  /// Seconds a roll takes
  var duration: Double
  /// Seconds before the first count-in
  var delay: Double
  /// Count in from zero when it first appears; false starts at the value
  var countIn: Bool

  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  /// Where each digit column is, keyed from the right so the ones column keeps its place when the number grows
  @State private var positions: [Int: Double] = [:]
  @State private var previous: Double?

  public init<F: FormatStyle>(
    _ value: Double, format: F, style: SBText = .body, weight: SBFont.Weight = .regular, duration: Double = 0.9,
    delay: Double = 0, countIn: Bool = true
  ) where F.FormatInput == Double, F.FormatOutput == String {
    self.value = value
    self.formatted = { format.format($0) }
    self.style = style
    self.weight = weight
    self.duration = duration
    self.delay = delay
    self.countIn = countIn
  }

  /// A whole number in the reader's own format, e.g. 48,240
  public init(
    _ value: Double, style: SBText = .body, weight: SBFont.Weight = .regular, duration: Double = 0.9, delay: Double = 0,
    countIn: Bool = true
  ) {
    self.init(value, format: FloatingPointFormatStyle<Double>.number, style: style, weight: weight, duration: duration, delay: delay, countIn: countIn)
  }

  /// No data yet (NaN or ∞) shows a dash instead of the raw word
  private var text: String { value.isFinite ? formatted(value) : "–" }

  /// The characters, each digit with its column key counted from the right
  private var parts: [(key: Int?, char: Character)] {
    var digit = 0
    return text.reversed().map { c -> (key: Int?, char: Character) in
      if let _ = c.wholeNumberValue, c.isASCII {
        defer { digit += 1 }
        return (digit, c)
      }
      return (nil, c)
    }.reversed()
  }

  public var body: some View {
    HStack(spacing: 0) {
      ForEach(Array(parts.enumerated()), id: \.offset) { _, part in
        if let key = part.key {
          Column(position: positions[key] ?? Double(part.char.wholeNumberValue!), style: style, weight: weight)
        } else {
          Text(String(part.char)).sbText(style, weight)
        }
      }
    }
    .monospacedDigit()
    .fixedSize()
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(text)
    .accessibilityAddTraits(.updatesFrequently)
    .onAppear {
      guard countIn && !reduceMotion else { return roll(animated: false) }
      positions = Dictionary(uniqueKeysWithValues: parts.compactMap { $0.key.map { ($0, 0.0) } })
      DispatchQueue.main.asyncAfter(deadline: .now() + delay) { roll(animated: true) }
    }
    .onChange(of: text) { roll(animated: !reduceMotion) }
  }

  /// Rolls every column to its digit: up when the number grew, down when it shrank (the same value keeps the direction)
  private func roll(animated: Bool) {
    let up = previous.map { value >= $0 } ?? true
    previous = value
    var next: [Int: Double] = [:]
    for part in parts {
      guard let key = part.key, let digit = part.char.wholeNumberValue else { continue }
      let from = positions[key] ?? 0
      let delta = up ? mod10(Double(digit) - from) : -mod10(from - Double(digit))
      next[key] = from + delta
    }
    // easeOutQuart, as the web's 1 - (1 - t)^4
    withAnimation(animated ? .timingCurve(0.25, 1, 0.5, 1, duration: duration) : nil) { positions = next }
  }

  /// One digit: a stack of 0–9 and a trailing 0, so 9 → 0 rolls on without a jump, seen through a window one line tall
  private struct Column: View {
    let position: Double
    let style: SBText
    let weight: SBFont.Weight

    var body: some View {
      Text("0").sbText(style, weight).hidden()
        .overlay(alignment: .top) {
          GeometryReader { box in
            VStack(spacing: 0) {
              ForEach(0..<11, id: \.self) { n in
                Text("\(n % 10)").sbText(style, weight).frame(width: box.size.width, height: box.size.height)
              }
            }
            .modifier(Roll(position: position, cell: box.size.height))
          }
        }
        .clipped()
        // Soft top and bottom edges while digits pass through
        .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.14), .init(color: .black, location: 0.86), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom))
    }
  }

  /// Moves the stack to a position; animating the position (not the offset) lets 9 → 10 wrap round to 0
  private struct Roll: GeometryEffect {
    var position: Double
    let cell: CGFloat
    var animatableData: Double {
      get { position }
      set { position = newValue }
    }
    func effectValue(size: CGSize) -> ProjectionTransform {
      ProjectionTransform(CGAffineTransform(translationX: 0, y: -mod10(position) * cell))
    }
  }
}

private func mod10(_ n: Double) -> Double { (n.truncatingRemainder(dividingBy: 10) + 10).truncatingRemainder(dividingBy: 10) }
