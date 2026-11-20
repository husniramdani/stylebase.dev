import SwiftUI

/*
 * Tag Input – a field that turns what you type into chips: return or a comma adds one, each chip has a small ×, and
 * the chips wrap onto new lines as the box grows with them. A label above, a hint or error under it and a "2/5" count.
 *
 *   StylebaseTagInput("Invite", tags: $emails, placeholder: "Add people…", avatar: true, splitOnSpace: true) { email in
 *     email.contains("@") ? nil : "Enter a full email address"
 *   }
 *
 * Sizes, colors and motion come from TagInputSpec, generated from the React file.
 */

public struct StylebaseTagInput: View {
  let label: String
  @Binding var tags: [String]
  var placeholder: String
  var hint: String?
  /// Marks the field invalid and shows this under it
  var error: String?
  /// "Optional" next to the label
  var optional: Bool
  /// At most this many chips; shows "2/5" under the field
  var max: Int?
  /// A small circle with the first letter on every chip, e.g. for people
  var avatar: Bool
  /// Also split on spaces – right for emails and single words, wrong for names with spaces
  var splitOnSpace: Bool
  /// Checks a value before it becomes a chip: nil to accept, or a message that says what's wrong
  var validate: ((String) -> String?)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @FocusState private var focused: Bool
  @State private var draft = ""
  @State private var problem: String?
  @ScaledMetric(relativeTo: .callout) private var scale: CGFloat = 1

  public init(
    _ label: String, tags: Binding<[String]>, placeholder: String = "Add…", hint: String? = nil, error: String? = nil,
    optional: Bool = false, max: Int? = nil, avatar: Bool = false, splitOnSpace: Bool = false,
    validate: ((String) -> String?)? = nil
  ) {
    self.label = label
    self._tags = tags
    self.placeholder = placeholder
    self.hint = hint
    self.error = error
    self.optional = optional
    self.max = max
    self.avatar = avatar
    self.splitOnSpace = splitOnSpace
    self.validate = validate
  }

  private var full: Bool { max.map { tags.count >= $0 } ?? false }

  public var body: some View {
    let m = TagInputSpec.metrics(shape: theme.shape)
    let shape = RoundedRectangle(cornerRadius: m.radius, style: .continuous)
    let shownError = error ?? problem
    let invalid = shownError != nil
    let message = shownError ?? hint

    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .firstTextBaseline, spacing: 6) {
        Text(label).sbText(.footnote, .medium).foregroundStyle(TagInputSpec.title(theme).resolve(scheme))
        if optional { Text("Optional").sbText(.caption).foregroundStyle(TagInputSpec.subtle(theme).resolve(scheme)) }
      }
      .accessibilityHidden(true)

      SBFlow(spacing: m.columnGap, lineSpacing: m.rowGap) {
        // Keyed by the tag, as the web's key={t}, so a removed chip leaves instead of the last one
        ForEach(Array(tags.enumerated()), id: \.element) { i, tag in
          chip(tag, at: i, m: m)
        }
        if !full {
          TextField(label, text: $draft, prompt: Text(tags.isEmpty ? placeholder : "Add more…").foregroundStyle(TagInputSpec.faint(theme).resolve(scheme)))
            .textFieldStyle(.plain)
            .focused($focused)
            .font(SBFont.font(m.text))
            .foregroundStyle(TagInputSpec.ink(theme).resolve(scheme))
            .tint(TagInputSpec.focus(theme).resolve(scheme))
            #if os(iOS)
              .textInputAutocapitalization(.never)
            #endif
            .autocorrectionDisabled()
            .submitLabel(.done)
            .onSubmit { add(draft); focused = true }
            .onChange(of: draft) { _, value in
              let separators: Set<Character> = splitOnSpace ? [",", " ", "\n"] : [",", "\n"]
              if value.contains(where: { separators.contains($0) }) { add(value) }
              else if problem != nil { problem = nil }
            }
            .padding(.horizontal, 6)
            .frame(minWidth: 80, minHeight: m.chip * scale)
            .sbFlowFill()
            .accessibilityHint(message ?? "")
        }
      }
      .padding(m.padding)
      .frame(maxWidth: .infinity, minHeight: m.height * scale, alignment: .leading)
      .background(TagInputSpec.surface(theme).resolve(scheme), in: shape)
      .sbShadow(edge(invalid: invalid), in: shape)
      .contentShape(shape)
      .onTapGesture { focused = true }
      .animation(reduceMotion ? nil : TagInputSpec.ease(0.22), value: tags)

