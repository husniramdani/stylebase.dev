import SwiftUI

/*
 * Text Area – the multi-line twin of the Text Field: a label, a box that grows with the text between minRows and
 * maxRows (then scrolls), a hint the error takes the place of, a character count and an optional button for more room.
 *
 *   StylebaseTextArea("Message", text: $message, prompt: "Write a note…", maxLength: 500)
 *
 * The box is a system vertical TextField, so the keyboard, dictation and VoiceOver editing work as usual. Sizes, colors
 * and motion come from TextAreaSpec, generated from the React file.
 */

public struct StylebaseTextArea: View {
  let label: String
  @Binding var text: String
  var prompt: String?
  var hint: String?
  /// Marks the field invalid and shows this under it, in place of the hint
  var error: String?
  /// "Optional" next to the label
  var optional: Bool
  /// Shows "12/160" under the field and stops typing at the limit
  var maxLength: Int?
  /// Height when empty, in lines
  var minRows: Int
  /// It grows with the text up to this many lines, then scrolls
  var maxRows: Int
  /// A small button in the corner that gives the field more room (expandedRows) and back
  var expandable: Bool
  var expandedRows: Int

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var reduceMotion
  @FocusState private var focused: Bool
  @State private var expanded = false
  @State private var nudge = 0
  /// The box's line height, grown by Dynamic Type like the text
  @ScaledMetric(relativeTo: .callout) private var line: CGFloat = 24

  public init(
    _ label: String, text: Binding<String>, prompt: String? = nil, hint: String? = nil, error: String? = nil,
    optional: Bool = false, maxLength: Int? = nil, minRows: Int = 3, maxRows: Int = 10, expandable: Bool = false,
    expandedRows: Int = 16
  ) {
    self.label = label
    self._text = text
    self.prompt = prompt
    self.hint = hint
    self.error = error
    self.optional = optional
    self.maxLength = maxLength
    self.minRows = minRows
    self.maxRows = maxRows
    self.expandable = expandable
    self.expandedRows = expandedRows
  }

  public var body: some View {
    let m = TextAreaSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let invalid = error != nil
    let showExpand = expandable && isEnabled
    let least = expanded ? max(expandedRows, minRows) : minRows
    let most = expanded ? max(expandedRows, maxRows) : max(maxRows, minRows)

    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .firstTextBaseline, spacing: 6) {
        Text(label)
          .sbText(.footnote, .medium)
          .foregroundStyle(TextAreaSpec.title(theme).resolve(scheme))
        if optional {
          Text("Optional")
            .sbText(.caption)
            .foregroundStyle(TextAreaSpec.subtle(theme).resolve(scheme))
        }
      }
      .accessibilityHidden(true)

      TextField(
        label, text: $text,
        prompt: prompt.map { Text($0).foregroundStyle(TextAreaSpec.faint(theme).resolve(scheme)) }, axis: .vertical
      )
      .textFieldStyle(.plain)
      .lineLimit(most)
      .focused($focused)
      .sbText(m.text, lineHeight: m.lineHeight)
      // The empty lines it keeps, at the box's line height: a vertical TextField reserves them at the font's own
      .frame(minHeight: CGFloat(least) * line * m.lineHeight / 24, alignment: .topLeading)
      .foregroundStyle(TextAreaSpec.ink(theme).resolve(scheme))
      .tint(TextAreaSpec.focus(theme).resolve(scheme))
      .padding(.leading, 10)
      // The corner button keeps clear of the text
      .padding(.trailing, showExpand ? 42 : 10)
      .padding(.vertical, 7)
      .frame(maxWidth: .infinity, alignment: .topLeading)
      .background(isEnabled ? TextAreaSpec.surface(theme).resolve(scheme) : TextAreaSpec.readonly(theme).resolve(scheme), in: shape)
      .sbShadow(edge(invalid: invalid), in: shape)
      .contentShape(shape)
      .onTapGesture { focused = true }
      .overlay(alignment: .topTrailing) {
        if showExpand { expandButton }
      }
      .modifier(Nudge(phase: nudge))
      .animation(reduceMotion ? nil : TextAreaSpec.ease(0.32), value: nudge)
      .animation(reduceMotion ? nil : .easeOut(duration: SBMotion.fast), value: focused)
      .onChange(of: text) { _, value in
        if let maxLength, value.count > maxLength { text = String(value.prefix(maxLength)) }
      }
      .onChange(of: error) { old, new in
        if new != nil && old == nil { nudge += 1 }
      }
      .accessibilityHint(error ?? hint ?? "")

