import SwiftUI
#if canImport(UIKit)
  import UIKit
#endif

/*
 * Tool Call Card – one tool call of an AI agent in a white card: the tool's icon, its name in mono, a short summary and
 * the status (a blue spinner with a live timer, a blue check with the duration, or a red "Failed"). Tap it open to see
 * the arguments and the result as highlighted JSON, each with a copy button; long blocks are capped with a fade and
 * "Show all". A failure shows the message and Retry.
 *
 *   StylebaseToolCallCard(name: "search_web", summary: "Searched the web for 'CRM pricing 2026'",
 *                         icon: Image(systemName: "magnifyingglass"), status: .success,
 *                         args: #"{"query": "CRM pricing 2026"}"#, duration: 1.24)
 *
 * `args` and `result` are JSON strings: pretty-printed and highlighted when they parse, shown as they are otherwise.
 * VoiceOver announces when the call finishes or fails. Colors, the head height and the easing come from
 * ToolCallCardSpec; the name and the code use the system's monospaced font.
 */

public struct StylebaseToolCallCard: View {
  public enum Status: Sendable { case running, success, error }

  let name: String
  let summary: String?
  let icon: Image?
  let status: Status
  let args: String?
  let result: String?
  let error: String?
  let startedAt: Date?
  let duration: Double?
  let openOnError: Bool
  let maxCodeHeight: CGFloat
  var onRetry: (() -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.dynamicTypeSize) private var dynamicType
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  @State private var open: Bool
  @State private var autoOpened = false
  /// When the running stretch started, and how long it took once it stopped
  @State private var start: Date
  /// With Stylebase motion off (snapshots) the live timer holds at the time it was created
  @State private var created = Date()
  @State private var measured: Double?
  /// Narrow cards (phones, 360pt and less) get the web's narrow padding
  @State private var narrow = true

