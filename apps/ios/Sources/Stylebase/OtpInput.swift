import SwiftUI

/*
 * OTP Input – one box per character of a one-time code. A blue ring shows where the next character goes; while the
 * code is checked a light band passes over the boxes; a wrong code turns them red with a message under them; and
 * "Resend code" appears once a countdown is over.
 *
 *   StylebaseOtpInput(code: $code, status: status, errorMessage: "That code didn't work.") { code in verify(code) }
 *
 * One real, invisible text field takes the typing, paste and the code from Messages (.oneTimeCode), so the keyboard
 * and VoiceOver work as usual. Sizes, colors and motion come from OtpInputSpec, generated from the React file.
 */

public struct StylebaseOtpInput: View {
  @Binding var code: String
  var length: Int
  /// A small dash between the boxes, after this many (nil: none)
  var separatorAfter: Int?
  /// Digits only (number pad); false allows letters too, shown in capitals
  var numeric: Bool
  var status: OtpInputSpec.Status
  /// Shown below the boxes while status is .error
  var errorMessage: String?
  /// Clears the boxes shortly after an error, ready for the next try
  var clearOnError: Bool
  var successLabel: String
  /// Seconds until the code can be resent
  var resendIn: Int
  /// Shows "Resend code" below the boxes once the countdown is over
  var onResend: (() -> Void)?
  var align: OtpInputSpec.Align
  /// VoiceOver's name for the field
  var label: String
  var onComplete: ((String) -> Void)?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.isEnabled) private var isEnabled
  @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
  @Environment(\.stylebaseMotion) private var motion
  private var reduceMotion: Bool { systemReduceMotion || !motion }
  @FocusState private var focused: Bool
  @State private var width: CGFloat = 0
  @State private var left: Int
  @State private var clearing = false
  /// Counts wrong codes; each new one plays the shake
  @State private var shakes = 0

  public init(
    code: Binding<String>, length: Int = 6, separator: Bool = false, numeric: Bool = true,
    status: OtpInputSpec.Status = .idle, errorMessage: String? = nil, clearOnError: Bool = true,
    successLabel: String = "Verified", resendIn: Int = 30, onResend: (() -> Void)? = nil,
    align: OtpInputSpec.Align = .start, label: String = "Verification code", onComplete: ((String) -> Void)? = nil
  ) {
    self._code = code
    self.length = min(max(1, length), 24)
    self.separatorAfter = separator ? self.length / 2 : nil
    self.numeric = numeric
    self.status = status
    self.errorMessage = errorMessage
    self.clearOnError = clearOnError
    self.successLabel = successLabel
    self.resendIn = max(0, resendIn)
    self.onResend = onResend
    self.align = align
    self.label = label
    self.onComplete = onComplete
    self._left = State(initialValue: max(0, resendIn))
  }

  private var busy: Bool { status == .verifying || status == .success }
  private var chars: [Character] { Array(code.prefix(length)) }

  public var body: some View {
    let m = OtpInputSpec.metrics(shape: theme.shape)
    let hasSep = separatorAfter.map { $0 > 0 && $0 < length } ?? false
    let room = width - 6 - CGFloat(length - 1) * m.gap - (hasSep ? m.gap + 8 : 0)
    // The boxes scale down to fit narrow rooms, up to 40pt
    let size = width > 0 ? min(m.box, room / CGFloat(length)) : m.box
    let stack = align == .center ? HorizontalAlignment.center : .leading

    VStack(alignment: stack, spacing: 0) {
      ZStack {
        // A code reads left to right in every language, as on the web (dir="ltr")
        boxes(size: size, gap: m.gap, hasSep: hasSep)
          .environment(\.layoutDirection, .leftToRight)
          // A wrong code: a calm shake, the web's -6, 5, -3, 2pt over 420ms with ease-out across the whole run
          .keyframeAnimator(initialValue: CGFloat(0), trigger: shakes) { view, x in
            view.offset(x: x)
          } keyframes: { _ in
            KeyframeTrack {
              // Each step's share of the 420ms, where ease-out reaches 20%, 40%, … of the way
              for (x, end, start) in [(-6, 0.1259, 0.0), (5, 0.2661, 0.1259), (-3, 0.4246, 0.2661), (2, 0.6161, 0.4246), (0, 1, 0.6161)] {
                LinearKeyframe(CGFloat(x), duration: 0.42 * (end - start))
              }
            }
          }
        if status == .success { pill(size: size) }
      }
      .padding(.vertical, 3)
      .background {
        // The real field: invisible, under the boxes, so it takes the keyboard, paste and Messages' code
        TextField(label, text: input)
          .textFieldStyle(.plain)
          .focused($focused)
          .textContentType(.oneTimeCode)
          #if os(iOS)
            .keyboardType(numeric ? .numberPad : .asciiCapable)
            .textInputAutocapitalization(.characters)
          #endif
          .autocorrectionDisabled()
          .disabled(busy || !isEnabled)
          // Its text and caret stay clear: the boxes are see-through when the code is wrong
          .foregroundStyle(.clear)
          .tint(.clear)
          .opacity(0.02)
          .accessibilityLabel("\(label), \(length) \(numeric ? (length == 1 ? "digit" : "digits") : (length == 1 ? "character" : "characters"))")
          .accessibilityValue(code)
          .accessibilityHint(status == .error ? errorMessage ?? "" : "")
      }
      .contentShape(Rectangle())
      .onTapGesture { if !busy { focused = true } }
      .frame(maxWidth: .infinity, alignment: align == .center ? .center : .leading)
      .onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { width = $0 }

      if status == .error, let errorMessage {
        message(errorMessage)
          .transition(reduceMotion ? .identity : .opacity.combined(with: .offset(y: -4)))
      }
      if onResend != nil && status != .success { resend }
    }
    .animation(reduceMotion ? nil : OtpInputSpec.ease(0.3), value: status)
    .opacity(isEnabled ? 1 : 0.55)
    .onChange(of: status) { _, new in
      guard new == .error else { return }
      if !reduceMotion { shakes += 1 }
      guard clearOnError else { return }
      Task {
        try? await Task.sleep(for: .milliseconds(700))
        withAnimation(reduceMotion ? nil : .easeOut(duration: 0.24)) { clearing = true }
        try? await Task.sleep(for: .milliseconds(300))
        code = ""
        clearing = false
        focused = true
      }
    }
    .task(id: left) {
      guard onResend != nil, left > 0 else { return }
      try? await Task.sleep(for: .seconds(1))
      left -= 1
    }
  }

  /// Keeps only the characters the code allows: digits (full-width and Arabic-Indic ones too), or letters in capitals
  private var input: Binding<String> {
    Binding(
      get: { code },
      set: { typed in
        let cleaned = typed.precomposedStringWithCompatibilityMapping.compactMap { c -> Character? in
          if let d = c.wholeNumberValue, (0...9).contains(d) { return Character(String(d)) }
          return !numeric && c.isASCII && c.isLetter ? Character(c.uppercased()) : nil
        }
        let next = String(cleaned.prefix(length))
        guard next != code else { return }
        code = next
        if next.count == length { onComplete?(next) }
      }
    )
  }

  private func boxes(size: CGFloat, gap: CGFloat, hasSep: Bool) -> some View {
    let active = min(chars.count, length - 1)
    // The ring shows where the next character goes: while focused, or mid-way through a code
    let showRing = !busy && isEnabled && (focused || (!chars.isEmpty && chars.count < length))
    let shape = RoundedRectangle(cornerRadius: size * 0.2, style: .continuous)
    return HStack(spacing: gap) {
      ForEach(0..<length, id: \.self) { i in
        if hasSep && i == separatorAfter {
          RoundedRectangle(cornerRadius: 1).fill(OtpInputSpec.faint(theme).resolve(scheme)).frame(width: 8, height: 1)
            .opacity(status == .success ? 0 : 1)
        }
        box(i, size: size, shape: shape)
          .overlay {
            if showRing && i == active { ring(shape: shape, empty: i >= chars.count) }
          }
      }
    }
    .animation(reduceMotion ? nil : OtpInputSpec.ease(0.26), value: active)
  }

  private func box(_ i: Int, size: CGFloat, shape: RoundedRectangle) -> some View {
    let char = i < chars.count ? String(chars[i]) : ""
    let error = status == .error
    let verifying = status == .verifying
    let fill: Color =
      error
      ? OtpInputSpec.dangerTint(theme).resolve(scheme)
      : verifying ? OtpInputSpec.wash(theme).resolve(scheme) : OtpInputSpec.card(theme).resolve(scheme)
    let ink: SBColor = error ? OtpInputSpec.danger(theme) : verifying ? OtpInputSpec.text(theme) : OtpInputSpec.ink(theme)
    let line = OtpInputSpec.line(theme)
    return ZStack {
      if !char.isEmpty {
        Text(char)
          .font(SBFont.fixed(min(15, size * 0.375), .medium))
          .monospacedDigit()
          .foregroundStyle(ink.resolve(scheme))
          .id(char + "\(i)")
          .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.7)).combined(with: .offset(y: 4)))
          .opacity(clearing ? 0 : 1)
      }
    }
    .frame(width: size, height: size * 1.1)
    .background(fill, in: shape)
    .overlay {
      // Verifying: a lighter band passes over the boxes, one after another
      if verifying && !reduceMotion { Sweep(index: i, color: OtpInputSpec.shine(theme).resolve(scheme)).clipShape(shape) }
    }
    .sbShadow(
      verifying
        ? [SBShadow(x: 0, y: 0, blur: 0, spread: 0.5, color: scheme == .dark ? line.dark : line.light)]
        : OtpInputSpec.shadow(theme).resolve(scheme),
      // The error and verifying fills are see-through; as with css box-shadow, nothing is drawn under the box
      in: shape, hollow: true
    )
    .opacity(status == .success ? 0 : 1)
    .scaleEffect(status == .success ? 0.7 : 1)
    .animation(reduceMotion ? nil : OtpInputSpec.ease(0.28), value: char)
  }

  private func ring(shape: RoundedRectangle, empty: Bool) -> some View {
    let accent = OtpInputSpec.accent(theme).resolve(scheme)
    return shape
      .strokeBorder(accent, lineWidth: 0.5)
      .padding(-0.5)
      .background(shape.stroke(OtpInputSpec.halo(theme).resolve(scheme), lineWidth: 4).padding(-1))
      .overlay {
        if focused && empty { Caret(color: accent, still: reduceMotion) }
      }
      .allowsHitTesting(false)
  }

  /// After a successful check: the boxes fade together into one chip with a check and the label
  private func pill(size: CGFloat) -> some View {
    HStack(spacing: 6) {
      Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundStyle(OtpInputSpec.success(theme).resolve(scheme))
      Text(successLabel).sbText(.footnote, .medium).lineLimit(1).foregroundStyle(OtpInputSpec.ink(theme).resolve(scheme))
    }
    .padding(.leading, 12)
    .padding(.trailing, 14)
    .frame(height: size * 1.1)
    .background(OtpInputSpec.successTint(theme).resolve(scheme), in: RoundedRectangle(cornerRadius: size * 0.2, style: .continuous))
    .transition(reduceMotion ? .identity : .opacity.combined(with: .scale(scale: 0.9)))
    .accessibilityHidden(true)
  }

  private func message(_ text: String) -> some View {
    (Text(Image(systemName: "exclamationmark.circle")).foregroundStyle(OtpInputSpec.danger(theme).resolve(scheme)) + Text("  ")
      + Text(text))
      .sbText(.caption)
      .foregroundStyle(OtpInputSpec.text(theme).resolve(scheme))
      .multilineTextAlignment(align == .center ? .center : .leading)
      .fixedSize(horizontal: false, vertical: true)
      .padding(.top, 8)
      .accessibilityHidden(true)
  }

  /// "Didn't get a code? Resend in 0:24", then a "Resend code" button
  private var resend: some View {
    HStack(spacing: 8) {
      Text("Didn't get a code?")
        .foregroundStyle(OtpInputSpec.muted(theme).resolve(scheme))
      if left > 0 {
        (Text("Resend in ").foregroundStyle(OtpInputSpec.text(theme).resolve(scheme))
          + Text(clock(left)).foregroundStyle(OtpInputSpec.ink(theme).resolve(scheme)))
          .monospacedDigit()
          .transition(.opacity)
      } else {
        Button("Resend code") {
          onResend?()
          left = resendIn
        }
        .buttonStyle(.plain)
        .sbText(.footnote, .medium)
        .foregroundStyle(OtpInputSpec.text(theme).resolve(scheme))
        .padding(.horizontal, 12)
        .padding(.vertical, 7)
        .overlay(RoundedRectangle(cornerRadius: theme.shape.radiusSm + 1, style: .continuous).strokeBorder(OtpInputSpec.line(theme).resolve(scheme), lineWidth: 0.5))
        .disabled(busy)
        .transition(.opacity)
      }
    }
    .sbText(.caption)
    .frame(minHeight: 28)
    .padding(.top, 12)
    .animation(reduceMotion ? nil : .easeOut(duration: 0.26), value: left == 0)
  }

  private func clock(_ s: Int) -> String {
    let pad = { (n: Int) in n < 10 ? "0\(n)" : "\(n)" }
    if s >= 86400 { return "\(s / 86400)d \(s % 86400 / 3600)h" }
    if s >= 3600 { return "\(s / 3600):\(pad(s % 3600 / 60)):\(pad(s % 60))" }
    return "\(s / 60):\(pad(s % 60))"
  }

  /// A thin caret that blinks softly in the empty box
  private struct Caret: View {
    let color: Color
    let still: Bool
    var body: some View {
      TimelineView(.animation(paused: still)) { context in
        let t = context.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.1) / 1.1
        RoundedRectangle(cornerRadius: 1).fill(color).frame(width: 1, height: 18)
          .opacity(still ? 1 : (cos(t * 2 * .pi) + 1) / 2)
      }
    }
  }

  /// The verifying band: 1.3s, each box 70ms after the one before
  private struct Sweep: View {
    let index: Int
    let color: Color
    var body: some View {
      TimelineView(.animation) { context in
        GeometryReader { box in
          let t = (context.date.timeIntervalSinceReferenceDate - Double(index) * 0.07).truncatingRemainder(dividingBy: 1.3) / 1.3
          let p = min(1, max(0, t / 0.55))
          LinearGradient(colors: [.clear, color, .clear], startPoint: .leading, endPoint: .trailing)
            .frame(width: box.size.width)
            .offset(x: (-1.2 + 2.4 * p) * box.size.width)
        }
      }
      .allowsHitTesting(false)
    }
  }
}
