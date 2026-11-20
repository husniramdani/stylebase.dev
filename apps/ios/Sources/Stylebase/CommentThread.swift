import SwiftUI

#if canImport(UIKit)
  import UIKit
#endif

/*
 * Comment Thread – one comment with its replies, including an assistant that reports what it did: one white card with
 * the heading on top, the conversation in the middle and the reply field lying right in the card as its last row.
 * An assistant's status line folds open to show the details; replying shows a shimmering "Thinking…" while an async
 * answer comes back.
 *
 *   StylebaseCommentThread(messages: thread, currentUser: me, assistant: atlas) { text in
 *     await atlasClient.answer(text)   // a message to add, or nil to just post the reply
 *   }
 *
 * Only the conversation scrolls, past 340pt; the reply row always stays in view. VoiceOver reads the title as a
 * heading, each message as its author, time and text, and the status line as a button that is expanded or collapsed.
 * Colors, the touch sizes and the easing come from CommentThreadSpec, generated from the React file.
 */

public struct StylebaseCommentThread: View {
  public struct Author: Sendable {
    public var name: String
    /// A picture; without one the avatar shows the initials
    public var avatar: Image?
    /// Shows the assistant mark (a blue-to-violet circle) when there's no avatar
    public var assistant: Bool

    public init(name: String, avatar: Image? = nil, assistant: Bool = false) {
      self.name = name
      self.avatar = avatar
      self.assistant = assistant
    }
  }

  public struct Message: Identifiable, Sendable {
    public var id: String
    public var author: Author
    public var createdAt: Date
    public var text: String
    /// Assistant replies: a short status line that folds open to show the details
    public var status: String?
    public var details: [String]

    public init(id: String, author: Author, createdAt: Date, text: String, status: String? = nil, details: [String] = []) {
      self.id = id
      self.author = author
      self.createdAt = createdAt
      self.text = text
      self.status = status
      self.details = details
    }
  }