  public init(
    name: String, summary: String? = nil, icon: Image? = nil, status: Status, args: String? = nil, result: String? = nil,
    error: String? = nil, startedAt: Date? = nil, duration: Double? = nil, defaultOpen: Bool = false,
    openOnError: Bool = true, maxCodeHeight: CGFloat = 220, onRetry: (() -> Void)? = nil
  ) {
    self.name = name
    self.summary = summary
    self.icon = icon
    self.status = status
    self.args = args
    self.result = result
    self.error = error
    self.startedAt = startedAt
    self.duration = duration
    self.openOnError = openOnError
    self.maxCodeHeight = maxCodeHeight
    self.onRetry = onRetry
    _open = State(initialValue: defaultOpen)
    _start = State(initialValue: startedAt ?? Date())
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    VStack(spacing: 0) {
      head
      SBFold(shown: open ? 1 : 0) { sections }
        .clipped()
        .opacity(open ? 1 : 0)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.24), value: open)
        .allowsHitTesting(open)
        .accessibilityHidden(!open)
    }
    .frame(maxWidth: .infinity)
    .background(ToolCallCardSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(ToolCallCardSpec.shadow(theme).resolve(scheme), in: shape)
    .onGeometryChange(for: Bool.self, of: { $0.size.width <= 360 }) { narrow = $0 }
    .accessibilityElement(children: .contain)
    .onChange(of: status) { old, new in
      if new == .running {
        start = startedAt ?? Date()
        measured = nil
      } else if old == .running {
        measured = Date().timeIntervalSince(start) * 1000
      }
      // Open on failure, close again on the next run – only while nobody has toggled it by hand
      if openOnError {
        if new == .error && !open {
          withAnimation(fold) { open = true }
          autoOpened = true
        } else if old == .error && autoOpened {
          withAnimation(fold) { open = false }
          autoOpened = false
        }
      }
      let message =
        switch new {
        case .running: "\(name) running"
        case .success: "\(name) finished"
        case .error: "\(name) failed\(error.map { ": \($0)" } ?? "")"
        }
      AccessibilityNotification.Announcement(message).post()
    }
  }

  private var fold: Animation? { reduceMotion ? nil : ToolCallCardSpec.ease(0.38) }

  // MARK: Head

  private var head: some View {
    let m = ToolCallCardSpec.metrics(shape: theme.shape)
    return Button {
      autoOpened = false
      withAnimation(fold) { open.toggle() }
    } label: {
      let iconView = Group {
        if let icon {
          icon.font(.system(size: 14 * scale)).imageScale(.medium)
        } else {
          SVGPath(data: "M10.2 2.4a3.5 3.5 0 0 0-4.3 4.6L2.6 10.3a1.4 1.4 0 0 0 2 2L7.9 9a3.5 3.5 0 0 0 4.6-4.3l-2 2-1.6-.4-.4-1.6 1.7-2.3Z", viewBox: 16)
            .stroke(style: StrokeStyle(lineWidth: 1.4 * scale, lineCap: .round, lineJoin: .round))
        }
      }
      .foregroundStyle(ToolCallCardSpec.icon(theme).resolve(scheme))
      .frame(width: 16 * scale, height: 16 * scale)
      .accessibilityHidden(true)
      let nameText = Text(name)
        .modifier(Mono(size: 12, lineHeight: 20, weight: .medium))
        .foregroundStyle(ToolCallCardSpec.strong(theme).resolve(scheme))
        .lineLimit(1)
      let summaryText = summary.map {
        Text($0)
          .sbText(.footnote)
          .foregroundStyle(ToolCallCardSpec.text(theme).resolve(scheme))
      }
      let chevron = SVGPath(data: "M3.5 5.25 6 7.75l2.5-2.5", viewBox: 12)
        .stroke(ToolCallCardSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.2 * scale, lineCap: .round, lineJoin: .round))
        .frame(width: 12 * scale, height: 12 * scale)
        .rotationEffect(.degrees(open ? 180 : 0))
        .animation(reduceMotion ? nil : ToolCallCardSpec.ease(0.36), value: open)
        .accessibilityHidden(true)
      Group {
        if dynamicType.isAccessibilitySize {
          // Very large text: the name on its own line, the summary and status under it, so none is cut to a letter
          VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
              iconView
              nameText.frame(maxWidth: .infinity, alignment: .leading)
              chevron
            }
            summaryText?.lineLimit(2)
            statusView
          }
          .padding(.vertical, 10)
        } else {
          HStack(spacing: narrow ? 8 : 10) {
            iconView
            NameRow(gap: 8) {
              nameText
              summaryText?.lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            statusView
              .fixedSize()
            chevron
          }
        }
      }
      .padding(.horizontal, narrow ? 12 : 14)
      .frame(minHeight: m.head)
      .contentShape(Rectangle())
    }
    .buttonStyle(Wash())
    .accessibilityElement(children: .combine)
    .accessibilityValue(open ? "Expanded" : "Collapsed")
  }

  @ViewBuilder private var statusView: some View {
    HStack(spacing: 6) {
      switch status {
      case .running:
        Spinner(still: reduceMotion, line: ToolCallCardSpec.line(theme).resolve(scheme), accent: ToolCallCardSpec.accent(theme).resolve(scheme))
          .frame(width: 14 * scale, height: 14 * scale)
        // The live timer always shows tenths below a minute
        // Under Reduce Motion it keeps counting: the time is information, not motion
        TimelineView(.periodic(from: .now, by: 0.1)) { context in
          Text(Self.format(max(0, (motion ? context.date : created).timeIntervalSince(start) * 1000), live: true))
        }
      case .success:
        DoneDot(accent: ToolCallCardSpec.accent(theme).resolve(scheme), still: reduceMotion)
          .frame(width: 14 * scale, height: 14 * scale)
        if let ms = duration.map({ $0 * 1000 }) ?? measured {
          Text(Self.format(ms, live: false))
        }
      case .error:
        ErrorDot(red: ToolCallCardSpec.red(theme).resolve(scheme), scale: scale)
          .frame(width: 14 * scale, height: 14 * scale)
        Text("Failed").fontWeight(.medium)
      }
    }
    .sbText(.caption)
    .monospacedDigit()
    .foregroundStyle((status == .error ? ToolCallCardSpec.red(theme) : ToolCallCardSpec.muted(theme)).resolve(scheme))
    .lineLimit(1)
    .id(status)
    .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 3)))
    .animation(reduceMotion ? nil : ToolCallCardSpec.ease(0.36), value: status)
  }

  // MARK: Body

  private var sections: some View {
    VStack(alignment: .leading, spacing: 14) {
      if status == .error { errorPanel }
      if let args { CodeSection(label: "Arguments", raw: args, cap: maxCodeHeight, reduceMotion: reduceMotion) }
      if let result {
        CodeSection(label: "Result", raw: result, cap: maxCodeHeight, reduceMotion: reduceMotion)
      } else if status == .running {
        VStack(alignment: .leading, spacing: 6) {
          Label("Result")
          pending("Waiting for result…")
        }
      }
      if args == nil && result == nil && status == .success {
        pending("No arguments or result.")
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(EdgeInsets(top: 12, leading: narrow ? 12 : 14, bottom: narrow ? 12 : 14, trailing: narrow ? 12 : 14))
    .hairline(.top, ToolCallCardSpec.line(theme).resolve(scheme))
  }

  private func pending(_ text: String) -> some View {
    Text(text)
      .sbText(.caption)
      .foregroundStyle(ToolCallCardSpec.muted(theme).resolve(scheme))
  }

  private var errorPanel: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 3, style: .continuous)
    return HStack(spacing: 8) {
      ErrorDot(red: ToolCallCardSpec.red(theme).resolve(scheme), scale: scale)
        .frame(width: 16 * scale, height: 16 * scale)
        .frame(maxHeight: .infinity, alignment: .top)
        .padding(.top, 6)
        .accessibilityHidden(true)
      // A stack trace stops at ten lines and scrolls, so Retry stays close
      SBMaxHeight(max: 200 * scale) {
        ScrollView {
          Text(error ?? "The tool call failed.")
            .sbText(.footnote)
            .foregroundStyle(ToolCallCardSpec.red(theme).resolve(scheme))
            .frame(maxWidth: .infinity, alignment: .leading)
            .fixedSize(horizontal: false, vertical: true)
        }
        .scrollBounceBehavior(.basedOnSize)
      }
      if let onRetry {
        Button(action: onRetry) {
          HStack(spacing: 6) {
            SVGPath(data: "M2.75 8a5.25 5.25 0 1 0 1.6-3.77M2.5 2.5v2.75h2.75", viewBox: 16)
              .stroke(ToolCallCardSpec.icon(theme).resolve(scheme), style: StrokeStyle(lineWidth: 1.5 * scale, lineCap: .round, lineJoin: .round))
              .frame(width: 16 * scale, height: 16 * scale)
              .accessibilityHidden(true)
            Text("Retry")
          }
        }
        .buttonStyle(WhiteButton(padding: EdgeInsets(top: 4, leading: 6, bottom: 4, trailing: 10)))
      }
    }
    .padding(EdgeInsets(top: 8, leading: 12, bottom: 8, trailing: 8))
    .frame(minHeight: 44)
    .fixedSize(horizontal: false, vertical: true)
    .background(ToolCallCardSpec.redBg(theme).resolve(scheme), in: shape)
    .overlay { shape.strokeBorder(ToolCallCardSpec.redLine(theme).resolve(scheme), lineWidth: 0.5) }
    .accessibilityElement(children: .contain)
  }

  /// 0.4s, 12.3s, 2m 05s, 3h 12m, 2d 4h – the live timer always shows tenths below a minute; a finished call under a
  /// second shows milliseconds
  static func format(_ ms: Double, live: Bool) -> String {
    if !live && ms < 1000 { return "\(max(1, Int(ms.rounded())))ms" }
    if ms < 60_000 { return String(format: "%.1fs", (ms / 100).rounded(.down) / 10) }
    let s = Int(ms / 1000)
    if s < 3600 { return "\(s / 60)m \(String(format: "%02d", s % 60))s" }
    let h = s / 3600
    if h < 24 { return "\(h)h \(String(format: "%02d", (s / 60) % 60))m" }
    return "\(h / 24)d \(h % 24)h"
  }

  // MARK: - Pieces

  /// "ARGUMENTS", "RESULT": tiny uppercase labels
  private struct Label: View {
    let text: String
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    init(_ text: String) { self.text = text }
    var body: some View {
      Text(text.uppercased())
        .font(SBFont.font(size: 10, relativeTo: .caption2, .medium))
        .tracking(0.5)
        .foregroundStyle(ToolCallCardSpec.muted(theme).resolve(scheme))
        .frame(minHeight: 28)
        .accessibilityAddTraits(.isHeader)
        .accessibilityLabel(text)
    }
  }

  /// One block: its label and copy button, then the code on a faint panel, capped with a fade and "Show all" when long
  private struct CodeSection: View {
    let label: String
    let raw: String
    let cap: CGFloat
    let reduceMotion: Bool
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    /// The caps grow with the code's text, so a capped block shows as many lines at every text size
    @ScaledMetric(relativeTo: .caption) private var textScale: CGFloat = 1
    @State private var full = false
    @State private var copied = false

    var body: some View {
      let (text, json) = JSONText.pretty(raw)
      let cap = self.cap * textScale
      VStack(alignment: .leading, spacing: 6) {
        HStack(spacing: 8) {
          Label(label)
          Spacer(minLength: 0)
          copyButton(text)
        }
        // A block no taller than the cap and 24 more shows whole; a taller one is capped with "Show all"
        Propose(height: cap + 24 * textScale) {
          ViewThatFits(in: .vertical) {
            code(text, json: json)
            VStack(alignment: .leading, spacing: 6) {
              // Open, a very long block stops at 640 and scrolls inside
              Capped(max: full ? 640 * textScale : cap) {
                ScrollView { code(text, json: json) }
                  .scrollDisabled(!full)
                  .scrollIndicators(.hidden)
              }
              .clipShape(RoundedRectangle(cornerRadius: theme.shape.radiusSm + 3, style: .continuous))
              .overlay(alignment: .bottom) {
                LinearGradient(colors: [ToolCallCardSpec.code(theme).resolve(scheme).opacity(0), ToolCallCardSpec.code(theme).resolve(scheme)], startPoint: .top, endPoint: .bottom)
                  .frame(height: 56)
                  .padding(.horizontal, 0.5)
                  .padding(.bottom, 0.5)
                  .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: theme.shape.radiusSm + 2.5, bottomTrailingRadius: theme.shape.radiusSm + 2.5, style: .continuous))
                  .opacity(full ? 0 : 1)
                  .allowsHitTesting(false)
                  // No accessibility modifier: a gradient is no element by itself, while .accessibilityHidden(true)
                  // here made one – the body's .accessibilityHidden(!open) overrides it, so VoiceOver found a blank stop
              }
              Button(full ? "Show less" : "Show all") {
                withAnimation(reduceMotion ? nil : ToolCallCardSpec.ease(0.42)) { full.toggle() }
              }
              .buttonStyle(More())
              .accessibilityValue(full ? "Expanded" : "Collapsed")
            }
          }
        }
      }
      .task(id: copied) {
        guard copied else { return }
        try? await Task.sleep(for: .seconds(1.4))
        if !Task.isCancelled { copied = false }
      }
    }

    private func code(_ text: String, json: Bool) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 3, style: .continuous)
      return Text(json ? JSONText.highlight(text, colors: colors) : AttributedString(text))
        .modifier(Mono(size: 12, lineHeight: 20))
        .foregroundStyle(ToolCallCardSpec.muted(theme).resolve(scheme))
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.vertical, 10)
        .padding(.horizontal, 12)
        .background(ToolCallCardSpec.code(theme).resolve(scheme), in: shape)
        .overlay { shape.strokeBorder(ToolCallCardSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
        .textSelection(.enabled)
    }

    private var colors: JSONText.Colors {
      JSONText.Colors(
        key: ToolCallCardSpec.key(theme).resolve(scheme), str: ToolCallCardSpec.str(theme).resolve(scheme),
        num: ToolCallCardSpec.num(theme).resolve(scheme), lit: ToolCallCardSpec.lit(theme).resolve(scheme))
    }

    private func copyButton(_ text: String) -> some View {
      Button {
        #if canImport(UIKit)
          UIPasteboard.general.string = text
        #elseif canImport(AppKit)
          NSPasteboard.general.clearContents()
          NSPasteboard.general.setString(text, forType: .string)
        #endif
        copied = true
        AccessibilityNotification.Announcement("Copied").post()
      } label: {
        CopyIcon(copied: copied, reduceMotion: reduceMotion, accent: ToolCallCardSpec.accent(theme).resolve(scheme))
      }
      .buttonStyle(WhiteButton(square: ToolCallCardSpec.metrics(shape: theme.shape).copy))
      .accessibilityLabel(copied ? "Copied" : "Copy \(label.lowercased())")
    }
  }

  /// Proposes a fixed height to its content (a ViewThatFits picks by it) and takes the content's own size
  private struct Propose: Layout {
    let height: CGFloat
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      subviews.first?.sizeThatFits(ProposedViewSize(width: proposal.width, height: height)) ?? .zero
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: height))
    }
  }

  /// As tall as its content up to `max`; animatable, so "Show all" glides open
  private struct Capped: Layout, Animatable {
    var max: CGFloat
    var animatableData: CGFloat {
      get { max }
      set { max = newValue }
    }
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      guard let view = subviews.first else { return .zero }
      let natural = view.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
      return CGSize(width: proposal.width ?? natural.width, height: min(natural.height, max))
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
    }
  }

  /// The name, at most 55% of the row, and the summary in the rest, on one baseline
  private struct NameRow: Layout {
    let gap: CGFloat
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
      let frames = frames(proposal.width, subviews)
      return CGSize(width: frames.map(\.maxX).max() ?? 0, height: frames.map(\.maxY).max() ?? 0)
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
      let frames = frames(bounds.width, subviews)
      let height = frames.map(\.maxY).max() ?? 0
      let dy = (bounds.height - height) / 2
      for (view, frame) in zip(subviews, frames) {
        view.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + dy + frame.minY), proposal: ProposedViewSize(frame.size))
      }
    }
    private func frames(_ width: CGFloat?, _ subviews: Subviews) -> [CGRect] {
      guard let first = subviews.first else { return [] }
      let room = width ?? .infinity
      let nameIdeal = first.sizeThatFits(.unspecified).width
      let nameWidth = subviews.count > 1 && room.isFinite ? min(nameIdeal, room * 0.55) : min(nameIdeal, room)
      var sizes = [first.sizeThatFits(ProposedViewSize(width: nameWidth, height: nil))]
      if subviews.count > 1 {
        let rest = room.isFinite ? max(0, room - nameWidth - gap) : nil
        let s = subviews[1].sizeThatFits(ProposedViewSize(width: rest, height: nil))
        sizes.append(CGSize(width: rest.map { min($0, s.width) } ?? s.width, height: s.height))
      }
      let baselines = subviews.indices.map { subviews[$0].dimensions(in: ProposedViewSize(sizes[$0]))[.firstTextBaseline] }
      let top = baselines.max() ?? 0
      var x: CGFloat = 0
      return sizes.indices.map { i in
        defer { x += sizes[i].width + gap }
        return CGRect(x: x, y: top - baselines[i], width: sizes[i].width, height: sizes[i].height)
      }
    }
  }

  /// The status ring with a blue arc, turning
  private struct Spinner: View {
    let still: Bool
    let line: Color
    let accent: Color
    var body: some View {
      TimelineView(.animation(paused: still)) { context in
        let turn = still ? 0 : context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 0.8) / 0.8 * 360
        GeometryReader { box in
          let s = box.size.width / 16
          ZStack {
            Circle().inset(by: 2 * s).stroke(line, lineWidth: 1.6 * s)
            SVGPath(data: "M8 2a6 6 0 0 1 6 6", viewBox: 16).stroke(accent, style: StrokeStyle(lineWidth: 1.6 * s, lineCap: .round))
          }
          .rotationEffect(.degrees(turn))
        }
      }
      .accessibilityHidden(true)
    }
  }

  /// Done: a solid blue dot whose white check draws itself
  private struct DoneDot: View {
    let accent: Color
    let still: Bool
    @State private var shown = false
    var body: some View {
      let on = shown || still
      GeometryReader { box in
        let s = box.size.width / 16
        ZStack {
          Circle().inset(by: 1 * s).fill(accent)
          SVGPath(data: "M5.1 8.2 7.1 10.1 10.9 6", viewBox: 16)
            .trim(from: 0, to: on ? 1 : 0)
            .stroke(.white, style: StrokeStyle(lineWidth: 1.5 * s, lineCap: .round, lineJoin: .round))
            .animation(still ? nil : ToolCallCardSpec.ease(0.36).delay(0.16), value: on)
        }
        .scaleEffect(on ? 1 : 0.6)
        .opacity(on ? 1 : 0)
        .animation(still ? nil : .timingCurve(0.34, 1.56, 0.64, 1, duration: 0.46), value: on)
      }
      .onAppear { shown = true }
      .accessibilityHidden(true)
    }
  }

  /// A solid red dot with a white "!"
  private struct ErrorDot: View {
    let red: Color
    let scale: CGFloat
    var body: some View {
      GeometryReader { box in
        let s = box.size.width / 16
        ZStack {
          Circle().inset(by: 1 * s).fill(red)
          SVGPath(data: "M8 4.9v3.5M8 10.9v.1", viewBox: 16).stroke(.white, style: StrokeStyle(lineWidth: 1.6 * s, lineCap: .round))
        }
      }
      .accessibilityHidden(true)
    }
  }

  /// The copy glyph, turning into a check in the accent blue
  private struct CopyIcon: View {
    let copied: Bool
    let reduceMotion: Bool
    let accent: Color
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
    var body: some View {
      ZStack {
        ZStack {
          SVGPath(data: "M7.5 5.5h4.5a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-4.5a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2Z", viewBox: 16).fill()
          SVGPath(data: "M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25", viewBox: 16)
            .stroke(style: StrokeStyle(lineWidth: 1.4 * scale, lineCap: .round, lineJoin: .round))
        }
        .opacity(copied ? 0 : 1)
        .scaleEffect(copied ? 0.6 : 1)
        SVGPath(data: "M3.5 8.4 6.6 11.3 12.5 4.9", viewBox: 16)
          .stroke(accent, style: StrokeStyle(lineWidth: 1.7 * scale, lineCap: .round, lineJoin: .round))
          .opacity(copied ? 1 : 0)
          .scaleEffect(copied ? 1 : 0.6)
      }
      .frame(width: 16 * scale, height: 16 * scale)
      .animation(reduceMotion ? nil : ToolCallCardSpec.ease(0.32), value: copied)
      .accessibilityHidden(true)
    }
  }

  /// No hover on touch: a press shows the web's hover wash over the head
  private struct Wash: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label.background(configuration.isPressed ? ToolCallCardSpec.washBig(theme).resolve(scheme) : .clear)
    }
  }

  /// The small white buttons (copy, Retry) with the card's hairline shadow; 44pt touch area
  private struct WhiteButton: ButtonStyle {
    var square: CGFloat? = nil
    var padding = EdgeInsets()
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed
      let side = square.map { max($0, 16 * scale + 12) }
      configuration.label
        .sbText(.footnote, .medium)
        .foregroundStyle((square == nil ? ToolCallCardSpec.strong(theme) : pressed ? ToolCallCardSpec.ink(theme) : ToolCallCardSpec.icon(theme)).resolve(scheme))
        .padding(padding)
        .frame(width: side, height: side)
        .frame(minHeight: 28)
        .background(ToolCallCardSpec.card(theme).resolve(scheme), in: shape)
        .overlay { if pressed { shape.fill(ToolCallCardSpec.washBig(theme).resolve(scheme)) } }
        .sbShadow(ToolCallCardSpec.shadow(theme).resolve(scheme), in: shape)
        .padding(max(0, (SBMotion.hitTarget - (side ?? 28)) / 2))
        .contentShape(Rectangle())
        .padding(-max(0, (SBMotion.hitTarget - (side ?? 28)) / 2))
    }
  }

  /// "Show all": a quiet text button
  private struct More: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .sbText(.caption, .medium)
        .foregroundStyle((configuration.isPressed ? ToolCallCardSpec.ink(theme) : ToolCallCardSpec.text(theme)).resolve(scheme))
        .padding(.vertical, 2)
        .padding(.horizontal, 4)
        .padding(.leading, -4)
        .sbHitTarget(height: 20)
    }
  }
}

