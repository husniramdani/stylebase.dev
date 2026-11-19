import SwiftUI

/*
 * Filter Menu – grouped filters in one card: the picked ones on top as removable chips on a single line ("+N" for the
 * rest), and below them collapsible groups whose options are checkboxes, with a count of what's picked in each.
 *
 *   @State var filters: [String: Set<String>] = [:]
 *   StylebaseFilterMenu(groups: [
 *     .init(id: "status", label: "Status", options: [.init(id: "open", label: "Open"), .init(id: "closed", label: "Closed")]),
 *     .init(id: "score", label: "Score", options: [.init(id: "high", label: "80–100")], chipPrefix: "Score: "),
 *   ], selection: $filters)
 *
 * VoiceOver reads each group as a button with Expanded or Collapsed and its count of filters, each option as a
 * checkbox-like toggle, and each chip's × as "Remove …". On a phone there are no keyboard hints, as on the web's touch
 * screens. Colors, sizes and the easing come from FilterMenuSpec, generated from the React file.
 */

public struct StylebaseFilterMenu: View {
  public struct Option: Identifiable {
    public var id: String
    public var label: String
    public init(id: String, label: String) {
      self.id = id
      self.label = label
    }
  }

  public struct FilterGroup: Identifiable {
    public var id: String
    public var label: String
    public var options: [Option]
    /// Put in front of the option on its chip, e.g. "Score: " → "Score: 80–100"
    public var chipPrefix: String?
    public init(id: String, label: String, options: [Option], chipPrefix: String? = nil) {
      self.id = id
      self.label = label
      self.options = options
      self.chipPrefix = chipPrefix
    }
  }

  let title: String
  let groups: [FilterGroup]
  @Binding var selection: [String: Set<String>]

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  @State private var open: Set<String>
  /// The chips' own widths (measured from a hidden copy, as the web does) and the room on their line
  @State private var widths: [String: CGFloat] = [:]
  @State private var moreWidth: CGFloat = 0
  @State private var cardWidth: CGFloat = .infinity

  /// `defaultOpen`: the groups that start open – by default the first one
  public init(_ title: String = "Filters", groups: [FilterGroup], selection: Binding<[String: Set<String>]>, defaultOpen: [String]? = nil) {
    self.title = title
    self.groups = groups
    _selection = selection
    _open = State(initialValue: Set(defaultOpen ?? groups.prefix(1).map(\.id)))
  }

  private struct Chip {
    var key: String
    var group: String
    var option: String
    var label: String
  }

  /// One chip per picked option, in the order of the groups and their options
  private var chips: [Chip] {
    groups.flatMap { g in
      g.options.filter { selection[g.id]?.contains($0.id) == true }.map { o in
        Chip(key: "\(g.id)\u{0}\(o.id)", group: g.id, option: o.id, label: "\(g.chipPrefix ?? "")\(o.label)")
      }
    }
  }

