import SwiftUI

/// An icon drawn from the web file's SVG path data, scaled from its viewBox to the frame: M L H V C S A Z, absolute
/// and relative, as the inline icons use them. Stroke or fill it like any shape.
struct SVGPath: Shape {
  let data: String
  /// The side of the square viewBox, e.g. 24 for "0 0 24 24"
  var viewBox: CGFloat = 24

  func path(in rect: CGRect) -> Path {
    let scale = min(rect.width, rect.height) / viewBox
    return SVGPath.parse(data).applying(CGAffineTransform(scaleX: scale, y: scale).concatenating(.init(translationX: rect.minX, y: rect.minY)))
  }

  static func parse(_ data: String) -> Path {
    var path = Path()
    var tokens = Tokens(data)
    var current = CGPoint.zero, start = CGPoint.zero, lastControl: CGPoint?
    var command: Character = "M"
    while let next = tokens.next(after: command) {
      command = next
      let relative = command.isLowercase
      let base = relative ? current : .zero
      func point() -> CGPoint { CGPoint(x: base.x + tokens.number(), y: base.y + tokens.number()) }
      var control: CGPoint?
      switch command.uppercased() {
      case "M":
        current = point()
        start = current
        path.move(to: current)
        // Pairs after a move are lines
        command = relative ? "l" : "L"
      case "L":
        current = point()
        path.addLine(to: current)
      case "H":
        current.x = (relative ? current.x : 0) + tokens.number()
        path.addLine(to: current)
      case "V":
        current.y = (relative ? current.y : 0) + tokens.number()
        path.addLine(to: current)
      case "C":
        let c1 = point(), c2 = point(), end = point()
        path.addCurve(to: end, control1: c1, control2: c2)
        control = c2
        current = end
      case "S":
        // The first control mirrors the last curve's second one
        let c1 = lastControl.map { CGPoint(x: 2 * current.x - $0.x, y: 2 * current.y - $0.y) } ?? current
        let c2 = point(), end = point()
        path.addCurve(to: end, control1: c1, control2: c2)
        control = c2
        current = end
      case "A":
        let rx = tokens.number(), ry = tokens.number(), rotation = tokens.number()
        let large = tokens.flag(), sweep = tokens.flag()
        let end = point()
        addArc(&path, from: current, to: end, rx: rx, ry: ry, rotation: rotation, large: large, sweep: sweep)
        current = end
      case "Z":
        path.closeSubpath()
        current = start
      default:
        return path
      }
      lastControl = control
    }
    return path
  }

  /// An SVG arc as cubic curves: the endpoint form turned into a center and angles (SVG spec, appendix B.2.4)
  private static func addArc(_ path: inout Path, from p0: CGPoint, to p1: CGPoint, rx: CGFloat, ry: CGFloat, rotation: CGFloat, large: Bool, sweep: Bool) {
    var rx = abs(rx), ry = abs(ry)
    guard rx > 0, ry > 0, p0 != p1 else { return path.addLine(to: p1) }
    let phi = rotation * .pi / 180, cosPhi = cos(phi), sinPhi = sin(phi)
    let dx = (p0.x - p1.x) / 2, dy = (p0.y - p1.y) / 2
    let x1 = cosPhi * dx + sinPhi * dy, y1 = -sinPhi * dx + cosPhi * dy
    let lambda = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
    if lambda > 1 { rx *= sqrt(lambda); ry *= sqrt(lambda) }
    let num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
    let den = rx * rx * y1 * y1 + ry * ry * x1 * x1
    let coef = (large != sweep ? 1 : -1) * sqrt(max(0, num / den))
    let cx1 = coef * rx * y1 / ry, cy1 = -coef * ry * x1 / rx
    let cx = cosPhi * cx1 - sinPhi * cy1 + (p0.x + p1.x) / 2
    let cy = sinPhi * cx1 + cosPhi * cy1 + (p0.y + p1.y) / 2
    func angle(_ ux: CGFloat, _ uy: CGFloat, _ vx: CGFloat, _ vy: CGFloat) -> CGFloat {
      let a = atan2(ux * vy - uy * vx, ux * vx + uy * vy)
      return a
    }
    let theta = angle(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
    var delta = angle((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
    if !sweep && delta > 0 { delta -= 2 * .pi }
    if sweep && delta < 0 { delta += 2 * .pi }
    // At most a quarter turn per curve
    let segments = max(1, Int(ceil(abs(delta) / (.pi / 2))))
    let step = delta / CGFloat(segments)
    let k = 4 / 3 * tan(step / 4)
    func onEllipse(_ t: CGFloat) -> CGPoint {
      CGPoint(x: cx + rx * cos(t) * cosPhi - ry * sin(t) * sinPhi, y: cy + rx * cos(t) * sinPhi + ry * sin(t) * cosPhi)
    }
    func derivative(_ t: CGFloat) -> CGPoint {
      CGPoint(x: -rx * sin(t) * cosPhi - ry * cos(t) * sinPhi, y: -rx * sin(t) * sinPhi + ry * cos(t) * cosPhi)
    }
    var t = theta
    for _ in 0..<segments {
      let a = onEllipse(t), b = onEllipse(t + step), da = derivative(t), db = derivative(t + step)
      path.addCurve(to: b, control1: CGPoint(x: a.x + k * da.x, y: a.y + k * da.y), control2: CGPoint(x: b.x - k * db.x, y: b.y - k * db.y))
      t += step
    }
  }

  /// Reads commands and numbers, including the packed forms SVG allows: "-.99-6.43.07" and arc flags like "0 01"
  private struct Tokens {
    let chars: [Character]
    var i = 0
    init(_ s: String) { chars = Array(s) }

    mutating func skip() { while i < chars.count, chars[i] == " " || chars[i] == "," || chars[i].isNewline { i += 1 } }

    /// The next command letter, or the last one again when numbers follow without one
    mutating func next(after last: Character) -> Character? {
      skip()
      guard i < chars.count else { return nil }
      if chars[i].isLetter {
        defer { i += 1 }
        return chars[i]
      }
      return last
    }

    mutating func number() -> CGFloat {
      skip()
      var s = ""
      var dot = false, exponent = false
      while i < chars.count {
        let c = chars[i]
        if c.isNumber {
          s.append(c)
        } else if (c == "-" || c == "+") && (s.isEmpty || s.last == "e" || s.last == "E") {
          s.append(c)
        } else if c == "." && !dot && !exponent {
          dot = true
          s.append(c)
        } else if (c == "e" || c == "E") && !exponent && !s.isEmpty {
          exponent = true
          s.append(c)
        } else {
          break
        }
        i += 1
      }
      return CGFloat(Double(s) ?? 0)
    }

    mutating func flag() -> Bool {
      skip()
      guard i < chars.count else { return false }
      defer { i += 1 }
      return chars[i] == "1"
    }
  }
}
