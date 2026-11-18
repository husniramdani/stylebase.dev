package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import java.text.NumberFormat
import kotlin.math.max

/**
 * A person's [picture] once it has loaded, else their initials on a soft color of their own (from [seed], or the
 * [name]); a rounded square for workspaces and teams, and a [status] dot. TalkBack reads "Mara Lindqvist, online"; with no name it is left to the text beside it.
 * The color comes from the same hash as on the web, so a name looks the same everywhere.
 */
@Composable
fun Avatar(
  name: String? = null,
  modifier: Modifier = Modifier,
  size: AvatarSpec.Size = AvatarSpec.Size.Size32,
  shape: AvatarSpec.Shape? = null,
  status: AvatarSpec.Status? = null,
  seed: String? = null,
  picture: Painter? = null,
) = AvatarBox(name, modifier, size, shape, status, AvatarSpec.Kind.Person, seed, working = false, ringed = false, picture)

/** An agent: its own pixel mark made from [seed], which twinkles in a wave while it is [working] */
@Composable
fun AgentAvatar(
  seed: String,
  modifier: Modifier = Modifier,
  name: String? = null,
  size: AvatarSpec.Size = AvatarSpec.Size.Size32,
  shape: AvatarSpec.Shape? = null,
  status: AvatarSpec.Status? = null,
  working: Boolean = false,
) = AvatarBox(name, modifier, size, shape, status, AvatarSpec.Kind.Agent, seed, working, ringed = false)

/** One person in an [AvatarGroup] */
data class AvatarPerson(val name: String? = null, val seed: String? = null, val shape: AvatarSpec.Shape? = null, val agent: Boolean = false)

/** Avatars that overlap by a quarter, each cut out of the one before by a ring in the background color, ending in +N */
@Composable
fun AvatarGroup(
  people: List<AvatarPerson>,
  modifier: Modifier = Modifier,
  size: AvatarSpec.Size = AvatarSpec.Size.Size32,
  max: Int = 4,
  total: Int? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = AvatarSpec.metrics(size, t.shape)
  val shown = people.take(max(1, max))
  val more = max(people.size, total ?: 0) - shown.size
  // The +N takes the last avatar's shape
  val last = shown.lastOrNull()
  val square = (last?.shape ?: if (last?.agent == true) AvatarSpec.Shape.Square else AvatarSpec.Shape.Circle) == AvatarSpec.Shape.Square
  val chip = if (square) RoundedCornerShape(m.side / 4) else CircleShape
  val ring = AvatarSpec.ring(t).resolve(dark)
  Row(modifier, horizontalArrangement = Arrangement.spacedBy(-m.side / 4), verticalAlignment = Alignment.CenterVertically) {
    shown.forEach { p ->
      AvatarBox(p.name, Modifier, size, p.shape, null, if (p.agent) AvatarSpec.Kind.Agent else AvatarSpec.Kind.Person, p.seed, false, ringed = true)
    }
    if (more > 0) {
      val label = "${NumberFormat.getIntegerInstance().format(more)} more"
      Box(
        Modifier
          .clearAndSetSemantics { contentDescription = label; role = Role.Image }
          .sbShadow(listOf(SBShadow(0f, 0f, 0f, 2f, ring)), chip)
          .background(ring, chip)
          .background(AvatarSpec.fill(t).resolve(dark), chip)
          .height(m.side)
          .widthIn(min = m.side)
          .padding(horizontal = 4.dp),
        contentAlignment = Alignment.Center,
      ) {
        BasicText(
          if (more > 99) "99+" else "+$more",
          style = fixedText(t, m.initials, AvatarSpec.text(t).resolve(dark)).copy(fontFeatureSettings = "tnum"),
          maxLines = 1,
          softWrap = false,
        )
      }
    }
  }
}

