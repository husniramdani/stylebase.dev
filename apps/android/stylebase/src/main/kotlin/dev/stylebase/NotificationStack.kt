package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/** A notice's button: [external] adds an arrow, for a link that leaves the app */
@Immutable
data class NoticeAction(val label: String, val external: Boolean = false, val onClick: () -> Unit = {})

/** One card of a [NotificationStack] */
@Immutable
data class Notice(
  val id: String,
  val title: String,
  val text: String,
  /** A small label in the pill, e.g. "Notice" */
  val badge: String? = null,
  val action: NoticeAction? = null,
  /** Line art in the top-right corner */
  val pattern: NotificationStackSpec.Pattern = NotificationStackSpec.Pattern.Orbit,
)

/** How far each card behind peeks out below the one in front */
private val Peek = 12.dp

/** The corner art: 220 × 160, drawn behind the body and clipped by the card – it never sets a card's height */
private val ArtWidth = 220.dp
private val ArtHeight = 160.dp

/**
 * Notices stacked behind each other: one white card per notice with quiet line art in the corner. Only the front card
 * can be read; up to two more peek out below it, a little lower and smaller each. Dismissing the front card slides it
 * away and the next one moves up; [onDismiss] gets the notice. TalkBack and the keyboard reach only the front card.
 */
@Composable
fun NotificationStack(
  notices: List<Notice>,
  modifier: Modifier = Modifier,
  onDismiss: ((Notice) -> Unit)? = null,
) {
  val motion = LocalStylebaseMotion.current
  // New notices from the parent join the stack; dismissed ones stay gone
  val removed = remember { mutableStateListOf<String>() }
  val leaving = remember { mutableStateListOf<String>() }
  val items = notices.filter { it.id !in removed }
  val visible = items.filter { it.id !in leaving }

  leaving.toList().forEach { id ->
    key(id) {
      LaunchedEffect(Unit) {
        if (motion) delay(320)
        removed += id
        leaving -= id
      }
    }
  }

  BoxWithConstraints(modifier.widthIn(max = 380.dp).fillMaxWidth().semantics { isTraversalGroup = true; contentDescription = "Notifications" }) {
    // @container (max-width: 340px): a narrow stack has less padding and no line length cap
    val narrow = maxWidth <= 340.dp
    val shown = items.filter { visible.indexOf(it).let { i -> i in 0..3 } || it.id in leaving }
    Layout(
      content = {
        shown.forEach { n ->
          key(n.id) {
            val depth = visible.indexOf(n)
            NoticeCard(n, depth = depth, gone = depth < 0, narrow = narrow) {
              leaving += n.id
              onDismiss?.invoke(n)
            }
          }
        }
      },
    ) { measurables, constraints ->
      val width = constraints.maxWidth
      val loose = Constraints(minWidth = width, maxWidth = width)
      // Each card's height is its body's, as the web measures .ui-nsc__body; the front one sets the stack's height
      val heights = measurables.map { it.maxIntrinsicHeight(width) }
      val frontIndex = shown.indexOfFirst { visible.indexOf(it) == 0 }
      val front = if (frontIndex >= 0) heights[frontIndex] else 0
      val behind = minOf(visible.size - 1, 2).coerceAtLeast(0)
      val peek = Peek.roundToPx()
      val placeables = measurables.mapIndexed { i, m ->
        val depth = visible.indexOf(shown[i])
        // A card behind that is taller than the front one is cut to its height
        val h = if (depth > 0 && front > 0) minOf(heights[i], front) else heights[i]
        m.measure(loose.copy(minHeight = h, maxHeight = h))
      }
      layout(width, if (visible.isEmpty()) 0 else front + behind * peek) {
        // Back to front, so the front card is drawn last
        shown.indices.sortedByDescending { visible.indexOf(shown[it]).let { d -> if (d < 0) -1 else d } }.forEach { i ->
          val depth = visible.indexOf(shown[i])
          val y = if (depth <= 0) 0 else front - minOf(heights[i], front) + minOf(depth, 2) * peek
          placeables[i].place(0, y, zIndex = if (depth < 0) 10f else (10 - depth).toFloat())
        }
      }
    }
  }
}