/// The system's monospaced font at a web size and line height, grown by Dynamic Type like the caption style
struct Mono: ViewModifier {
  let size: CGFloat
  let lineHeight: CGFloat
  var weight: Font.Weight = .regular
  @ScaledMetric(relativeTo: .caption) private var scale: CGFloat = 1

  func body(content: Content) -> some View {
    #if canImport(UIKit)
      let natural = UIFont.monospacedSystemFont(ofSize: size * scale, weight: weight == .medium ? .medium : .regular).lineHeight
    #else
      let natural = size * scale * 1.2
    #endif
    let extra = max(0, lineHeight * scale - natural)
    content
      .font(.system(size: size * scale, weight: weight, design: .monospaced))
      .lineSpacing(extra)
      .padding(.vertical, extra / 2)
  }
}

/// JSON as the web shows it: pretty-printed with two spaces, keys in their order, and highlighted
enum JSONText {
  struct Colors {
    let key, str, num, lit: Color
  }

  /// The text pretty-printed when it parses as an object or array, as it is otherwise
  static func pretty(_ raw: String) -> (text: String, json: Bool) {
    let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    guard trimmed.hasPrefix("{") || trimmed.hasPrefix("["),
      (try? JSONSerialization.jsonObject(with: Data(trimmed.utf8))) != nil
    else { return (raw, false) }
    // Re-indents the tokens rather than re-encoding, which would lose the key order
    var out = ""
    var depth = 0
    var inString = false
    var escaped = false
    let chars = Array(trimmed)
    var i = 0
    func newline() { out += "\n" + String(repeating: "  ", count: depth) }
    func nextSignificant(after j: Int) -> Character? {
      var k = j + 1
      while k < chars.count, chars[k].isWhitespace { k += 1 }
      return k < chars.count ? chars[k] : nil
    }
    while i < chars.count {
      let c = chars[i]
      if inString {
        out.append(c)
        if escaped { escaped = false } else if c == "\\" { escaped = true } else if c == "\"" { inString = false }
      } else {
        switch c {
        case "\"":
          inString = true
          out.append(c)
        case "{", "[":
          let close: Character = c == "{" ? "}" : "]"
          if nextSignificant(after: i) == close {
            // Empty: {} or [], as JSON.stringify writes them
            out += String(c) + String(close)
            while chars[i] != close { i += 1 }
          } else {
            out.append(c)
            depth += 1
            newline()
          }
        case "}", "]":
          depth -= 1
          newline()
          out.append(c)
        case ",":
          out.append(c)
          newline()
        case ":":
          out += ": "
        default:
          if !c.isWhitespace { out.append(c) }
        }
      }
      i += 1
    }
    return (out, true)
  }

  /// Strings (keys when followed by a colon), literals and numbers in their colors; punctuation stays the base color
  static func highlight(_ text: String, colors: Colors) -> AttributedString {
    var result = AttributedString(text)
    let pattern = #"("(?:[^"\\]|\\.)*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?"#
    guard let regex = try? NSRegularExpression(pattern: pattern) else { return result }
    let ns = text as NSString
    for match in regex.matches(in: text, range: NSRange(location: 0, length: ns.length)) {
      let isString = match.range(at: 1).location != NSNotFound
      let isKey = isString && match.range(at: 2).location != NSNotFound
      let range = isString ? match.range(at: 1) : match.range
      let token = ns.substring(with: range)
      let color = isKey ? colors.key : isString ? colors.str : ["t", "f", "n"].contains(token.first.map(String.init) ?? "") ? colors.lit : colors.num
      guard let swiftRange = Range(range, in: text),
        let lower = AttributedString.Index(swiftRange.lowerBound, within: result),
        let upper = AttributedString.Index(swiftRange.upperBound, within: result)
      else { continue }
      result[lower..<upper].foregroundColor = color
    }
    return result
  }
}