  var title: String
  let currentUser: Author
  /// The assistant that answers – shown while a reply is thinking
  var assistant: Author?
  /// Called with every new reply. Return a message to let the assistant answer; nil just posts the reply
  var onReply: ((String) async -> Message?)?
  var onClose: (() -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1
  @State private var messages: [Message]
  /// Assistant replies that are there from the start come in a beat after the comment above them
  @State private var firstIds: Set<String>
  @State private var open: Set<String> = []
  @State private var draft = ""
  @State private var thinking = false
  @State private var shown = false

  public init(
    title: String = "Comment", messages: [Message], currentUser: Author, assistant: Author? = nil,
    onReply: ((String) async -> Message?)? = nil, onClose: (() -> Void)? = nil
  ) {
    self.title = title
    self.currentUser = currentUser
    self.assistant = assistant
    self.onReply = onReply
    self.onClose = onClose
    _messages = State(initialValue: messages)
    _firstIds = State(initialValue: Set(messages.filter(\.author.assistant).map(\.id)))
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    VStack(spacing: 0) {
      head
      // Only the conversation scrolls – the reply row below always stays in view
      SBMaxHeight(max: 340) {
        ScrollViewReader { proxy in
          ScrollView {
            conversation
          }
          .scrollIndicators(.hidden)
          .defaultScrollAnchor(.bottom)
          // Soft edges at the top and towards the reply row, so nothing ends in a hard cut
          .mask {
            GeometryReader { box in
              let h = max(box.size.height, 1)
              LinearGradient(
                stops: [
                  .init(color: .clear, location: 0), .init(color: .black, location: min(0.5, 12 / h)),
                  .init(color: .black, location: max(0.5, 1 - 10 / h)), .init(color: .clear, location: 1),
                ],
                startPoint: .top, endPoint: .bottom)
            }
          }
          // Follow the conversation as it grows
          .onChange(of: messages.count + (thinking ? 1 : 0)) {
            withAnimation(reduceMotion ? nil : CommentThreadSpec.ease(0.38)) { proxy.scrollTo("end", anchor: .bottom) }
          }
        }
      }
      composer
    }
    .frame(maxWidth: 420)
    .background(CommentThreadSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(CommentThreadSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
    .accessibilityLabel(title)
    .onAppear { shown = true }
  }

  // MARK: Header

  private var head: some View {
    let m = CommentThreadSpec.metrics(shape: theme.shape)
    let titleText = Text(title)
      .sbText(.footnote, .medium, snap: true)
      .foregroundStyle(CommentThreadSpec.strong(theme).resolve(scheme))
      .lineLimit(2)
      .accessibilityAddTraits(.isHeader)
    let countText = Text("\(Self.number(messages.count)) \(messages.count == 1 ? "message" : "messages")")
      .sbText(.caption, snap: true)
      .monospacedDigit()
      .foregroundStyle(CommentThreadSpec.muted(theme).resolve(scheme))
      .fixedSize()
    return HStack(spacing: 8) {
      // Side by side as on the web; with large text that doesn't fit, the count goes under the title
      ViewThatFits(in: .horizontal) {
        HStack(spacing: 8) { titleText.fixedSize(); countText }
        VStack(alignment: .leading, spacing: 0) { titleText; countText }
      }
      Spacer(minLength: 0)
      if let onClose {
        Button(action: onClose) {
          Glyph(data: "m4.5 4.5 7 7M11.5 4.5l-7 7", scale: scale)
        }
        .buttonStyle(IconStyle(side: m.iconButton, fill: nil))
        .accessibilityLabel("Close comment")
      }
    }
    .padding(EdgeInsets(top: 10, leading: 16, bottom: 10, trailing: 10))
    // 48 with the hairline under it
    .frame(minHeight: 47)
    .hairline(.bottom, CommentThreadSpec.line(theme).resolve(scheme))
  }

  // MARK: Conversation

  private var conversation: some View {
    VStack(alignment: .leading, spacing: 16) {
      ForEach(messages) { message in
        MessageView(
          message: message, open: open.contains(message.id), delay: firstIds.contains(message.id) ? 0.7 : 0, shown: shown,
          reduceMotion: reduceMotion
        ) { toggle(message.id) }
      }
      if thinking, let assistant {
        VStack(alignment: .leading, spacing: 4) {
          Meta(author: assistant, time: nil)
          ThinkingText()
            .padding(.leading, 28)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(assistant.name) is thinking")
        .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: 4)))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(EdgeInsets(top: 16, leading: 16, bottom: 12, trailing: 16))
    .id("end")
    .animation(reduceMotion ? nil : CommentThreadSpec.ease(0.42), value: messages.count)
    .animation(reduceMotion ? nil : CommentThreadSpec.ease(0.42), value: thinking)
  }

  private func toggle(_ id: String) {
    withAnimation(reduceMotion ? nil : CommentThreadSpec.ease(0.32)) {
      if open.contains(id) { open.remove(id) } else { open.insert(id) }
    }
  }

  // MARK: Reply row

  private var composer: some View {
    let m = CommentThreadSpec.metrics(shape: theme.shape)
    let canSend = !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !thinking
    let faint = CommentThreadSpec.faint(theme).resolve(scheme)
    return HStack(spacing: 8) {
      TextField("Reply", text: $draft, prompt: Text(assistant.map { "Reply, or ask @\($0.name)…" } ?? "Add comment…").foregroundStyle(faint))
        .textFieldStyle(.plain)
        .font(SBFont.font(.footnote))
        .foregroundStyle(CommentThreadSpec.strong(theme).resolve(scheme))
        .tint(CommentThreadSpec.accent(theme).resolve(scheme))
        .submitLabel(.send)
        .onSubmit(send)
        .frame(minHeight: m.input)
      Button(action: send) {
        Glyph(data: "M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75", scale: scale, lineWidth: 1.6)
      }
      .buttonStyle(IconStyle(side: m.iconButton, fill: canSend ? .solid : .quiet))
      .disabled(!canSend)
      .accessibilityLabel("Send reply")
    }
    .padding(EdgeInsets(top: 4, leading: 16, bottom: 10, trailing: 10))
  }

  private func send() {
    let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !text.isEmpty, !thinking else { return }
    draft = ""
    messages.append(Message(id: "m-\(UUID().uuidString)", author: currentUser, createdAt: Date(), text: text))
    guard let onReply else { return }
    thinking = true
    Task {
      let reply = await onReply(text)
      thinking = false
      if var reply {
        reply.createdAt = Date()
        messages.append(reply)
      }
    }
  }

  /// 1284 → "1,284"
  static func number(_ n: Int) -> String { n.formatted(.number.locale(Locale(identifier: "en_US"))) }

  /// "just now", "3min ago", "3h ago", "2d ago", "4mo ago", "2y ago" – rounded as the web rounds them
  static func ago(_ date: Date, now: Date) -> String {
    let s = max(0, Int(now.timeIntervalSince(date).rounded()))
    if s < 45 { return "just now" }
    let m = Int((Double(s) / 60).rounded())
    if m < 60 { return "\(m)min ago" }
    let h = Int((Double(m) / 60).rounded())
    if h < 24 { return "\(h)h ago" }
    let d = Int((Double(h) / 24).rounded())
    if d < 30 { return "\(d)d ago" }
    return d < 365 ? "\(Int((Double(d) / 30).rounded()))mo ago" : "\(Int((Double(d) / 365).rounded()))y ago"
  }

  // MARK: - Pieces

  /// One message: the name row, then text and status lined up with the name. It builds up piece by piece.
  private struct MessageView: View {
    let message: Message
    let open: Bool
    let delay: Double
    let shown: Bool
    let reduceMotion: Bool
    let toggle: () -> Void

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
      VStack(alignment: .leading, spacing: 0) {
        Meta(author: message.author, time: message.createdAt)
          .modifier(BuildIn(shown: shown, delay: delay, reduceMotion: reduceMotion))
        if !message.text.isEmpty {
          MessageText(text: message.text)
            .padding(.top, 4)
            .padding(.leading, 28)
            .modifier(BuildIn(shown: shown, delay: delay + 0.08, reduceMotion: reduceMotion))
        }
        if let status = message.status {
          Status(status: status, details: message.details, open: open, reduceMotion: reduceMotion, toggle: toggle)
            .padding(.top, 4)
            .padding(.leading, 22)
            .modifier(BuildIn(shown: shown, delay: delay + (message.text.isEmpty ? 0.08 : 0.16), reduceMotion: reduceMotion))
        }
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .accessibilityElement(children: .contain)
    }
  }

  /// Fades up 4pt once the thread shows, after its delay
  private struct BuildIn: ViewModifier {
    let shown: Bool
    let delay: Double
    let reduceMotion: Bool
    func body(content: Content) -> some View {
      content
        .opacity(shown || reduceMotion ? 1 : 0)
        .offset(y: shown || reduceMotion ? 0 : 4)
        .animation(reduceMotion ? nil : CommentThreadSpec.ease(0.42).delay(delay), value: shown)
    }
  }

  /// Avatar, name and how long ago
  private struct Meta: View {
    let author: Author
    let time: Date?

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
      HStack(spacing: 8) {
        AvatarView(author: author)
        Text(author.name)
          .sbText(.footnote, .medium, snap: true)
          .foregroundStyle(CommentThreadSpec.strong(theme).resolve(scheme))
          .lineLimit(1)
        Spacer(minLength: 0)
        if let time {
          TimelineView(.periodic(from: .now, by: 30)) { context in
            Text(StylebaseCommentThread.ago(time, now: context.date))
              .sbText(.caption, snap: true)
              .monospacedDigit()
              .foregroundStyle(CommentThreadSpec.faint(theme).resolve(scheme))
              .fixedSize()
          }
        }
      }
      .accessibilityElement(children: .combine)
    }
  }

  /// A picture, the assistant mark, or the initials on a gray circle
  private struct AvatarView: View {
    let author: Author

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    var body: some View {
      let side = 20 * scale
      Group {
        if let avatar = author.avatar {
          avatar.resizable().scaledToFill()
            .frame(width: side, height: side)
            .clipShape(Circle())
            .overlay { Circle().stroke(CommentThreadSpec.avatarRing(theme).resolve(scheme), lineWidth: 0.5).padding(-0.25) }
        } else if author.assistant {
          // The web's 24 × 24 mark: a full circle, blue to violet from (3, 3) to (21, 21)
          Circle().fill(
            LinearGradient(
              stops: [
                .init(color: Color(red: 0x5b / 255, green: 0x9d / 255, blue: 1), location: 0),
                .init(color: Color(red: 0x2f / 255, green: 0x6b / 255, blue: 1), location: 0.5),
                .init(color: Color(red: 0x8b / 255, green: 0x5c / 255, blue: 0xf6 / 255), location: 1),
              ],
              startPoint: UnitPoint(x: 3.0 / 24, y: 3.0 / 24), endPoint: UnitPoint(x: 21.0 / 24, y: 21.0 / 24))
          )
          .frame(width: side, height: side)
        } else {
          Text(initials(author.name))
            .font(SBFont.font(size: 9, relativeTo: .footnote, .medium))
            .foregroundStyle(CommentThreadSpec.text(theme).resolve(scheme))
            .frame(width: side, height: side)
            .background(CommentThreadSpec.fill(theme).resolve(scheme), in: Circle())
        }
      }
      .accessibilityHidden(true)
    }

    /// Two initials from whole letters – skips emoji and stray spaces, so "🦊 Fox" gives "F"
    private func initials(_ name: String) -> String {
      String(
        name.split(whereSeparator: \.isWhitespace)
          .compactMap { $0.first(where: { $0.isLetter || $0.isNumber }) }
          .prefix(2)
      ).uppercased()
    }
  }

  /// The text; one that starts with /edit shows it as a small gray tag
  private struct MessageText: View {
    let text: String

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    var body: some View {
      let ink = CommentThreadSpec.ink(theme).resolve(scheme)
      let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
      if let rest = Self.command(trimmed) {
        // The tag always starts the text, so it sits at the top left of the first line: the text keeps its room with a
        // blank inline image, and the tag is drawn over that room
        let tag = Self.tagWidth(scale: scale)
        (Text(Image(size: CGSize(width: tag + 1 * scale, height: 1)) { _ in }) + Text(" " + rest))
          .sbText(.footnote, snap: true)
          .foregroundStyle(ink)
          .overlay(alignment: .topLeading) {
            Text("/edit")
              .font(SBFont.font(size: 12, relativeTo: .footnote, .medium))
              .foregroundStyle(CommentThreadSpec.text(theme).resolve(scheme))
              .lineLimit(1)
              .fixedSize()
              .frame(width: tag, height: 18 * scale)
              .background(CommentThreadSpec.wash(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
              // Its baseline on the line's: 14.73 down the 20pt line, 13.37 down the 18pt tag
              .offset(y: 1.36 * scale)
              .accessibilityHidden(true)
          }
          .accessibilityElement(children: .ignore)
          .accessibilityLabel("/edit " + rest)
      } else {
        Text(text)
          .sbText(.footnote, snap: true)
          .foregroundStyle(ink)
      }
    }

    /// The text after "/edit", or nil when it isn't a command
    static func command(_ text: String) -> String? {
      guard text.lowercased().hasPrefix("/edit") else { return nil }
      let after = text.dropFirst(5)
      if let next = after.first, next.isLetter || next.isNumber || next == "_" { return nil }
      return String(after.drop(while: \.isWhitespace))
    }

    /// "/edit" in 12pt Inter Medium, plus 5 each side
    static func tagWidth(scale: CGFloat) -> CGFloat {
      #if canImport(UIKit)
        _ = SBFont.font(.caption, .medium)
        if let font = UIFont(name: SBFont.Weight.medium.rawValue, size: 12 * scale) {
          return ceil(("/edit" as NSString).size(withAttributes: [.font: font]).width) + 10 * scale
        }
      #endif
      return 38 * scale
    }
  }

  /// The status: a green check, the line and a chevron that folds the details open
  private struct Status: View {
    let status: String
    let details: [String]
    let open: Bool
    let reduceMotion: Bool
    let toggle: () -> Void

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    var body: some View {
      let m = CommentThreadSpec.metrics(shape: theme.shape)
      let hasDetails = !details.isEmpty
      VStack(alignment: .leading, spacing: 0) {
        Button(action: toggle) {
          HStack(spacing: 6) {
            SVGPath(
              data: "M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z",
              viewBox: 16
            )
            .fill(CommentThreadSpec.ok(theme).resolve(scheme), style: FillStyle(eoFill: true))
            .frame(width: 16 * scale, height: 16 * scale)
            Text(status)
              .sbText(.footnote, .medium, snap: true)
              .foregroundStyle(CommentThreadSpec.ink(theme).resolve(scheme))
              .lineLimit(1)
            if hasDetails {
              Glyph(data: "m5 6.5 3 3 3-3", scale: scale)
                .foregroundStyle(CommentThreadSpec.icon(theme).resolve(scheme))
                .rotationEffect(.degrees(open ? 180 : 0))
            }
          }
          .padding(.leading, 6)
          .padding(.trailing, 4)
          .frame(minHeight: m.iconButton)
        }
        .buttonStyle(Wash())
        .disabled(!hasDetails)
        .sbHitTarget(height: m.iconButton)
        .accessibilityValue(hasDetails ? (open ? "Expanded" : "Collapsed") : "")
        .accessibilityHint(hasDetails ? "Shows what was done" : "")

        if open && hasDetails {
          VStack(alignment: .leading, spacing: 4) {
            ForEach(Array(details.enumerated()), id: \.offset) { i, detail in
              Text(detail)
                .sbText(.footnote, snap: true)
                .foregroundStyle(CommentThreadSpec.text(theme).resolve(scheme))
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(alignment: .topLeading) {
                  Branch(first: i == 0, scale: scale)
                    .stroke(CommentThreadSpec.tree(theme).resolve(scheme), lineWidth: 1)
                }
            }
          }
          .padding(.top, 2)
          .padding(.leading, 28)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -4)))
        }
      }
    }
  }

  /// A thin tree line for one detail: down on the axis of the check icon, then a rounded turn right to the text
  private struct Branch: Shape {
    let first: Bool
    let scale: CGFloat
    func path(in rect: CGRect) -> Path {
      // The web's ::before box, from the detail's top left: left -14.5, top -3 (the first -9), 9 wide, its bottom
      // at 10.5 – the 1pt lines run down its left and along its bottom, with a 5pt corner
      let x = -14 * scale, bottom = 10 * scale, end = -5.5 * scale, r = 5 * scale
      var path = Path()
      path.move(to: CGPoint(x: x, y: (first ? -9 : -3) * scale))
      path.addLine(to: CGPoint(x: x, y: bottom - r))
      path.addQuadCurve(to: CGPoint(x: x + r, y: bottom), control: CGPoint(x: x, y: bottom))
      path.addLine(to: CGPoint(x: end, y: bottom))
      return path
    }
  }

  /// "Thinking…" in gray with a lighter band sweeping across
  private struct ThinkingText: View {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    @Environment(\.stylebaseMotion) private var motion

    var body: some View {
      Text("Thinking…")
        .sbText(.footnote, snap: true)
        .foregroundStyle(CommentThreadSpec.muted(theme).resolve(scheme))
        .overlay {
          if motion && !systemReduceMotion {
            TimelineView(.animation) { context in
              // The web's 300%-wide band moving from 100% to 0% over 1.4s
              let phase = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.4) / 1.4
              let center = -0.5 + 2 * phase
              Text("Thinking…")
                .sbText(.footnote, snap: true)
                .foregroundStyle(CommentThreadSpec.shine(theme).resolve(scheme))
                .mask(
                  LinearGradient(
                    stops: [
                      .init(color: .clear, location: 0), .init(color: .clear, location: 0.38), .init(color: .black, location: 0.5),
                      .init(color: .clear, location: 0.62), .init(color: .clear, location: 1),
                    ],
                    startPoint: UnitPoint(x: center - 1.5, y: 0.5), endPoint: UnitPoint(x: center + 1.5, y: 0.5)))
            }
          }
        }
    }
  }

