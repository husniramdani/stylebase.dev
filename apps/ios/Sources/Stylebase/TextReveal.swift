import SwiftUI

/*
 * Text Reveal – when the text appears it arrives piece by piece, word by word or letter by letter, each piece fading
 * in out of a soft blur while it rises a little, one after another.
 *
 *   StylebaseTextReveal("Ship the interface people already know.", style: .body)
 *   StylebaseTextReveal("Hello there", by: .char)
 *
 * VoiceOver reads the whole sentence at once; with Reduce Motion the text is simply there. Motion values come from
 * TextRevealSpec, generated from the React file.
 */

public struct StylebaseTextReveal: View {
  let text: String
  var by: TextRevealSpec.By
  var style: SBText
  var weight: SBFont.Weight
  /// Seconds between two pieces
  var stagger: Double
  /// Seconds before the first piece
  var delay: Double
  /// Seconds each piece takes to arrive
  var duration: Double

  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @State private var shown = false

  public init(
    _ text: String, by: TextRevealSpec.By = .word, style: SBText = .body, weight: SBFont.Weight = .regular,
    stagger: Double = 0.04, delay: Double = 0, duration: Double = 0.7
  ) {
    self.text = text
    self.by = by
    self.style = style
    self.weight = weight
    self.stagger = stagger
    self.delay = delay
    self.duration = duration
  }

  /// Words, or words split into letters (whole characters, so an emoji or a Thai syllable stays one piece). A word's
  /// letters stay together on one line
  private var words: [[String]] {
    text.split(whereSeparator: \.isWhitespace).map { word in by == .word ? [String(word)] : word.map(String.init) }
  }

  public var body: some View {
    let still = reduceMotion || shown
    SBFlow(alignment: .top) {
      ForEach(Array(words.enumerated()), id: \.offset) { w, pieces in
        let first = words[..<w].map(\.count).reduce(0, +)
        HStack(spacing: 0) {
          ForEach(Array(pieces.enumerated()), id: \.offset) { p, piece in
            Text(piece)
              .sbText(style, weight)
              .opacity(still ? 1 : 0)
              .blur(radius: still ? 0 : TextRevealSpec.blur(scheme) / 2)
              .offset(y: still ? 0 : TextRevealSpec.rise * style.size)
              .animation(
                reduceMotion ? nil : TextRevealSpec.ease(duration).delay(delay + Double(first + p) * stagger), value: shown)
          }
          // The space after a word belongs to it, so lines break between words as text does
          if w < words.count - 1 { Text(" ").sbText(style, weight) }
        }
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(text)
    .onAppear { shown = true }
  }
}
