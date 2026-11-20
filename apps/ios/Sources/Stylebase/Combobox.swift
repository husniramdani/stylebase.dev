import SwiftUI

/*
 * Combobox – pick one option, or several, from a list you can search: a field in the Text Field's look (a label above,
 * "Optional" beside it, a hint or the error under it with a red edge, a chevron) that opens the list in a sheet.
 *
 *   StylebaseCombobox("Framework", selection: $framework, options: [
 *     .init(value: "next", label: "Next.js"),
 *     .init(value: "astro", label: "Astro"),
 *   ], placeholder: "Search frameworks", clearable: true)
 *
 *   StylebaseCombobox("Reviewers", selection: $reviewers, options: people)   // [String]: each pick is a chip
 *
 * The open list is a system sheet, as iPhone users expect for a long list to search: a search field, the options
 * under their group headings, a check on the chosen ones. Picking one value closes it; with several, rows toggle and
 * Done closes it. Disabled comes from .disabled(). There is no generated spec: the sizes are the web's touch values.
 */

public struct StylebaseCombobox: View {
  public struct Option: Identifiable, Hashable {
    public var value: String
    public var label: String
    /// Consecutive options with the same group share one heading
    public var group: String?
    public var disabled: Bool
    public var id: String { value }

    public init(value: String, label: String, group: String? = nil, disabled: Bool = false) {
      self.value = value
      self.label = label
      self.group = group
      self.disabled = disabled
    }
  }

  let label: String?
  let single: Binding<String?>?
  let several: Binding<[String]>?
  let options: [Option]
  let placeholder: String
  let hint: String?
  /// Marks the field invalid and shows this under it, in place of the hint
  let error: String?
  /// "Optional" next to the label
  let optional: Bool
  /// An × that clears the value (one value only)
  let clearable: Bool
  /// Shown in the list when nothing matches the search
  let emptyText: String
  /// Names the field when there is no label
  let accessibilityLabel: String?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  /// The icons grow with Dynamic Type, like the text next to them
  @ScaledMetric(relativeTo: .callout) private var scale: CGFloat = 1
  @State private var open = false
  @State private var query = ""

  /// One value
  public init(
    _ label: String? = nil, selection: Binding<String?>, options: [Option], placeholder: String = "Search…",
    hint: String? = nil, error: String? = nil, optional: Bool = false, clearable: Bool = false,
    emptyText: String = "No results", accessibilityLabel: String? = nil
  ) {
    self.label = label
    self.single = selection
    self.several = nil
    self.options = options
    self.placeholder = placeholder
    self.hint = hint
    self.error = error
    self.optional = optional
    self.clearable = clearable
    self.emptyText = emptyText
    self.accessibilityLabel = accessibilityLabel
  }

  /// Several values in the order they were picked, each shown as a chip
  public init(
    _ label: String? = nil, selection: Binding<[String]>, options: [Option], placeholder: String = "Add",
    hint: String? = nil, error: String? = nil, optional: Bool = false,
    emptyText: String = "No results", accessibilityLabel: String? = nil
  ) {
    self.label = label
    self.single = nil
    self.several = selection
    self.options = options
    self.placeholder = placeholder
    self.hint = hint
    self.error = error
    self.optional = optional
    self.clearable = false
    self.emptyText = emptyText
    self.accessibilityLabel = accessibilityLabel
  }

  /// The chosen options: in the order they were picked, with several
  private var chosen: [Option] {
    if let several {
      return several.wrappedValue.compactMap { value in options.first { $0.value == value } }
    }
    return options.first { $0.value == single?.wrappedValue }.map { [$0] } ?? []
  }

  private var name: String { label ?? accessibilityLabel ?? placeholder }