  /// A 16pt line icon on the web's 16 × 16 grid
  private struct Glyph: View {
    let data: String
    let scale: CGFloat
    var lineWidth: CGFloat = 1.1
    var body: some View {
      SVGPath(data: data, viewBox: 16)
        .stroke(style: StrokeStyle(lineWidth: lineWidth * scale, lineCap: .round, lineJoin: .round))
        .frame(width: 16 * scale, height: 16 * scale)
        .accessibilityHidden(true)
    }
  }

  /// A square icon button: ghost (close), a quiet gray tile (send with nothing to send) or the dark chip (send)
  private struct IconStyle: ButtonStyle {
    enum Fill { case quiet, solid }
    let side: CGFloat
    let fill: Fill?

    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed
      let (ink, background): (Color, Color) =
        switch fill {
        case nil:
          (
            (pressed ? CommentThreadSpec.ink(theme) : CommentThreadSpec.icon(theme)).resolve(scheme),
            pressed ? CommentThreadSpec.wash(theme).resolve(scheme) : .clear
          )
        case .quiet: (CommentThreadSpec.faint(theme).resolve(scheme), CommentThreadSpec.fill(theme).resolve(scheme))
        case .solid: (CommentThreadSpec.onSolid(theme).resolve(scheme), CommentThreadSpec.solid(theme).resolve(scheme))
        }
      configuration.label
        .foregroundStyle(ink)
        .frame(width: max(side, 16 * scale + 12), height: max(side, 16 * scale + 12))
        .background(background, in: shape)
        .scaleEffect(fill == .solid && pressed ? 0.94 : 1)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.18), value: fill == .solid)
        .animation(reduceMotion ? nil : CommentThreadSpec.ease(0.16), value: pressed)
        // The touch area: 44 × 44 around the square, without changing the layout
        .padding(max(0, (SBMotion.hitTarget - side) / 2))
        .contentShape(Rectangle())
        .padding(-max(0, (SBMotion.hitTarget - side) / 2))
    }
  }

  /// No hover on touch: a press shows the web's hover wash
  private struct Wash: ButtonStyle {
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .background(
          configuration.isPressed ? CommentThreadSpec.wash(theme).resolve(scheme) : .clear,
          in: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous))
    }
  }
}
