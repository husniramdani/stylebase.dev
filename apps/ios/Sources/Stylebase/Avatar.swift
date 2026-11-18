import SwiftUI

/*
 * Avatar – a person's initials on a soft color of their own, a rounded square for workspaces and teams, an agent as
 * its own pixel mark that twinkles while it works, and a status dot. StylebaseAvatarGroup overlaps them and ends in +N.
 *
 *   StylebaseAvatar("Mara Lindqvist", status: .online)
 *   StylebaseAvatar(agent: "planner", working: true)
 *   StylebaseAvatarGroup([StylebaseAvatar("Ana Ruiz"), StylebaseAvatar("Leo Park")], max: 3, total: 7)
 *
 * The color and an agent's pattern come from the same hash as on the web, so a name looks the same everywhere.
 * Sizes and colors come from AvatarSpec, generated from the React file.
 */

public struct StylebaseAvatar: View {
  let name: String?
  var size: AvatarSpec.Size
  var shape: AvatarSpec.Shape?
  var status: AvatarSpec.Status?
  let kind: AvatarSpec.Kind
  var seed: String?
  var working: Bool
  var image: Image?
  /// In a group: a ring in the background color cuts it out of the one before
  var ringed = false

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  /// A person: their picture, else their initials, or an outline when there is no name. `seed` (a user id) picks the
  /// color instead of the name. Pass `image` once it has loaded; the initials show until then
  public init(
    _ name: String? = nil, image: Image? = nil, size: AvatarSpec.Size = .size32, shape: AvatarSpec.Shape? = nil,
    status: AvatarSpec.Status? = nil, seed: String? = nil
  ) {
    self.image = image
    self.name = name
    self.size = size
    self.shape = shape
    self.status = status
    self.kind = .person
    self.seed = seed
    self.working = false
  }

  /// An agent: its own pixel mark made from `seed`, which twinkles in a wave while it is `working`
  public init(
    agent seed: String, name: String? = nil, size: AvatarSpec.Size = .size32, shape: AvatarSpec.Shape? = nil,
    status: AvatarSpec.Status? = nil, working: Bool = false
  ) {
    self.name = name
    self.size = size
    self.shape = shape
    self.status = status
    self.kind = .agent
    self.image = nil
    self.seed = seed
    self.working = working
  }

  public var body: some View {
    let m = AvatarSpec.metrics(size, shape: theme.shape)
    let form = shape ?? (kind == .agent ? .square : .circle)
    // A circle is a rounded square with half the side as its radius
    let face = RoundedRectangle(cornerRadius: m.side / (form == .square ? 4 : 2), style: form == .square ? .continuous : .circular)
    let key = (seed ?? name ?? "").trimmingCharacters(in: .whitespaces)
    let hue = kind == .person && !key.isEmpty ? AvatarHash.hue(key) : nil

    ZStack {
      face.fill(background(hue))
      if kind == .agent {
        Mark(cells: AvatarHash.pattern(key.isEmpty ? "agent" : key), m: m, color: AvatarSpec.mark(theme).resolve(scheme),
             working: working && !reduceMotion)
        face.strokeBorder(AvatarSpec.edge(theme).resolve(scheme), lineWidth: 0.5)
      } else if let initials = AvatarHash.initials(name ?? ""), !initials.isEmpty {
        Text(initials)
          .font(SBFont.fixed(m.initials, .medium))
          .lineLimit(1)
          .fixedSize()
          .foregroundStyle(foreground(hue))
      } else {
        Anonymous()
          .stroke(foreground(hue), style: StrokeStyle(lineWidth: 1.8 * m.side * 0.55 / 24, lineCap: .round, lineJoin: .round))
          .frame(width: m.side * 0.55, height: m.side * 0.55)
      }
      if let image {
        // A hairline on top, so white edges don't melt into a white page
        image.resizable().scaledToFill().frame(width: m.side, height: m.side).clipShape(face)
          .overlay { face.strokeBorder(AvatarSpec.edge(theme).resolve(scheme), lineWidth: 0.5) }
          .transition(reduceMotion ? .identity : .opacity.animation(.easeOut(duration: 0.18)))
      }
    }
    .frame(width: m.side, height: m.side)
    .sbShadow(ringed ? [SBShadow(x: 0, y: 0, blur: 0, spread: 2, color: pick(AvatarSpec.ring(theme)))] : [], in: face)
    .overlay(alignment: .bottomTrailing) {
      if let status {
        Circle()
          .fill(statusColor(status))
          .frame(width: m.dot, height: m.dot)
          .sbShadow([SBShadow(x: 0, y: 0, blur: 0, spread: 1.5, color: pick(AvatarSpec.ring(theme)))], in: Circle())
          // A rounded square's corner is further out, so the dot sits a little past it
          .padding([.bottom, .trailing], form == .square ? -2 : 0)
      }
    }
    .accessibilityElement(children: .ignore)
    .accessibilityAddTraits(.isImage)
    .accessibilityLabel(label ?? "")
    .accessibilityHidden(label == nil)
  }