@Composable
private fun AvatarBox(
  name: String?,
  modifier: Modifier,
  size: AvatarSpec.Size,
  shape: AvatarSpec.Shape?,
  status: AvatarSpec.Status?,
  kind: AvatarSpec.Kind,
  seed: String?,
  working: Boolean,
  ringed: Boolean,
  picture: Painter? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = AvatarSpec.metrics(size, t.shape)
  val agent = kind == AvatarSpec.Kind.Agent
  val form = shape ?: if (agent) AvatarSpec.Shape.Square else AvatarSpec.Shape.Circle
  val face = if (form == AvatarSpec.Shape.Square) RoundedCornerShape(m.side / 4) else CircleShape
  val key = (seed ?: name ?: "").trim()
  val hue = if (!agent && key.isNotEmpty()) AvatarHash.hue(key) else null
  val who = name?.trim().orEmpty()
  val label = if (who.isEmpty()) null else status?.let { "$who, ${it.name.lowercase()}" } ?: who
  val ink = if (hue == null) AvatarSpec.text(t).resolve(dark) else Color.hsl(hue, AvatarSpec.fgS(dark), AvatarSpec.fgL(dark))
  val fill = when {
    agent -> AvatarSpec.tile(t).resolve(dark)
    hue == null -> AvatarSpec.fill(t).resolve(dark)
    else -> Color.hsl(hue, AvatarSpec.bgS(dark), AvatarSpec.bgL(dark))
  }

  Box(
    modifier
      .clearAndSetSemantics { if (label != null) { contentDescription = label; role = Role.Image } }
      .size(m.side),
  ) {
    Box(
      Modifier
        .size(m.side)
        .then(if (ringed) Modifier.sbShadow(listOf(SBShadow(0f, 0f, 0f, 2f, AvatarSpec.ring(t).resolve(dark))), face) else Modifier)
        .background(fill, face)
        .then(if (agent) Modifier.border(0.5.dp, AvatarSpec.edge(t).resolve(dark), face) else Modifier),
      contentAlignment = Alignment.Center,
    ) {
      val initials = if (agent) null else AvatarHash.initials(name.orEmpty())
      when {
        agent -> Mark(AvatarHash.pattern(key.ifEmpty { "agent" }), m, AvatarSpec.mark(t).resolve(dark), working)
        !initials.isNullOrEmpty() ->
          BasicText(initials, style = fixedText(t, m.initials, ink), maxLines = 1, softWrap = false)
        else -> Anonymous(ink, m.side * 0.55f)
      }
      if (picture != null) {
        // A hairline on top, so white edges don't melt into a white page
        Image(
          picture,
          contentDescription = null,
          Modifier.matchParentSize().clip(face).border(0.5.dp, AvatarSpec.edge(t).resolve(dark), face),
          contentScale = ContentScale.Crop,
        )
      }
    }
    if (status != null) {
      val color = when (status) {
        AvatarSpec.Status.Online -> AvatarSpec.online(t)
        AvatarSpec.Status.Away -> AvatarSpec.away(t)
        AvatarSpec.Status.Busy -> AvatarSpec.busy(t)
      }.resolve(dark)
      // A rounded square's corner is further out, so the dot sits a little past it
      val out = if (form == AvatarSpec.Shape.Square) 2.dp else 0.dp
      Box(
        Modifier
          .align(Alignment.BottomEnd)
          .offset(out, out)
          .size(m.dot)
          .sbShadow(listOf(SBShadow(0f, 0f, 0f, 1.5f, AvatarSpec.ring(t).resolve(dark))), CircleShape)
          .background(color, CircleShape),
      )
    }
  }
}

/** Inter at a fixed size that doesn't follow the font scale: the text sits in a fixed-size shape */
@Composable
private fun fixedText(t: StylebaseTheme, size: Dp, color: Color) = with(LocalDensity.current) {
  SBText.Caption.style(t, color, FontWeight.Medium).copy(fontSize = size.toSp(), lineHeight = size.toSp())
}

/** The agent's 3×3 pattern; working, every square twinkles in a diagonal wave from the top left */
@Composable
private fun Mark(cells: List<Boolean>, m: AvatarSpec.Metrics, color: Color, working: Boolean) {
  val time = if (working) {
    val ms by rememberInfiniteTransition(label = "twinkle")
      .animateFloat(0f, 1200f, infiniteRepeatable(tween(1200, easing = LinearEasing)), label = "time")
    ms
  } else null
  // On the first turn each square waits out its delay at full strength (the web's fill-mode both), instead of joining the wave midway
  val started = remember(working) { Animatable(0f) }
  LaunchedEffect(started) { if (working) started.animateTo(480f, tween(480, easing = LinearEasing)) }
  val wave = intArrayOf(0, 120, 240, 120, 240, 360, 240, 360, 480)
  Column(verticalArrangement = Arrangement.spacedBy(m.gap)) {
    for (row in 0 until 3) Row(horizontalArrangement = Arrangement.spacedBy(m.gap)) {
      for (column in 0 until 3) {
        val i = row * 3 + column
        val on = cells[i]
        val opacity = if (time == null) (if (on) 1f else 0f) else if (started.value < wave[i]) (if (on) 1f else 0.16f) else {
          // 1.2s, ease-in-out from 1 down to 0.2 at the middle and back; off squares are faint
          val p = (((time - wave[i]) % 1200f) + 1200f) % 1200f / 1200f
          val half = if (p < 0.5f) p * 2 else (1 - p) * 2
          (1 - 0.8f * half * half * (3 - 2 * half)) * (if (on) 1f else 0.16f)
        }
        Box(Modifier.size(m.square).alpha(opacity).background(color, RoundedCornerShape(m.square / 4)))
      }
    }
  }
}