@Composable
private fun NoticeCard(n: Notice, depth: Int, gone: Boolean, narrow: Boolean, onDismiss: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = NotificationStackSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val front = depth == 0 && !gone
  val anim = { ms: Int -> if (motion) tween<Float>(ms, easing = NotificationStackSpec.Ease) else snap() }
  val scale by animateFloatAsState(if (gone) 0.98f else 1f - minOf(depth, 2) * 0.05f, anim(if (gone) 320 else 460), label = "scale")
  val shift by animateFloatAsState(if (gone) 40f else 0f, anim(320), label = "shift")
  val cardAlpha by animateFloatAsState(if (gone || depth > 2) 0f else 1f, if (motion) tween(if (gone) 240 else 300) else snap(), label = "alpha")
  // Cards behind show only their edge
  val contentAlpha by animateFloatAsState(if (front || gone) 1f else 0f, if (motion) tween(260) else snap(), label = "content")
  val ink = NotificationStackSpec.icon(t).resolve(dark)
  val art = NotificationStackSpec.art(t).resolve(dark)
  val accent = NotificationStackSpec.accent(t).resolve(dark)
  val accentBg = NotificationStackSpec.accentBg(t).resolve(dark)

  Box(
    Modifier
      .graphicsLayer {
        transformOrigin = TransformOrigin(0.5f, 1f)
        scaleX = scale
        scaleY = scale
        translationX = shift.dp.toPx()
        alpha = cardAlpha
      }
      .then(if (front) Modifier.semantics { isTraversalGroup = true } else Modifier.clearAndSetSemantics {})
      .sbShadow(NotificationStackSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(NotificationStackSpec.card(t).resolve(dark))
      // The art is drawn, not laid out: it never makes the card taller
      .drawBehind { drawArt(n.pattern, art.opacity(contentAlpha), accent.opacity(contentAlpha), accentBg.opacity(contentAlpha)) },
  ) {
    Column(
      Modifier
        .graphicsLayer { alpha = contentAlpha }
        .fillMaxWidth()
        .then(if (narrow) Modifier.padding(start = 14.dp, end = 10.dp, top = 10.dp, bottom = 14.dp) else Modifier.padding(start = 16.dp, end = 12.dp, top = 12.dp, bottom = 16.dp)),
    ) {
      Row(
        Modifier.fillMaxWidth().heightIn(min = 28.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Box(Modifier.weight(1f)) {
          if (n.badge != null) {
            // A tiny label: tinted fill, 10px uppercase
            BasicText(
              n.badge.uppercase(),
              Modifier
                .background(NotificationStackSpec.fill(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
                .padding(horizontal = 6.dp, vertical = 2.dp),
              style = SBText.Caption2.style(t, NotificationStackSpec.text(t).resolve(dark), FontWeight.Medium).copy(fontSize = 10.sp, lineHeight = 16.sp, letterSpacing = 0.5.sp).auto(),
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
        // 36 square with -4 around: it takes 32 × 28 of the row and reaches into the card's padding
        CloseButton(
          "Dismiss ${n.title}",
          front,
          Modifier.layout { measurable, _ ->
            val side = m.close.roundToPx()
            val p = measurable.measure(Constraints.fixed(side, side))
            val pull = 4.dp.roundToPx()
            layout(side - pull, side - pull * 2) { p.place(0, -pull) }
          }.size(m.close),
          onDismiss,
        )
      }
      Spacer(Modifier.heightIn(min = 8.dp))
      BasicText(
        n.title,
        Modifier.fillMaxWidth().padding(end = 4.dp).semantics { heading() },
        style = SBText.Subheadline.style(t, NotificationStackSpec.strong(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 24.sp).auto(),
      )
      val textStyle = SBText.Footnote.style(t, NotificationStackSpec.text(t).resolve(dark)).auto()
      // max-width: 38ch – 38 widths of "0", padding included (border-box)
      val measurer = rememberTextMeasurer()
      val ch = with(LocalDensity.current) { measurer.measure("0", textStyle).size.width.toDp() }
      BasicText(
        n.text,
        Modifier.padding(top = 2.dp).then(if (narrow) Modifier else Modifier.widthIn(max = ch * 38)).fillMaxWidth().padding(end = 4.dp),
        style = textStyle,
      )
      n.action?.let { a -> ActionButton(a, front, Modifier.padding(top = 12.dp), ink) }
    }
  }
}

/** Ghost icon button */
@Composable
private fun CloseButton(label: String, enabled: Boolean, modifier: Modifier, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed) NotificationStackSpec.wash(t).resolve(dark) else Color.Transparent, tween(140), label = "wash")
  val ink by animateColorAsState((if (pressed) NotificationStackSpec.ink(t) else NotificationStackSpec.icon(t)).resolve(dark), tween(140), label = "ink")
  Box(
    modifier
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = label }
      .then(if (focused) Modifier.focusRing(NotificationStackSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius)),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(CloseGlyph), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(ink))
  }
}

/** Secondary button: white with the card's hairline shadow; an external link gets an arrow */
@Composable
private fun ActionButton(a: NoticeAction, enabled: Boolean, modifier: Modifier, icon: Color) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = NotificationStackSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  // radius - 1
  val radius = t.shape.radius - 1.dp
  val shape = RoundedCornerShape(radius)
  val scale by animateFloatAsState(if (pressed && enabled) 0.97f else 1f, tween(160, easing = NotificationStackSpec.Ease), label = "scale")
  // In dark mode the button is a faint white wash over the card
  val fill = if (dark) rgba(255, 255, 255, 0.04f) else NotificationStackSpec.card(t).resolve(dark)
  Row(
    modifier
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = a.onClick)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .then(if (focused) Modifier.focusRing(NotificationStackSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow((if (pressed) NotificationStackSpec.shadowHover(t) else NotificationStackSpec.shadow(t)).resolve(dark), shape, hollow = dark)
      .background(fill, shape)
      .heightIn(min = m.button)
      .padding(start = 14.dp, end = if (a.external) 12.dp else 14.dp, top = 8.dp, bottom = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText(a.label, Modifier.weight(1f, fill = false), style = SBText.Footnote.style(t, NotificationStackSpec.strong(t).resolve(dark), FontWeight.Medium).auto())
    if (a.external) Image(rememberVectorPainter(ArrowGlyph), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(icon))
  }
}

/** Quiet hairline art for the top-right corner (220 × 160, at the end side), with one blue mark, fading out towards the text */
private fun DrawScope.drawArt(kind: NotificationStackSpec.Pattern, art: Color, accent: Color, accentBg: Color) {
  val w = ArtWidth.toPx()
  val h = ArtHeight.toPx()
  val rtl = layoutDirection == LayoutDirection.Rtl
  val left = if (rtl) 0f else size.width - w
  val bounds = Rect(left, 0f, left + w, h)
  drawContext.canvas.saveLayer(bounds, Paint())
  withTransform({
    translate(left, 0f)
    if (rtl) scale(-1f, 1f, Offset(w / 2, 0f))
  }) {
    val s = w / 220f
    val stroke = Stroke(0.75f * s)
    fun p(x: Float, y: Float) = Offset(x * s, y * s)
    fun line(x1: Float, y1: Float, x2: Float, y2: Float) = drawLine(art, p(x1, y1), p(x2, y2), stroke.width)
    when (kind) {
      NotificationStackSpec.Pattern.Orbit -> {
        for (r in listOf(46f, 86f, 128f)) drawCircle(art, r * s, p(190f, 10f), style = stroke)
        line(60f, 160f, 220f, 0f)
        line(0f, 58f, 220f, 58f)
        line(150f, 0f, 150f, 160f)
        drawCircle(accent, 3.5f * s, p(150f, 58f))
      }
      NotificationStackSpec.Pattern.Grid -> {
        for (x in listOf(30f, 60f, 90f, 120f, 150f, 180f, 210f)) line(x, 0f, x, 160f)
        for (y in listOf(20f, 50f, 80f, 110f, 140f)) line(0f, y, 220f, y)
        drawRect(accentBg, p(150f, 50f), Size(30f * s, 30f * s))
        drawRect(art, p(150f, 50f), Size(30f * s, 30f * s), style = stroke)
        drawCircle(accent, 3.5f * s, p(180f, 50f))
      }
      NotificationStackSpec.Pattern.Rays -> {
        for (i in 0 until 8) {
          val a = i * PI / 16
          line(210f, 6f, (210 - cos(a) * 230).toFloat(), (6 + sin(a) * 230).toFloat())
        }
        // M120 6a90 90 0 0 0 90 90: a quarter circle around (210, 6)
        drawArc(art, 90f, 90f, false, p(120f, -84f), Size(180f * s, 180f * s), style = stroke)
        drawCircle(accent, 3.5f * s, p(146f, 70f))
      }
    }
    // radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%): a circle squashed into the ellipse
    val rx = 1.2f * w
    val k = (1.1f * h) / rx
    withTransform({ scale(1f, k, Offset(w, 0f)) }) {
      drawRect(
        Brush.radialGradient(0.2f to Color.Black, 0.7f to Color.Transparent, center = Offset(w, 0f), radius = rx),
        topLeft = Offset.Zero,
        size = Size(w, h / k),
        blendMode = BlendMode.DstIn,
      )
    }
  }
  drawContext.canvas.restore()
}

private val CloseGlyph by lazy { svgIcon("Close", 16f, listOf("m4 4 8 8M12 4l-8 8"), 1.1f) }
private val ArrowGlyph by lazy { svgIcon("Arrow", 16f, listOf("M5 11 11 5M6 5h5v5"), 1.1f) }

/** dir="auto": the text's own first strong letter sets its direction, as on the web */
private fun androidx.compose.ui.text.TextStyle.auto() = copy(textDirection = androidx.compose.ui.text.style.TextDirection.Content)