  /// The same avatar at the group's size, with the ring that cuts it out of the one before
  func grouped(_ size: AvatarSpec.Size) -> StylebaseAvatar {
    var copy = self
    copy.size = size
    copy.ringed = true
    return copy
  }

  /// "Mara Lindqvist, online"; with no name it is left to the text beside it
  private var label: String? {
    guard let who = name?.trimmingCharacters(in: .whitespaces), !who.isEmpty else { return nil }
    return status.map { "\(who), \($0.rawValue)" } ?? who
  }

  private func pick(_ color: SBColor) -> RGBA { scheme == .dark ? color.dark : color.light }

  private func background(_ hue: Double?) -> Color {
    if kind == .agent { return AvatarSpec.tile(theme).resolve(scheme) }
    guard let hue else { return AvatarSpec.fill(theme).resolve(scheme) }
    return hsl(hue, AvatarSpec.bgS(scheme), AvatarSpec.bgL(scheme))
  }

  private func foreground(_ hue: Double?) -> Color {
    guard let hue else { return AvatarSpec.text(theme).resolve(scheme) }
    return hsl(hue, AvatarSpec.fgS(scheme), AvatarSpec.fgL(scheme))
  }

  private func statusColor(_ status: AvatarSpec.Status) -> Color {
    switch status {
    case .online: AvatarSpec.online(theme).resolve(scheme)
    case .away: AvatarSpec.away(theme).resolve(scheme)
    case .busy: AvatarSpec.busy(theme).resolve(scheme)
    }
  }

  /// The agent's 3×3 pattern; working, every square twinkles in a diagonal wave from the top left
  private struct Mark: View {
    let cells: [Bool]
    let m: AvatarSpec.Metrics
    let color: Color
    let working: Bool

    var body: some View {
      if working {
        TimelineView(.animation) { context in grid(at: context.date.timeIntervalSinceReferenceDate) }
      } else {
        grid(at: nil)
      }
    }

    private func grid(at time: Double?) -> some View {
      VStack(spacing: m.gap) {
        ForEach(0..<3, id: \.self) { row in
          HStack(spacing: m.gap) {
            ForEach(0..<3, id: \.self) { column in
              let i = row * 3 + column
              RoundedRectangle(cornerRadius: m.square / 4)
                .fill(color)
                .frame(width: m.square, height: m.square)
                .opacity(opacity(i, at: time))
            }
          }
        }
      }
    }

    private func opacity(_ i: Int, at time: Double?) -> Double {
      guard let time else { return cells[i] ? 1 : 0 }
      // 1.2s, ease-in-out from 1 down to 0.2 at the middle and back; off squares are faint
      let wave = [0, 120, 240, 120, 240, 360, 240, 360, 480]
      let t = (time - Double(wave[i]) / 1000).truncatingRemainder(dividingBy: 1.2) / 1.2
      let half = t < 0.5 ? t * 2 : (1 - t) * 2
      let eased = half * half * (3 - 2 * half)
      return (1 - 0.8 * eased) * (cells[i] ? 1 : 0.16)
    }
  }

  /// A person outline – Hugeicons Free (MIT), on a 24 grid
  private struct Anonymous: Shape {
    func path(in rect: CGRect) -> Path {
      let k = rect.width / 24
      let p = { (x: CGFloat, y: CGFloat) in CGPoint(x: rect.minX + x * k, y: rect.minY + y * k) }
      var path = Path()
      path.move(to: p(20, 21))
      path.addCurve(to: p(12.995, 14.066), control1: p(19.713, 17.269), control2: p(16.729, 14.315))
      path.addLine(to: p(12, 14))
      path.addCurve(to: p(11.001, 14.038), control1: p(11.645, 14.01), control2: p(11.313, 14.023))
      path.addCurve(to: p(4, 21), control1: p(7.3, 14.219), control2: p(4.284, 17.306))
      path.addEllipse(in: CGRect(origin: p(8, 3), size: CGSize(width: 8 * k, height: 8 * k)))
      return path
    }
  }
}

/// Avatars that overlap by a quarter, each cut out of the one before by a ring in the background color, ending in +N
public struct StylebaseAvatarGroup: View {
  let avatars: [StylebaseAvatar]
  var size: AvatarSpec.Size
  var max: Int
  var total: Int?

  @Environment(\.stylebaseTheme) private var theme
  @Environment(\.colorScheme) private var scheme

  /// `max` show before the rest becomes +N; `total` is how many there are in all, when you pass only the first few
  public init(_ avatars: [StylebaseAvatar], size: AvatarSpec.Size = .size32, max: Int = 4, total: Int? = nil) {
    self.avatars = avatars
    self.size = size
    self.max = max
    self.total = total
  }

