import SwiftUI

/*
 * Email Draft – an agent-written email waiting for review, in one white card. The record it's about (reference, status,
 * amount) heads the card; below it the email: a recipient you can switch, an attachment you can remove, tone variants
 * and inline editing. The last row holds the draft's state, Discard and Send. Sending or discarding folds the email
 * into a one-line receipt with Undo; only that part glides to its new height.
 *
 *   StylebaseEmailDraft(onSend: { email in mailer.send(to: email.to.email, body: email.body) })
 *
 * Without arguments it shows the web's built-in renewal email. The recipient list is the system Menu. Colors, the
 * button height, the tone gap and the easing come from EmailDraftSpec, generated from the React file.
 */

public struct StylebaseEmailDraft: View {
  public struct Contact: Sendable, Equatable {
    public var name: String
    public var email: String
    public init(name: String, email: String) {
      self.name = name
      self.email = email
    }
  }

  /// A text variant: its button label and the email it writes for a recipient
  public struct Tone {
    public var id: String
    public var label: String
    public var body: (Contact) -> String
    public init(id: String, label: String, body: @escaping (Contact) -> String) {
      self.id = id
      self.label = label
      self.body = body
    }
  }

  /// The link appended to the email
  public struct Link: Sendable {
    public var label: String
    public var url: URL
    public init(label: String, url: URL) {
      self.label = label
      self.url = url
    }
  }

  /// What Send hands over: the text with the link appended
  public struct Email: Sendable {
    public var to: Contact
    public var body: String
    public var attachment: String?
  }

  public static let defaultContacts = [
    Contact(name: "Jonas Weber", email: "jonas@northwind.io"),
    Contact(name: "Lena Hart", email: "lena@northwind.io"),
    Contact(name: "Finance team", email: "billing@northwind.io"),
  ]

  public static let defaultTones = [
    Tone(id: "friendly", label: "Friendly") {
      "Hi \(first($0)), a heads-up that your Growth plan renews on October 9 for $8,900 a year. If you'd like to add seats or switch to monthly billing, you can review the quote here:"
    },
    Tone(id: "short", label: "Short") {
      "Hi \(first($0)), your Growth plan renews on October 9 ($8,900/year). Quote for changes:"
    },
    Tone(id: "formal", label: "Formal") {
      "Dear \($0.name), this is a reminder that your Growth subscription is scheduled to renew on October 9 at $8,900 per year. Should you wish to adjust seats or billing, please review the attached quote:"
    },
  ]

  /// The web's link: \"Review quote\" to \"#\"
  public static let defaultLink = Link(label: "Review quote", url: URL(string: "#")!)

  private enum Phase { case draft, sending, sent, discarded }

  let reference: String
  let account: String
  let amount: String
  let status: String
  let agent: String
  let contacts: [Contact]
  let attachment: String?
  let tones: [Tone]
  let link: Link?
  var onSend: ((Email) -> Void)?
  var onDiscard: (() -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.openURL) private var openURL
  @Environment(\.dynamicTypeSize) private var typeSize
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @ScaledMetric(relativeTo: .footnote) private var scale: CGFloat = 1

  @State private var to: Contact
  @State private var file: String?
  @State private var tone: String
  /// Edited text wins over the generated variant until the tone changes
  @State private var edited: String?
  @State private var editing = false
  @State private var phase = Phase.draft
  @State private var toneKey = 0
  @FocusState private var editorFocused: Bool

  public init(
    reference: String = "SUB-1182", account: String = "Northwind Logistics", amount: String = "$8,900",
    status: String = "Renews in 5 days", agent: String = "Renewal agent", contacts: [Contact] = StylebaseEmailDraft.defaultContacts,
    attachment: String? = "Renewal-quote.pdf", tones: [Tone] = StylebaseEmailDraft.defaultTones,
    link: Link? = StylebaseEmailDraft.defaultLink, onSend: ((Email) -> Void)? = nil, onDiscard: (() -> Void)? = nil
  ) {
    self.reference = reference
    self.account = account
    self.amount = amount
    self.status = status
    self.agent = agent
    self.contacts = contacts
    self.attachment = attachment
    self.tones = tones
    self.link = link
    self.onSend = onSend
    self.onDiscard = onDiscard
    // Without contacts there is no one to send to: the recipient button and Send step back
    _to = State(initialValue: contacts.first ?? Contact(name: "", email: ""))
    _file = State(initialValue: attachment)
    _tone = State(initialValue: tones.first?.id ?? "")
  }