      if message != nil || max != nil {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
          if let message {
            Text(message)
              .sbText(.caption)
              .foregroundStyle((invalid ? TagInputSpec.danger(theme) : TagInputSpec.subtle(theme)).resolve(scheme))
              .fixedSize(horizontal: false, vertical: true)
              .id(message)
              .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -3)))
              .accessibilityHidden(true)
          }
          if let max {
            Spacer(minLength: 0)
            Text("\(tags.count)/\(max)")
              .sbText(.caption)
              .monospacedDigit()
              .foregroundStyle((full ? TagInputSpec.muted(theme) : TagInputSpec.faint(theme)).resolve(scheme))
              .accessibilityLabel("\(tags.count) of \(max)")
          }
        }
        .animation(reduceMotion ? nil : TagInputSpec.ease(0.26), value: message)
      }
    }
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.55)
  }

  private func chip(_ tag: String, at i: Int, m: TagInputSpec.Metrics) -> some View {
    HStack(spacing: 5) {
      if avatar {
        Text(tag.first.map { String($0).uppercased() } ?? "")
          .font(SBFont.fixed(10, .medium))
          .foregroundStyle(TagInputSpec.muted(theme).resolve(scheme))
          .frame(width: 18, height: 18)
          .background(TagInputSpec.avatar(theme).resolve(scheme), in: Circle())
      }
      Text(tag)
        .font(SBFont.font(size: 14, relativeTo: .callout))
        .lineLimit(1)
        .truncationMode(.tail)
        .foregroundStyle(TagInputSpec.ink(theme).resolve(scheme))
      if isEnabled {
        Button {
          tags.remove(at: i)
        } label: {
          Image(systemName: "xmark").font(.system(size: 8, weight: .semibold))
            .foregroundStyle(TagInputSpec.subtle(theme).resolve(scheme))
            .frame(width: m.remove, height: m.remove)
            // A 48pt touch area around it (remove - 2 × removeInset), which the gaps and the box's padding leave room
            // for; the negative padding keeps its place in the chip at the × size, as on the web
            .padding(-m.removeInset)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .padding(m.removeInset)
        .accessibilityLabel("Remove \(tag)")
      }
    }
    .padding(.leading, avatar ? 3 : 8)
    .padding(.trailing, isEnabled ? m.chipEnd : 8)
    .frame(minHeight: m.chip * scale)
    .background(TagInputSpec.chip(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: 5, style: .continuous))
    .overlay(RoundedRectangle(cornerRadius: 5, style: .continuous).strokeBorder(TagInputSpec.chipEdge(theme).resolve(scheme), lineWidth: 0.5))
    .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.85)))
    .accessibilityElement(children: .combine)
  }

  /// Splits what was typed into chips: trimmed, without repeats, up to max; the first one that fails the check stays
  /// in the field with its message
  private func add(_ text: String) {
    let separators: Set<Character> = splitOnSpace ? [",", " ", "\n"] : [",", "\n"]
    var rest: [String] = []
    for piece in text.split(whereSeparator: { separators.contains($0) }).map({ $0.trimmingCharacters(in: .whitespaces) }) {
      guard !piece.isEmpty, !tags.contains(piece) else { continue }
      if let max, tags.count >= max { rest.append(piece); continue }
      if let message = validate?(piece) {
        problem = message
        rest.append(piece)
        continue
      }
      tags.append(piece)
    }
    draft = rest.joined(separator: ", ")
  }

  /// The hairline edge, firmer while typing; red while invalid
  private func edge(invalid: Bool) -> [SBShadow] {
    if invalid {
      let red = TagInputSpec.dangerEdge(theme)
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 1, color: scheme == .dark ? red.dark : red.light), SBShadow(x: 0, y: 1, blur: 2, spread: 0, color: rgba(0, 0, 0, 0.05))]
    }
    return (focused ? TagInputSpec.shadowFocus(theme) : TagInputSpec.shadow(theme)).resolve(scheme)
  }
}