  private var narrow: Bool { cardWidth <= 320 }
  private var ease: (Double) -> Animation? { { reduceMotion ? nil : FilterMenuSpec.ease($0) } }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: FilterMenuSpec.metrics(shape: theme.shape).radius, style: .continuous)
    VStack(alignment: .leading, spacing: 0) {
      head
      chipRow
      groupList
    }
    .frame(maxWidth: FilterMenuSpec.metrics(shape: theme.shape).maxWidth)
    .onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { cardWidth = $0 }
    // The card takes --sb-surface, as the web's does whenever the theme sets it
    .background(theme.colors.surface.resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(FilterMenuSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
  }

  // MARK: Head

  private var head: some View {
    let m = FilterMenuSpec.metrics(shape: theme.shape)
    let empty = chips.isEmpty
    return HStack(spacing: 12) {
      Text(title)
        .sbText(.subheadline, .medium, lineHeight: 24, snap: true)
        .foregroundStyle(FilterMenuSpec.strong(theme).resolve(scheme))
        .lineLimit(1)
        .accessibilityAddTraits(.isHeader)
      Spacer(minLength: 0)
      Button("Clear all") { change { selection = [:] } }
        .buttonStyle(Quiet(height: m.clear, color: (empty ? FilterMenuSpec.faint(theme) : FilterMenuSpec.text(theme)).resolve(scheme)))
        .disabled(empty)
    }
    .padding(EdgeInsets(top: 12, leading: narrow ? 14 : 16, bottom: 8, trailing: 10))
  }

  // MARK: Chips

  /// As many chips as fit on one line, the rest behind "+N"
  private var chipRow: some View {
    let list = chips
    let fit = fitCount(list)
    let hidden = list.dropFirst(fit)
    return HStack(spacing: FilterMenuSpec.metrics(shape: theme.shape).chipGap) {
      ForEach(Array(list.prefix(fit)), id: \.key) { chip in
        chipView(chip)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.9)))
      }
      if !hidden.isEmpty {
        let names = hidden.map(\.label).joined(separator: ", ")
        more("+\(hidden.count)")
          .id(hidden.count)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 8)))
          .accessibilityElement(children: .ignore)
          .accessibilityLabel("\(hidden.count) more: \(names)")
      }
    }
    .padding(.top, list.isEmpty ? 0 : FilterMenuSpec.metrics(shape: theme.shape).chipsTop)
    .padding(.horizontal, narrow ? 14 : 16)
    .padding(.bottom, list.isEmpty ? 0 : 12)
    .frame(maxWidth: .infinity, alignment: .leading)
    // The hidden copy the widths are measured from
    .background(alignment: .topLeading) {
      HStack(spacing: 0) {
        ForEach(list, id: \.key) { chip in
          chipLook(chip.label) { Color.clear.frame(width: 26, height: 26) }
            .fixedSize()
            .onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { widths[chip.key] = $0 }
        }
        more("+99").fixedSize().onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { moreWidth = $0 }
      }
      .fixedSize()
      .hidden()
      .accessibilityHidden(true)
    }
    .clipped()
  }

  /// How many chips fit on the line, leaving room for "+N" when some don't
  private func fitCount(_ list: [Chip]) -> Int {
    let gap = FilterMenuSpec.metrics(shape: theme.shape).chipGap
    guard cardWidth.isFinite else { return list.count }
    let room = cardWidth - (narrow ? 28 : 32) + gap
    var used: CGFloat = 0
    for (i, chip) in list.enumerated() {
      guard let w = widths[chip.key] else { return list.count }
      let rest = i + 1 < list.count ? moreWidth + gap : 0
      if used + w + gap + rest > room { return i }
      used += w + gap
    }
    return list.count
  }

  private func chipView(_ chip: Chip) -> some View {
    chipLook(chip.label) {
      Button {
        change { selection[chip.group]?.remove(chip.option) }
      } label: {
        SVGPath(data: "M4.5 4.5l7 7M11.5 4.5l-7 7", viewBox: 16)
          .stroke(style: StrokeStyle(lineWidth: 1.4 * scale, lineCap: .round))
          .frame(width: 12 * scale, height: 12 * scale)
      }
      .buttonStyle(Tap(side: FilterMenuSpec.metrics(shape: theme.shape).chipRemove, radius: theme.shape.radiusSm - 1))
      .accessibilityLabel("Remove \(chip.label)")
    }
  }

  private func chipLook<X: View>(_ label: String, @ViewBuilder x: () -> X) -> some View {
    let m = FilterMenuSpec.metrics(shape: theme.shape)
    return HStack(spacing: 2) {
      SBWidthCap(max: (narrow ? 132 : 180) * scale) {
        Text(label).sbText(.caption, .medium).lineLimit(1)
      }
      x()
    }
    .foregroundStyle(FilterMenuSpec.ink(theme).resolve(scheme))
    .padding(.leading, 8)
    .padding(.trailing, 3)
    .frame(minHeight: m.chip)
    .background(FilterMenuSpec.wash(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: m.rowRadius, style: .continuous))
  }

  private func more(_ text: String) -> some View {
    let m = FilterMenuSpec.metrics(shape: theme.shape)
    return Text(text)
      .sbText(.caption, .medium)
      .monospacedDigit()
      .foregroundStyle(FilterMenuSpec.text(theme).resolve(scheme))
      .padding(.horizontal, 8)
      .frame(minHeight: m.chip)
      .background(FilterMenuSpec.wash(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: m.rowRadius, style: .continuous))
  }

  // MARK: Groups

  private var groupList: some View {
    VStack(spacing: 0) {
      ForEach(Array(groups.enumerated()), id: \.offset) { _, g in group(g) }
    }
    .padding(4)
    .hairline(.top, FilterMenuSpec.line(theme).resolve(scheme))
  }

  private func group(_ g: FilterGroup) -> some View {
    let m = FilterMenuSpec.metrics(shape: theme.shape)
    let isOpen = open.contains(g.id)
    let count = Set(selection[g.id] ?? []).filter { id in g.options.contains { $0.id == id } }.count
    let picked = "\(count) filter\(count == 1 ? "" : "s")"
    return VStack(spacing: 0) {
      Button {
        withAnimation(ease(0.32)) {
          if isOpen { open.remove(g.id) } else { open.insert(g.id) }
        }
      } label: {
        HStack(spacing: 8) {
          SVGPath(data: "M4.5 6.25 8 9.75l3.5-3.5", viewBox: 16)
            .stroke(FilterMenuSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.1 * scale, lineCap: .round, lineJoin: .round))
            .frame(width: 16 * scale, height: 16 * scale)
            .rotationEffect(.degrees(isOpen ? 0 : -90))
            .animation(ease(0.26), value: isOpen)
          Text(g.label)
            .sbText(.footnote, .medium)
            .foregroundStyle(FilterMenuSpec.ink(theme).resolve(scheme))
            .lineLimit(1)
          Text(Self.number(g.options.count))
            .sbText(.caption)
            .monospacedDigit()
            .foregroundStyle(FilterMenuSpec.faint(theme).resolve(scheme))
          Spacer(minLength: 0)
          if count > 0 {
            Text(picked)
              .sbText(.caption)
              .monospacedDigit()
              .foregroundStyle(FilterMenuSpec.muted(theme).resolve(scheme))
              .lineLimit(1)
              .fixedSize()
              .id(count)
              .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 8)))
          }
        }
        .padding(.horizontal, 8)
        .frame(maxWidth: .infinity, minHeight: m.groupHead)
        .contentShape(Rectangle())
      }
      .buttonStyle(Row(radius: m.rowRadius))
      .accessibilityElement(children: .ignore)
      .accessibilityLabel("\(g.label), \(Self.number(g.options.count)) options")
      .accessibilityValue([isOpen ? "Expanded" : "Collapsed", count > 0 ? picked : nil].compactMap { $0 }.joined(separator: ", "))
      .accessibilityAddTraits(.isButton)

      // A long list scrolls inside the open group (past 320), so the card keeps a sane height
      SBFold(shown: isOpen ? 1 : 0) {
        SBMaxHeight(max: 320) {
          ScrollView {
            VStack(spacing: 0) {
              ForEach(Array(g.options.enumerated()), id: \.offset) { _, o in option(g, o) }
            }
            .padding(.bottom, 4)
          }
          .scrollBounceBehavior(.basedOnSize)
        }
      }
      .clipped()
      .opacity(isOpen ? 1 : 0)
      .animation(reduceMotion ? nil : .easeOut(duration: 0.22), value: isOpen)
      .allowsHitTesting(isOpen)
      .accessibilityElement(children: .contain)
      .accessibilityLabel(g.label)
      .accessibilityHidden(!isOpen)
    }
  }

  private func option(_ g: FilterGroup, _ o: Option) -> some View {
    let m = FilterMenuSpec.metrics(shape: theme.shape)
    let on = selection[g.id]?.contains(o.id) == true
    return Button {
      change {
        if on { selection[g.id]?.remove(o.id) } else { selection[g.id, default: []].insert(o.id) }
      }
    } label: {
      HStack(spacing: 8) {
        Box(on: on, side: m.box * scale, radius: m.boxRadius, scale: scale, reduceMotion: reduceMotion)
          .accessibilityHidden(true)
        Text(o.label)
          .sbText(.footnote)
          .foregroundStyle(FilterMenuSpec.ink(theme).resolve(scheme))
          .lineLimit(1)
        Spacer(minLength: 0)
      }
      .padding(.leading, 32)
      .padding(.trailing, 8)
      .frame(maxWidth: .infinity, minHeight: m.option)
      .contentShape(Rectangle())
    }
    .buttonStyle(Row(radius: m.rowRadius))
    .accessibilityAddTraits(on ? [.isToggle, .isSelected] : .isToggle)
  }

  /// Picks and removals glide: the chips line and the counts move with the card
  private func change(_ body: () -> Void) {
    withAnimation(ease(0.32)) { body() }
  }

  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }

  // MARK: Parts

  /// The checkbox: a hairline square, blue when picked, the check drawing itself in
  private struct Box: View {
    let on: Bool
    let side: CGFloat
    let radius: CGFloat
    let scale: CGFloat
    let reduceMotion: Bool
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
      let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
      ZStack {
        shape.fill(on ? FilterMenuSpec.accent(theme).resolve(scheme) : FilterMenuSpec.card(theme).resolve(scheme))
        shape.strokeBorder(FilterMenuSpec.boxRing(theme).resolve(scheme), lineWidth: 0.5).opacity(on ? 0 : 1)
        SVGPath(data: "m4.25 8.25 2.5 2.5 5-5.5", viewBox: 16)
          .trim(from: 0, to: on ? 1 : 0)
          .stroke(FilterMenuSpec.check(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.6 * scale, lineCap: .round, lineJoin: .round))
          .frame(width: 14 * scale, height: 14 * scale)
          .animation(reduceMotion ? nil : FilterMenuSpec.ease(0.24).delay(on ? 0.04 : 0), value: on)
      }
      .frame(width: side, height: side)
      .shadow(color: .black.opacity(on ? 0 : 0.04), radius: 0.5, y: 1)
      .animation(reduceMotion ? nil : .easeOut(duration: 0.16), value: on)
    }
  }

  /// A group head or an option: a subtle fill while pressed
  private struct Row: ButtonStyle {
    let radius: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .background(
          configuration.isPressed ? FilterMenuSpec.wash(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
  }

  /// Clear all: a quiet ghost button
  private struct Quiet: ButtonStyle {
    let height: CGFloat
    let color: Color
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .sbText(.footnote, .medium)
        .foregroundStyle(configuration.isPressed ? FilterMenuSpec.ink(theme).resolve(scheme) : color)
        .lineLimit(1)
        .fixedSize()
        .padding(.horizontal, 8)
        .frame(minHeight: height)
        .background(
          configuration.isPressed ? FilterMenuSpec.wash(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous))
        .sbHitTarget(height: height)
    }
  }

  /// A chip's ×: a small square that takes a fill while pressed
  private struct Tap: ButtonStyle {
    let side: CGFloat
    let radius: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let extra = max(0, SBMotion.hitTarget - side)
      return configuration.label
        .foregroundStyle((configuration.isPressed ? FilterMenuSpec.ink(theme) : FilterMenuSpec.icon(theme)).resolve(scheme))
        .frame(width: side, height: side)
        .background(
          configuration.isPressed ? FilterMenuSpec.fill(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: radius, style: .continuous))
        // 44 by 44 to touch: the extra width reaches back over the chip's own label, which takes no taps, so it
        // doesn't run into the next chip
        .padding(.vertical, extra / 2).padding(.leading, extra)
        .contentShape(Rectangle())
        .padding(.vertical, -extra / 2).padding(.leading, -extra)
    }
  }
}