  private var body_: String { edited ?? tones.first { $0.id == tone }?.body(to) ?? "" }
  private var open: Bool { phase == .draft || phase == .sending }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radiusLg, style: .continuous)
    let line = EmailDraftSpec.line(theme).resolve(scheme)
    VStack(spacing: 0) {
      record.hairline(.bottom, line)
      // Email ↔ receipt: only this part glides to its new height, the last row below always stays in view
      ZStack(alignment: .top) {
        if open {
          draft
            .transition(reduceMotion ? .identity : .asymmetric(insertion: .opacity.combined(with: .offset(y: 4)), removal: .opacity.animation(.easeOut(duration: 0.12))))
        } else {
          receipt
            .transition(reduceMotion ? .identity : .asymmetric(insertion: .opacity.combined(with: .offset(y: 4)), removal: .opacity.animation(.easeOut(duration: 0.12))))
        }
      }
      .clipped()
      foot.hairline(.top, line)
    }
    .frame(maxWidth: 480)
    .background(EmailDraftSpec.card(theme).resolve(scheme), in: shape)
    .clipShape(shape)
    .sbShadow(EmailDraftSpec.shadow(theme).resolve(scheme), in: shape)
    .accessibilityElement(children: .contain)
  }

  private var glide: Animation? { reduceMotion ? nil : EmailDraftSpec.ease(0.36) }

  // MARK: Record

  private var record: some View {
    // At accessibility text sizes the reference, status and amount each take a line, so none shrinks to a sliver
    let stacked = typeSize.isAccessibilitySize
    let layout = stacked ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4)) : AnyLayout(HStackLayout(spacing: 8))
    return VStack(alignment: .leading, spacing: 0) {
      layout {
        Text(reference)
          .sbText(.subheadline, .medium, lineHeight: 24)
          .foregroundStyle(EmailDraftSpec.strong(theme).resolve(scheme))
          .lineLimit(1)
          .layoutPriority(1)
          .accessibilityAddTraits(.isHeader)
        // The status gives way first, then the reference – the amount never does
        if !status.isEmpty {
          Text(status)
            .sbText(.caption, .medium)
            .foregroundStyle(EmailDraftSpec.warn(theme).resolve(scheme))
            .lineLimit(stacked ? nil : 1)
            .fixedSize(horizontal: false, vertical: stacked)
            .padding(.horizontal, 6)
            .padding(.vertical, 2)
            .background(EmailDraftSpec.warnBg(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
        }
        if !stacked { Spacer(minLength: 0) }
        Text(amount)
          .sbText(.subheadline, .medium, lineHeight: 24)
          .monospacedDigit()
          .foregroundStyle(EmailDraftSpec.strong(theme).resolve(scheme))
          .fixedSize()
          .layoutPriority(2)
      }
      .fixedSize(horizontal: false, vertical: stacked)
      Text(account)
        .sbText(.caption)
        .foregroundStyle(EmailDraftSpec.text(theme).resolve(scheme))
        .fixedSize(horizontal: false, vertical: true)
    }
    .padding(.vertical, 12)
    .padding(.horizontal, 14)
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .combine)
  }

  // MARK: Draft

  private var draft: some View {
    let line = EmailDraftSpec.line(theme).resolve(scheme)
    return VStack(alignment: .leading, spacing: 0) {
      meta
        .padding(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 12))
        .hairline(.bottom, line)
      text
        .padding(EdgeInsets(top: 14, leading: 14, bottom: 2, trailing: 14))
      tune
        .padding(EdgeInsets(top: 14, leading: 14, bottom: 14, trailing: 12))
    }
    .opacity(phase == .sending ? 0.6 : 1)
    .animation(reduceMotion ? nil : .easeInOut(duration: 0.22), value: phase == .sending)
    .allowsHitTesting(phase == .draft)
  }

  private var meta: some View {
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    let text = EmailDraftSpec.text(theme).resolve(scheme)
    let icon = EmailDraftSpec.icon(theme).resolve(scheme)
    let small = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
    // At accessibility text sizes the file drops under the recipient, so neither shrinks to a letter. AnyLayout keeps the
    // same views (and the system Menu) when it switches, where an if/else would swap in a second copy
    let layout = typeSize.isAccessibilitySize
      ? AnyLayout(VStackLayout(alignment: .leading, spacing: 6)) : AnyLayout(HStackLayout(spacing: 12))
    return layout {
      HStack(spacing: 8) {
        Text("To")
          .sbText(.footnote)
          .foregroundStyle(EmailDraftSpec.muted(theme).resolve(scheme))
          .accessibilityHidden(true)
        if to.email.isEmpty {
          Text("No recipient")
            .sbText(.footnote)
            .foregroundStyle(EmailDraftSpec.muted(theme).resolve(scheme))
        } else {
          recipient
        }
      }
      // The recipient and the file share the row; both shorten when it runs out, as on the web
      .frame(maxWidth: .infinity, alignment: .leading)
      if let file {
        HStack(spacing: 6) {
          Glyph(data: "m15.5 7.5-6.4 6.4a1.8 1.8 0 0 0 2.5 2.5l6.7-6.7a3.5 3.5 0 0 0-5-5l-6.9 6.9a5.2 5.2 0 0 0 7.4 7.4l6-6", size: 16, scale: scale)
            .foregroundStyle(icon)
          Text(file)
            .sbText(.footnote)
            .foregroundStyle(text)
            .lineLimit(1)
            .accessibilityLabel("Attachment, \(file)")
          Button {
            withAnimation(reduceMotion ? nil : .easeOut(duration: 0.22)) { self.file = nil }
          } label: {
            Glyph(data: "M7 7l10 10M17 7 7 17", size: 14, scale: scale)
              .frame(width: 30 * max(1, scale), height: 30 * max(1, scale))
          }
          .buttonStyle(Ghost(shape: small))
          .padding(.leading, -2)
          .accessibilityLabel("Remove \(file)")
        }
      } else if let attachment {
        Button {
          withAnimation(reduceMotion ? nil : .easeOut(duration: 0.22)) { file = attachment }
        } label: {
          HStack(spacing: 6) {
            Glyph(data: "M12 6v12M6 12h12", size: 16, scale: scale).foregroundStyle(icon)
            Text("Attach \(attachment)").sbText(.footnote).lineLimit(1)
          }
          .padding(EdgeInsets(top: 0, leading: 6, bottom: 0, trailing: 8))
          .frame(minHeight: m.button)
        }
        .buttonStyle(Ghost(shape: small))
        .transition(reduceMotion ? .identity : .opacity)
      }
    }
    .frame(minHeight: m.button)
    // Stacked, it keeps its own height: the card's stacks would otherwise squeeze it back to one line
    .fixedSize(horizontal: false, vertical: typeSize.isAccessibilitySize)
  }

  /// The recipient: the button-switch look, opening the system menu of contacts
  private var recipient: some View {
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    let small = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
    return Menu {
      Section("Recipient") {
        ForEach(Array(contacts.enumerated()), id: \.offset) { _, c in
          Toggle(isOn: Binding(get: { c.email == to.email }, set: { _ in pick(c) })) {
            Text(c.name)
            Text(c.email)
          }
        }
      }
    } label: {
      HStack(spacing: 6) {
        Text(to.name)
          .sbText(.footnote, .medium)
          .foregroundStyle(EmailDraftSpec.ink(theme).resolve(scheme))
          .lineLimit(1)
        Glyph(data: "m8 10 4 4 4-4", size: 16, scale: scale)
          .foregroundStyle(EmailDraftSpec.icon(theme).resolve(scheme))
      }
      .padding(EdgeInsets(top: 0, leading: 10, bottom: 0, trailing: 6))
      .frame(minHeight: m.button)
      .overlay { small.strokeBorder(EmailDraftSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
      .contentShape(small)
      .sbHitTarget(height: m.button)
    }
    .menuStyle(.button)
    .buttonStyle(.plain)
    .accessibilityLabel("To")
    .accessibilityValue("\(to.name), \(to.email)")
  }

  /// Keeps manual edits, but follows the new name in them: the full name first, then the first name alone, whole words
  private func pick(_ c: Contact) {
    let old = to
    to = c
    guard var text = edited else { return }
    let full = old.name.trimmingCharacters(in: .whitespaces)
    let given = Self.first(old)
    let parts = [
      full.isEmpty ? nil : NSRegularExpression.escapedPattern(for: full),
      given.isEmpty ? nil : "(?<![\\p{L}\\p{N}_])\(NSRegularExpression.escapedPattern(for: given))(?![\\p{L}\\p{N}_])",
    ].compactMap { $0 }
    guard !parts.isEmpty, let regex = try? NSRegularExpression(pattern: parts.joined(separator: "|")) else { return }
    let ns = text as NSString
    for match in regex.matches(in: text, range: NSRange(location: 0, length: ns.length)).reversed() {
      let found = ns.substring(with: match.range)
      let replacement = found == full ? c.name.trimmingCharacters(in: .whitespaces) : Self.first(c)
      text = (text as NSString).replacingCharacters(in: match.range, with: replacement)
    }
    edited = text
  }

  private var text: some View {
    let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
    return Group {
      if editing {
        TextField("Email text", text: Binding(get: { edited ?? "" }, set: { edited = $0 }), axis: .vertical)
          .textFieldStyle(.plain)
          .font(SBFont.font(.footnote))
          .foregroundStyle(EmailDraftSpec.strong(theme).resolve(scheme))
          .tint(EmailDraftSpec.accent(theme).resolve(scheme))
          .focused($editorFocused)
          // The prompt only names it while empty; the web's aria-label names it always
          .accessibilityLabel("Email text")
          .onChange(of: editorFocused) { _, on in if !on { editing = false } }
          .sbText(.footnote)
          .padding(.vertical, 4)
          .padding(.horizontal, 6)
          .background(EmailDraftSpec.wash(theme).resolve(scheme), in: shape)
          .overlay { shape.strokeBorder(EmailDraftSpec.line(theme).resolve(scheme), lineWidth: 0.5) }
          .padding(.vertical, -4)
          .padding(.horizontal, -6)
      } else {
        Button(action: startEditing) {
          email
            .sbText(.footnote, snap: true)
            .foregroundStyle(EmailDraftSpec.ink(theme).resolve(scheme))
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .buttonStyle(TextPress(shape: shape))
        .id(toneKey)
        .transition(reduceMotion ? .identity : .opacity.animation(.easeOut(duration: 0.28)))
        .accessibilityLabel(link.map { "\(body_) \($0.label)" } ?? body_)
        .accessibilityHint("Edits the text")
        // A tap on the text edits it; the link opens from VoiceOver's actions
        .accessibilityActions {
          if let link { Button(link.label) { openURL(link.url) } }
        }
      }
    }
  }

  /// The text with the link after it, underlined in a faint line
  private var email: Text {
    guard let link else { return Text(body_) }
    return Text(body_ + " ")
      + Text(link.label)
      .font(SBFont.font(.footnote, .medium))
      .foregroundColor(EmailDraftSpec.strong(theme).resolve(scheme))
      .underline(true, color: EmailDraftSpec.faint(theme).resolve(scheme))
  }

  private func startEditing() {
    edited = body_
    editing = true
    editorFocused = true
  }

  private var tune: some View {
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    return SBFlow(spacing: m.toneGap, lineSpacing: m.toneGap) {
      ForEach(tones, id: \.id) { t in
        let on = tone == t.id && edited == nil
        Button(t.label) { pickTone(t.id) }
          .buttonStyle(ToneStyle(on: on, height: m.button))
          .accessibilityAddTraits(on ? [.isToggle, .isSelected] : .isToggle)
      }
      Button(action: startEditing) {
        Glyph(data: "M14.5 5.5 18.5 9.5M5 19l1-4L15.5 5.5l4 4L10 19l-5 0Z", size: 16, scale: scale)
          .frame(width: max(m.button, 16 * scale + 12))
      }
      .buttonStyle(ToneStyle(on: editing, height: m.button, ghost: true))
      .padding(.leading, 2)
      .accessibilityLabel("Edit text")
      .accessibilityAddTraits(editing ? [.isToggle, .isSelected] : .isToggle)
    }
    .accessibilityElement(children: .contain)
    .accessibilityLabel("Tone")
  }

  private func pickTone(_ id: String) {
    guard id != tone || edited != nil else { return }
    tone = id
    edited = nil
    editing = false
    toneKey += 1
  }

  // MARK: Receipt

  private var receipt: some View {
    let sent = phase == .sent
    let tile = RoundedRectangle(cornerRadius: 6, style: .continuous)
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    let strong = EmailDraftSpec.strong(theme).resolve(scheme)
    let message: Text =
      sent
      ? Text("Sent to ") + Text(to.name).font(SBFont.font(.footnote, .medium)).foregroundColor(strong) + Text(file.map { " with \($0)" } ?? "")
      : Text("Draft discarded")
    return HStack(spacing: 10) {
      Glyph(data: sent ? "m6 12.5 4 4 8-9" : "M7 7l10 10M17 7 7 17", size: 14, scale: scale, lineWidth: 2)
        .foregroundStyle((sent ? EmailDraftSpec.ok(theme) : EmailDraftSpec.icon(theme)).resolve(scheme))
        .frame(width: 24 * scale, height: 24 * scale)
        .background((sent ? EmailDraftSpec.okBg(theme) : EmailDraftSpec.fill(theme)).resolve(scheme), in: tile)
      message
        .sbText(.footnote)
        .foregroundStyle(EmailDraftSpec.text(theme).resolve(scheme))
        .lineLimit(1)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityAddTraits(.updatesFrequently)
      Button("Undo") {
        withAnimation(glide) { phase = .draft }
      }
      .buttonStyle(Ghost(shape: RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous), height: m.button, padding: 10, medium: true))
    }
    .padding(EdgeInsets(top: 12, leading: 14, bottom: 12, trailing: 12))
  }

  // MARK: Last row

  private var foot: some View {
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    let ok = phase != .discarded
    let badge = phase == .sent ? "Sent" : phase == .discarded ? "Discarded" : "Ready for review"
    // On a phone the author steps back while the draft is open
    let lead = HStack(spacing: 8) {
      if !open {
        Text(agent)
          .sbText(.footnote)
          .foregroundStyle(EmailDraftSpec.ink(theme).resolve(scheme))
          .lineLimit(1)
      }
      Text(badge)
        .sbText(.caption, .medium)
        .foregroundStyle((ok ? EmailDraftSpec.ok(theme) : EmailDraftSpec.text(theme)).resolve(scheme))
        .lineLimit(1)
        .padding(.horizontal, 6)
        .padding(.vertical, 2)
        .background((ok ? EmailDraftSpec.okBg(theme) : EmailDraftSpec.fill(theme)).resolve(scheme), in: RoundedRectangle(cornerRadius: theme.shape.radiusSm, style: .continuous))
        .fixedSize()
        .id(badge)
        .transition(reduceMotion ? .identity : .opacity.animation(.easeOut(duration: 0.26)))
    }
    // Discard and Send drop to their own row when the row runs out of room, and under each other when even they don't
    return SBSplit(spacing: 8, lineSpacing: 8) {
      lead
      if open { buttons.transition(reduceMotion ? .identity : .opacity) }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(EdgeInsets(top: 10, leading: 14, bottom: 10, trailing: 10))
    .frame(minHeight: m.foot - 1)
  }

  private var buttons: some View {
    let m = EmailDraftSpec.metrics(shape: theme.shape)
    let sending = phase == .sending
    return SBSplit(spacing: 8, lineSpacing: 8, firstLeading: false) {
      Button("Discard", action: discard)
        .buttonStyle(Decision(primary: false, height: m.button))
        .disabled(sending)
      Button(action: send) {
        HStack(spacing: 6) {
          if sending {
            SendSpinner(color: EmailDraftSpec.onSolid(theme).resolve(scheme), still: reduceMotion)
              .frame(width: 12 * scale, height: 12 * scale)
            Text("Sending")
          } else {
            Text("Send email")
          }
        }
      }
      .buttonStyle(Decision(primary: true, height: m.button))
      .disabled(to.email.isEmpty)
      .allowsHitTesting(!sending)
    }
  }

  private func send() {
    guard phase == .draft, !to.email.isEmpty else { return }
    editing = false
    phase = .sending
    let email = Email(to: to, body: link.map { "\(body_) \($0.label): \($0.url.absoluteString)" } ?? body_, attachment: file)
    Task {
      try? await Task.sleep(for: .milliseconds(900))
      guard phase == .sending else { return }
      withAnimation(glide) { phase = .sent }
      AccessibilityNotification.Announcement("Sent to \(email.to.name)").post()
      onSend?(email)
    }
  }

  private func discard() {
    editing = false
    withAnimation(glide) { phase = .discarded }
    AccessibilityNotification.Announcement("Draft discarded").post()
    onDiscard?()
  }

  static func first(_ c: Contact) -> String {
    c.name.split(whereSeparator: \.isWhitespace).first.map(String.init) ?? ""
  }

  // MARK: - Pieces

  /// A line icon on the web's 24 × 24 grid
  private struct Glyph: View {
    let data: String
    let size: CGFloat
    let scale: CGFloat
    var lineWidth: CGFloat = 1.6
    var body: some View {
      SVGPath(data: data, viewBox: 24)
        .stroke(style: StrokeStyle(lineWidth: lineWidth * scale, lineCap: .round, lineJoin: .round))
        .frame(width: size * scale, height: size * scale)
        .accessibilityHidden(true)
    }
  }

  /// Sending: a ring with a solid quarter, turning
  private struct SendSpinner: View {
    let color: Color
    let still: Bool
    var body: some View {
      TimelineView(.animation(paused: still)) { context in
        let turn = still ? 0 : context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 0.7) / 0.7 * 360
        ZStack {
          Circle().strokeBorder(color.opacity(0.3), lineWidth: 1.5)
          Circle().inset(by: 0.75).trim(from: 0.875, to: 1.125).stroke(color, lineWidth: 1.5)
          Circle().inset(by: 0.75).trim(from: 0, to: 0.125).stroke(color, lineWidth: 1.5)
        }
        .rotationEffect(.degrees(turn))
      }
      .accessibilityHidden(true)
    }
  }

  /// The email text: a press shows the web's hover wash around it
  private struct TextPress<S: Shape>: ButtonStyle {
    let shape: S
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      configuration.label
        .padding(.vertical, 4)
        .padding(.horizontal, 6)
        .background(configuration.isPressed ? EmailDraftSpec.wash(theme).resolve(scheme) : .clear, in: shape)
        .padding(.vertical, -4)
        .padding(.horizontal, -6)
    }
  }

  /// Quiet buttons (remove, attach, Undo): a press shows the web's hover wash
  private struct Ghost<S: Shape>: ButtonStyle {
    let shape: S
    var height: CGFloat? = nil
    var padding: CGFloat = 0
    var medium = false
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let pressed = configuration.isPressed
      configuration.label
        .sbText(.footnote, medium ? .medium : .regular)
        .foregroundStyle((pressed || medium ? EmailDraftSpec.ink(theme) : EmailDraftSpec.text(theme)).resolve(scheme))
        .padding(.horizontal, padding)
        .frame(minHeight: height)
        .background(pressed ? EmailDraftSpec.wash(theme).resolve(scheme) : .clear, in: shape)
        .contentShape(shape)
        .sbHitTarget(height: height ?? 30)
    }
  }

  /// A tone: the tab-button look, a hairline and gray text; picked, the gray fill. The pencil is a ghost icon button.
  private struct ToneStyle: ButtonStyle {
    let on: Bool
    let height: CGFloat
    var ghost = false
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous)
      let pressed = configuration.isPressed
      let ink = on || pressed ? EmailDraftSpec.ink(theme) : ghost ? EmailDraftSpec.icon(theme) : EmailDraftSpec.text(theme)
      configuration.label
        .sbText(.footnote, .medium)
        .lineLimit(1)
        .foregroundStyle(ink.resolve(scheme))
        .padding(.horizontal, ghost ? 0 : 8)
        .padding(.vertical, 4)
        .frame(minHeight: height)
        .background(on ? EmailDraftSpec.fill(theme).resolve(scheme) : pressed ? EmailDraftSpec.wash(theme).resolve(scheme) : .clear, in: shape)
        .overlay { if !ghost { shape.strokeBorder(EmailDraftSpec.line(theme).resolve(scheme), lineWidth: 0.5) } }
        .animation(.easeOut(duration: 0.16), value: on)
        .sbHitTarget(height: height)
    }
  }

  /// Discard: white with the card's hairline shadow; Send: the dark chip. A press scales them down a little.
  private struct Decision: ButtonStyle {
    let primary: Bool
    let height: CGFloat
    @Environment(\.stylebaseTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
      let shape = RoundedRectangle(cornerRadius: theme.shape.radius - 1, style: .continuous)
      let pressed = configuration.isPressed && isEnabled
      let fill: Color =
        primary
        ? (pressed ? EmailDraftSpec.strong(theme) : EmailDraftSpec.solid(theme)).resolve(scheme)
        : EmailDraftSpec.card(theme).resolve(scheme)
      configuration.label
        .sbText(.footnote, .medium)
        .lineLimit(1)
        .foregroundStyle((primary ? EmailDraftSpec.onSolid(theme) : EmailDraftSpec.strong(theme)).resolve(scheme))
        .padding(.horizontal, 10)
        .frame(minHeight: height)
        .background(fill, in: shape)
        .overlay { if pressed && !primary { shape.fill(EmailDraftSpec.wash(theme).resolve(scheme)) } }
        .sbShadow(primary ? [] : EmailDraftSpec.shadow(theme).resolve(scheme), in: shape)
        .scaleEffect(pressed ? 0.97 : 1)
        .animation(reduceMotion ? nil : EmailDraftSpec.ease(0.16), value: pressed)
        .sbHitTarget(height: height)
    }
  }
}