/** A person outline – Hugeicons Free (MIT), on a 24 grid */
@Composable
private fun Anonymous(color: Color, side: Dp) {
  Canvas(Modifier.size(side)) {
    val k = size.width / 24
    val p = { x: Float, y: Float -> Offset(x * k, y * k) }
    val body = Path().apply {
      moveTo(20 * k, 21 * k)
      cubicTo(19.713f * k, 17.269f * k, 16.729f * k, 14.315f * k, 12.995f * k, 14.066f * k)
      lineTo(12 * k, 14 * k)
      cubicTo(11.645f * k, 14.01f * k, 11.313f * k, 14.023f * k, 11.001f * k, 14.038f * k)
      cubicTo(7.3f * k, 14.219f * k, 4.284f * k, 17.306f * k, 4 * k, 21 * k)
    }
    val stroke = Stroke(1.8f * k, cap = StrokeCap.Round, join = StrokeJoin.Round)
    drawPath(body, color, style = stroke)
    drawCircle(color, radius = 4 * k, center = p(12f, 7f), style = stroke)
  }
}

/** The same hashes as the React file, so a name gets the same color and an agent the same mark on every platform */
internal object AvatarHash {
  private val hues = floatArrayOf(214f, 152f, 40f, 22f, 330f, 268f, 174f, 196f)

  /** One of eight soft hues: h = 7, then h × 31 + each code point, kept to 32 bits */
  fun hue(key: String): Float {
    var h = 7u
    key.codePoints().forEach { h = h * 31u + it.toUInt() }
    return hues[(h % 8u).toInt()]
  }

  /** A 3×3 pattern mirrored left to right, never fewer than five squares */
  fun pattern(id: String): List<Boolean> {
    var h = 0u
    // The first UTF-16 unit of each code point, as charCodeAt(0) reads it
    id.codePoints().forEach { h = h * 31u + Character.toChars(it)[0].code.toUInt() }
    repeat(64) { k ->
      val bits = (h shr (k % 26)) and 63u
      val cells = (0 until 3).flatMap { r ->
        val a = (bits shr (r * 2)) and 1u == 1u
        val b = (bits shr (r * 2 + 1)) and 1u == 1u
        listOf(a, b, a)
      }
      if (cells.count { it } >= 5) return cells
      // In doubles, as JavaScript computes it, then to 32 bits
      h = ((h.toDouble() * 1103515245.0 + 12345.0) % 4294967296.0).toLong().toUInt()
    }
    return listOf(true, false, true, false, true, false, true, false, true)
  }

  private val suffixes = setOf("jr", "sr", "ii", "iii", "iv", "vi", "phd", "md", "esq")

  /** "Mara Lindqvist" → ML, "Cher" → C, "🦊 Fox Team" → 🦊, "Christopher Montgomery III" → CM */
  fun initials(name: String): String? {
    val words = name.trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    val first = words.firstOrNull() ?: return null
    val lead = graphemes(first).first()
    val letter = { g: String -> Character.isLetterOrDigit(g.codePointAt(0)) }
    if (!letter(lead) && lead.codePoints().anyMatch { isEmoji(it) }) return lead
    val firsts = words.filterIndexed { i, w -> !(i > 0 && i == words.lastIndex && w.lowercase().removeSuffix(".") in suffixes) }
      .mapNotNull { w -> graphemes(w).firstOrNull(letter) }
    if (firsts.isEmpty()) return lead
    return (if (firsts.size > 1) firsts.first() + firsts.last() else firsts.first()).uppercase()
  }

  /** Pictographs and flag letters (Character.isEmoji needs API 35) */
  private fun isEmoji(c: Int) = c in 0x2600..0x27BF || c in 0x1F000..0x1FAFF

  /** Whole characters – "é", "👩🏽‍💻" and flags stay one */
  private fun graphemes(text: String): List<String> {
    val it = java.text.BreakIterator.getCharacterInstance().apply { setText(text) }
    val out = mutableListOf<String>()
    var start = it.first()
    var end = it.next()
    while (end != java.text.BreakIterator.DONE) {
      out += text.substring(start, end)
      start = end
      end = it.next()
    }
    return out
  }
}