      if (error ?? hint) != nil || maxLength != nil {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
          if let message = error ?? hint {
            Text(message)
              .sbText(.caption)
              .foregroundStyle((invalid ? TextAreaSpec.danger(theme) : TextAreaSpec.subtle(theme)).resolve(scheme))
              .fixedSize(horizontal: false, vertical: true)
              .id(message)
              .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -3)))
              .accessibilityHidden(true)
          }
          if let maxLength {
            Spacer(minLength: 0)
            Text("\(text.count)/\(maxLength)")
              .sbText(.caption)
              .monospacedDigit()
              .foregroundStyle((text.count >= maxLength ? TextAreaSpec.muted(theme) : TextAreaSpec.faint(theme)).resolve(scheme))
              .accessibilityLabel("\(text.count) of \(maxLength) characters")
          }
        }
        .animation(reduceMotion ? nil : TextAreaSpec.ease(0.26), value: error ?? hint)
      }
    }
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.55)
  }

  /// More room: a small ghost button in the top corner, its icon swapping with a quick scale
  private var expandButton: some View {
    Button {
      withAnimation(reduceMotion ? nil : TextAreaSpec.ease(0.3)) { expanded.toggle() }
    } label: {
      ExpandIcon(expanded: expanded)
        .stroke(TextAreaSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.6 * 16 / 24, lineCap: .round, lineJoin: .round))
        .frame(width: 16, height: 16)
        .id(expanded)
        .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.6)))
        .frame(width: 32, height: 32)
        .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .padding(4)
    .sbHitTarget(height: 32)
    .accessibilityLabel(expanded ? "Less room" : "More room")
    .accessibilityAddTraits(expanded ? .isSelected : [])
  }

  /// The hairline edge, firmer while editing; red while invalid
  private func edge(invalid: Bool) -> [SBShadow] {
    let pick = { (color: SBColor) in scheme == .dark ? color.dark : color.light }
    if !isEnabled {
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 0.5, color: scheme == .dark ? rgba(255, 255, 255, 0.12) : rgba(0, 0, 0, 0.06))]
    }
    if invalid {
      let red = pick(focused ? TextAreaSpec.dangerEdgeFocus(theme) : TextAreaSpec.dangerEdge(theme))
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 1, color: red), SBShadow(x: 0, y: 1, blur: 2, spread: 0, color: rgba(0, 0, 0, 0.05))]
    }
    return (focused ? TextAreaSpec.shadowFocus(theme) : TextAreaSpec.shadow(theme)).resolve(scheme)
  }

  /// Arrows out to the corners (more room) or in from them (less) – Hugeicons Free (MIT), on a 24 grid
  private struct ExpandIcon: Shape {
    let expanded: Bool
    func path(in rect: CGRect) -> Path {
      let k = rect.width / 24
      let p = { (x: CGFloat, y: CGFloat) in CGPoint(x: rect.minX + x * k, y: rect.minY + y * k) }
      let lines: [[(CGFloat, CGFloat)]] =
        expanded
        ? [[(14.5, 5), (14.5, 9.5), (19, 9.5)], [(14.5, 9.5), (20, 4)], [(9.5, 19), (9.5, 14.5), (5, 14.5)], [(9.5, 14.5), (4, 20)]]
        : [[(16.5, 3), (21, 3), (21, 7.5)], [(21, 3), (15, 9)], [(7.5, 21), (3, 21), (3, 16.5)], [(3, 21), (9, 15)]]
      var path = Path()
      for line in lines { path.addLines(line.map { p($0.0, $0.1) }) }
      return path
    }
  }

  /// A small shake when an error appears
  private struct Nudge: GeometryEffect {
    var progress: Double
    init(phase: Int) { self.progress = Double(phase) }
    var animatableData: Double {
      get { progress }
      set { progress = newValue }
    }
    func effectValue(size: CGSize) -> ProjectionTransform {
      let t = progress - progress.rounded(.down)
      // 0 → -3 at 30% → 2 at 65% → 0, as in the web keyframes
      let x: Double = t < 0.3 ? -3 * t / 0.3 : t < 0.65 ? -3 + 5 * (t - 0.3) / 0.35 : 2 * (1 - (t - 0.65) / 0.35)
      return ProjectionTransform(CGAffineTransform(translationX: progress == progress.rounded() ? 0 : x, y: 0))
    }
  }
}