  public var body: some View {
    let message = error ?? hint
    VStack(alignment: .leading, spacing: 6) {
      if let label {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
          Text(label)
            .sbText(.footnote, .medium)
            .foregroundStyle(theme.colors.main.resolve(scheme))
          if optional {
            Text("Optional")
              .sbText(.caption)
              .foregroundStyle(theme.colors.muted.resolve(scheme))
          }
        }
        .fixedSize(horizontal: false, vertical: true)
        // The field says its label; this is only what you see
        .accessibilityHidden(true)
      }

      if several != nil { chips } else { field }

      if let message {
        Text(message)
          .sbText(.caption)
          .foregroundStyle((error != nil ? theme.colors.danger : theme.colors.muted).resolve(scheme))
          .fixedSize(horizontal: false, vertical: true)
          .id(message)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -3)))
          // Read with the field instead
          .accessibilityHidden(true)
      }
    }
    .animation(reduceMotion ? nil : Self.ease(0.26), value: message)
    .compositingGroup()
    .opacity(isEnabled ? 1 : 0.55)
    .sheet(isPresented: $open, onDismiss: { query = "" }) { sheet }
  }

  // MARK: Closed field

  /// One value: the chosen label or the placeholder, the clear × and the chevron
  private var field: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius, style: .continuous)
    let value = chosen.first
    let clears = clearable && value != nil
    return opener(shape) {
      HStack(spacing: 2) {
        Text(value?.label ?? placeholder)
          .sbText(.callout)
          .lineLimit(1)
          .foregroundStyle((value != nil ? theme.colors.main : theme.colors.placeholder).resolve(scheme))
          .frame(maxWidth: .infinity, alignment: .leading)
        // Room for the clear ×, which sits over the field
        if clears { Color.clear.frame(width: box, height: box) }
        glyph("m6 9 6 6 6-6", side: 16)
          .foregroundStyle(theme.colors.muted.resolve(scheme))
          .frame(width: box, height: box)
      }
      .padding(.leading, 10)
      .padding(.trailing, 4)
      .frame(maxWidth: .infinity, minHeight: 38)
    }
    .overlay(alignment: .trailing) {
      if clears {
        Button {
          single?.wrappedValue = nil
        } label: {
          glyph("M18 6 6 18M6 6l12 12", side: 16)
        }
        // 44 by 44 to touch: wider over the value before it, which opens the list anyway
        .buttonStyle(Square(side: box, radius: theme.shape.radiusSm, pressed: theme.colors.subtle, reach: 2))
        .accessibilityLabel("Clear")
        .padding(.trailing, 4 + box + 2)
      }
    }
    .accessibilityElement(children: .contain)
  }

  /// Several values: a chip for each, then the placeholder, wrapping onto new rows as the box grows
  private var chips: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius, style: .continuous)
    let picked = chosen
    let side = max(26, 12 * scale + 14)
    return opener(shape) {
      SBFlow(spacing: 8, lineSpacing: 16) {
        ForEach(picked) { option in
          chip(option, side: side)
            .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.85)))
        }
        Text(placeholder)
          .sbText(.callout)
          .lineLimit(1)
          .fixedSize()
          .foregroundStyle(theme.colors.placeholder.resolve(scheme))
          .padding(.horizontal, 6)
          .frame(minWidth: 64, minHeight: 32, alignment: .leading)
      }
      .padding(.vertical, 3)
      .padding(.horizontal, 4)
      .frame(maxWidth: .infinity, alignment: .leading)
    }
    // Each chip's × goes over the room its chip keeps for it, outside the field's button so it is a button of its own
    .overlayPreferenceValue(RemoveSlot.self) { slots in
      GeometryReader { proxy in
        ForEach(picked) { option in
          if let slot = slots[option.value] {
            let rect = proxy[slot]
            Button {
              several?.wrappedValue.removeAll { $0 == option.value }
            } label: {
              glyph("M18 6 6 18M6 6l12 12", side: 12)
            }
            // 44 by 44 to touch: the extra width reaches back over the chip's own label, which opens the list
            // otherwise, so it doesn't run into the next chip
            .buttonStyle(Square(side: side, radius: 4, pressed: theme.colors.main.opacity(0.1), reach: 0))
            .accessibilityLabel("Remove \(option.label)")
            .position(x: rect.midX, y: rect.midY)
          }
        }
      }
    }
    .animation(reduceMotion ? nil : Self.ease(0.22), value: several?.wrappedValue)
    .accessibilityElement(children: .contain)
  }

  /// A chip's look: its label and the room for its ×
  private func chip(_ option: Option, side: CGFloat) -> some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous)
    return HStack(spacing: 4) {
      Text(option.label)
        .font(SBFont.font(size: 12.5, relativeTo: .footnote))
        .lineLimit(1)
        .foregroundStyle(theme.colors.main.resolve(scheme))
      Color.clear
        .frame(width: side, height: side)
        .anchorPreference(key: RemoveSlot.self, value: .bounds) { [option.value: $0] }
    }
    .padding(.leading, 8)
    .padding(.trailing, 3)
    .frame(minHeight: 32)
    .background(theme.colors.main.opacity(0.045).resolve(scheme), in: shape)
    .overlay(shape.strokeBorder(theme.colors.border.resolve(scheme), lineWidth: 0.5))
  }

  /// The field: a button that opens the list, drawn as the box with what's inside it, so it is the field's one VoiceOver
  /// element. In the container around it and its ×'s it reads first: VoiceOver would otherwise start with the clear ×,
  /// whose touch area reaches above the field
  private func opener<S: InsettableShape, Content: View>(_ shape: S, @ViewBuilder content: () -> Content) -> some View {
    Button {
      open = true
    } label: {
      content()
        .background((isEnabled ? theme.colors.surface : theme.colors.subtle).resolve(scheme), in: shape)
        // Hollow while disabled: the see-through fill would otherwise show the shadow under it
        .sbShadow(edge, in: shape, hollow: !isEnabled)
        .contentShape(shape)
    }
    .buttonStyle(Still())
    .accessibilityLabel(name)
    .accessibilityValue(chosen.map(\.label).joined(separator: ", "))
    .accessibilityHint([error ?? hint, "Opens a list to search."].compactMap { $0 }.joined(separator: " "))
    .accessibilitySortPriority(1)
  }

  /// The side of the clear × and chevron boxes: 24, more when the icon grows with the text
  private var box: CGFloat { 16 * scale + 8 }

  /// A lucide icon from its path, stroked as the web's 2 on a 24 grid
  private func glyph(_ data: String, side: CGFloat) -> some View {
    SVGPath(data: data, viewBox: 24)
      .stroke(style: StrokeStyle(lineWidth: 2 * side / 24 * scale, lineCap: .round, lineJoin: .round))
      .frame(width: side * scale, height: side * scale)
  }

  /// The card edge; a red ring in its place while invalid
  private var edge: [SBShadow] {
    if error != nil {
      let red = theme.colors.danger.opacity(0.55)
      return [SBShadow(x: 0, y: 0, blur: 0, spread: 1, color: scheme == .dark ? red.dark : red.light)]
    }
    return theme.shadows.card.resolve(scheme)
  }

  static func ease(_ duration: Double) -> Animation { .timingCurve(0.22, 1, 0.36, 1, duration: duration) }

  // MARK: Sheet

  /// The options that match the search, in runs that share a heading
  private var sections: [(group: String?, options: [Option])] {
    let q = query.trimmingCharacters(in: .whitespacesAndNewlines)
    var runs: [(group: String?, options: [Option])] = []
    for option in options where q.isEmpty || option.label.localizedStandardContains(q) {
      if let last = runs.indices.last, runs[last].group == option.group {
        runs[last].options.append(option)
      } else {
        runs.append((option.group, [option]))
      }
    }
    return runs
  }

  private var sheet: some View {
    let runs = sections
    return NavigationStack {
      List {
        ForEach(Array(runs.enumerated()), id: \.offset) { _, run in
          if let group = run.group {
            Section(group) { ForEach(run.options) { row($0) } }
          } else {
            Section { ForEach(run.options) { row($0) } }
          }
        }
      }
      .overlay {
        if runs.isEmpty { ContentUnavailableView(emptyText, systemImage: "magnifyingglass") }
      }
      #if os(iOS)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: several == nil ? placeholder : "Search")
        .navigationBarTitleDisplayMode(.inline)
      #else
        .searchable(text: $query, prompt: several == nil ? placeholder : "Search")
      #endif
      .autocorrectionDisabled()
      .navigationTitle(label ?? accessibilityLabel ?? "")
      .toolbar {
        if several != nil {
          ToolbarItem(placement: .confirmationAction) { Button("Done") { open = false } }
        }
      }
    }
    .presentationDetents([.medium, .large])
  }

  private func row(_ option: Option) -> some View {
    let on = several?.wrappedValue.contains(option.value) ?? (single?.wrappedValue == option.value)
    return Button {
      if let several {
        if on { several.wrappedValue.removeAll { $0 == option.value } } else { several.wrappedValue.append(option.value) }
      } else {
        single?.wrappedValue = option.value
        open = false
      }
    } label: {
      HStack {
        // Label colors, not the button's tint, which .primary would take inside a button
        Text(option.label)
          .foregroundStyle(option.disabled ? Self.dimmed : Color.primary)
        Spacer(minLength: 8)
        if on {
          Image(systemName: "checkmark")
            .fontWeight(.semibold)
            .foregroundStyle(.tint)
            .accessibilityHidden(true)
        }
      }
      .contentShape(Rectangle())
    }
    .disabled(option.disabled)
    .accessibilityAddTraits(on ? .isSelected : [])
  }

  /// A disabled option's text, as the system dims one
  private static var dimmed: Color {
    #if canImport(UIKit)
      Color(uiColor: .tertiaryLabel)
    #else
      Color(nsColor: .tertiaryLabelColor)
    #endif
  }

  // MARK: Parts

  /// Where each chip keeps the room for its ×, by value
  private struct RemoveSlot: PreferenceKey {
    static var defaultValue: [String: Anchor<CGRect>] { [:] }
    static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) {
      value.merge(nextValue()) { $1 }
    }
  }

  /// The field as drawn, without the system's press dimming, as the web's has none
  private struct Still: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View { configuration.label }
  }

  /// The clear × or a chip's ×: a small square, muted, that takes a fill while pressed; 44 by 44 to touch, the extra
  /// width reaching over the label before it
  private struct Square: ButtonStyle {
    let side: CGFloat
    let radius: CGFloat
    let pressed: SBColor
    /// How far the touch area reaches past the trailing edge; the rest of the 44 goes over the leading side
    let reach: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    func makeBody(configuration: Configuration) -> some View {
      let extra = max(0, SBMotion.hitTarget - side)
      let trailing = min(reach, extra)
      let leading = extra - trailing
      return configuration.label
        .foregroundStyle((configuration.isPressed ? theme.colors.main : theme.colors.muted).resolve(scheme))
        .frame(width: side, height: side)
        .background(configuration.isPressed ? pressed.resolve(scheme) : .clear, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
        .padding(.vertical, extra / 2).padding(.leading, leading).padding(.trailing, trailing)
        .contentShape(Rectangle())
        .padding(.vertical, -extra / 2).padding(.leading, -leading).padding(.trailing, -trailing)
    }
  }
}