  public var body: some View {
    let m = AvatarSpec.metrics(size, shape: theme.shape)
    let shown = Array(avatars.prefix(Swift.max(1, max)))
    let more = Swift.max(avatars.count, total ?? 0) - shown.count
    // The +N takes the last avatar's shape
    let square = shown.last.map { ($0.shape ?? ($0.kind == .agent ? .square : .circle)) == .square } ?? false
    let chip = RoundedRectangle(cornerRadius: m.side / (square ? 4 : 2), style: square ? .continuous : .circular)
    let ring = AvatarSpec.ring(theme)

    HStack(spacing: -m.side / 4) {
      ForEach(Array(shown.enumerated()), id: \.offset) { _, avatar in
        avatar.grouped(size)
      }
      if more > 0 {
        Text(more > 99 ? "99+" : "+\(more)")
          .font(SBFont.fixed(m.initials, .medium))
          .monospacedDigit()
          .lineLimit(1)
          .fixedSize()
          .foregroundStyle(AvatarSpec.text(theme).resolve(scheme))
          .padding(.horizontal, 4)
          .frame(minWidth: m.side, minHeight: m.side, maxHeight: m.side)
          // The gray tint laid over the ring color, so the face behind it doesn't show through
          .background(AvatarSpec.fill(theme).resolve(scheme), in: chip)
          .background(ring.resolve(scheme), in: chip)
          .sbShadow([SBShadow(x: 0, y: 0, blur: 0, spread: 2, color: scheme == .dark ? ring.dark : ring.light)], in: chip)
          .accessibilityElement(children: .ignore)
          .accessibilityAddTraits(.isImage)
          .accessibilityLabel("\(more.formatted()) more")
      }
    }
    .accessibilityElement(children: .contain)
  }
}

/// The same hashes as the React file, so a name gets the same color and an agent the same mark on every platform
enum AvatarHash {
  static let hues: [Double] = [214, 152, 40, 22, 330, 268, 174, 196]

  /// One of eight soft hues: h = 7, then h × 31 + each code point, kept to 32 bits
  static func hue(_ key: String) -> Double {
    var h: UInt32 = 7
    for c in key.unicodeScalars { h = h &* 31 &+ c.value }
    return hues[Int(h % 8)]
  }

  /// A 3×3 pattern mirrored left to right, never fewer than five squares
  static func pattern(_ id: String) -> [Bool] {
    var h: UInt32 = 0
    for c in id { h = h &* 31 &+ UInt32(c.utf16.first ?? 0) }
    for k in 0..<64 {
      let bits = (h >> UInt32(k % 26)) & 63
      let cells = (0..<3).flatMap { r -> [Bool] in
        let a = (bits >> UInt32(r * 2)) & 1 == 1
        let b = (bits >> UInt32(r * 2 + 1)) & 1 == 1
        return [a, b, a]
      }
      if cells.filter({ $0 }).count >= 5 { return cells }
      // In doubles, as JavaScript computes it, then to 32 bits
      h = UInt32(fmod(Double(h) * 1_103_515_245 + 12345, 4_294_967_296))
    }
    return [true, false, true, false, true, false, true, false, true]
  }

  /// "Mara Lindqvist" → ML, "Cher" → C, "🦊 Fox Team" → 🦊, "Christopher Montgomery III" → CM
  static func initials(_ name: String) -> String? {
    let words = name.split(whereSeparator: \.isWhitespace).map(String.init)
    guard let first = words.first, let lead = first.first else { return nil }
    let isLetter = { (c: Character) in c.isLetter || c.isNumber }
    if !isLetter(lead), lead.unicodeScalars.contains(where: { $0.properties.isEmoji }) { return String(lead) }
    // "III", "Jr." and the like close a name but don't make an initial
    let suffixes: Set<String> = ["jr", "sr", "ii", "iii", "iv", "vi", "phd", "md", "esq"]
    let isSuffix = { (w: String) in suffixes.contains(String(w.lowercased().dropLast(w.hasSuffix(".") ? 1 : 0))) }
    let firsts = words.enumerated()
      .filter { i, w in !(i > 0 && i == words.count - 1 && isSuffix(w)) }
      .compactMap { _, w in w.first(where: isLetter) }
    guard let a = firsts.first else { return String(lead) }
    let pair = firsts.count > 1 ? String(a) + String(firsts.last!) : String(a)
    return pair.uppercased()
  }
}

/// hsl() as CSS computes it: hue in degrees, saturation and lightness 0–1
func hsl(_ h: Double, _ s: Double, _ l: Double) -> Color {
  let a = s * min(l, 1 - l)
  let f = { (n: Double) -> Double in
    let k = (n + h / 30).truncatingRemainder(dividingBy: 12)
    return l - a * max(-1, min(k - 3, 9 - k, 1))
  }
  return Color(.sRGB, red: f(0), green: f(8), blue: f(4))
}
