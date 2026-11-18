package dev.stylebase

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.shadow.DropShadowPainter
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

/** A color from CSS rgba(): channels 0–255, alpha 0–1 */
fun rgba(r: Int, g: Int, b: Int, a: Float): Color = Color(r, g, b, (a * 255f).roundToInt())

/** Multiplies the alpha, like color-mix(in srgb, c x%, transparent) */
fun Color.opacity(a: Float): Color = copy(alpha = alpha * a)

/** A token with a light and a dark value */
@Immutable
data class SBColor(val light: Color, val dark: Color) {
  fun opacity(a: Float): SBColor = SBColor(light.opacity(a), dark.opacity(a))

  fun resolve(dark: Boolean): Color = if (dark) this.dark else light

  /** The value for the scheme of the nearest [StylebaseTheme] */
  val current: Color
    @Composable @ReadOnlyComposable get() = resolve(StylebaseTheme.current.isDark)
}

/** One CSS box-shadow layer, in dp. Spread with no blur and no offset is a hairline edge. */
@Immutable
data class SBShadow(val x: Float, val y: Float, val blur: Float, val spread: Float, val color: Color)

@Immutable
data class SBShadowSet(val light: List<SBShadow>, val dark: List<SBShadow>) {
  fun resolve(dark: Boolean): List<SBShadow> = if (dark) this.dark else light

  val current: List<SBShadow>
    @Composable @ReadOnlyComposable get() = resolve(StylebaseTheme.current.isDark)
}

/** Inter at 400, 500 and 600 – the default font of every component */
val InterFontFamily: FontFamily = FontFamily(
  Font(R.font.inter_regular, FontWeight.Normal),
  Font(R.font.inter_medium, FontWeight.Medium),
  Font(R.font.inter_semibold, FontWeight.SemiBold),
)

/** Everything the components read: tokens, shapes, shadows and the scheme */
@Immutable
data class StylebaseTheme(
  val colors: StylebaseColors = StylebaseColors(),
  val shape: StylebaseShape = StylebaseShape(),
  val shadows: StylebaseShadows = StylebaseShadows(),
  val isDark: Boolean = false,
  val fontFamily: FontFamily = InterFontFamily,
) {
  companion object {
    /** The theme provided by the nearest [StylebaseTheme] composable */
    val current: StylebaseTheme
      @Composable @ReadOnlyComposable get() = LocalStylebaseTheme.current
  }
}

val LocalStylebaseTheme = staticCompositionLocalOf { StylebaseTheme() }

/** false holds Stylebase's motion still, as the system's "remove animations" setting does – for screenshots and tests */
val LocalStylebaseMotion = staticCompositionLocalOf { true }

/** Provides the Stylebase theme to [content]. Follows the system dark mode unless [dark] is given. */
@Composable
fun StylebaseTheme(
  dark: Boolean = isSystemInDarkTheme(),
  colors: StylebaseColors = StylebaseColors(),
  shape: StylebaseShape = StylebaseShape(),
  shadows: StylebaseShadows = StylebaseShadows(),
  fontFamily: FontFamily = InterFontFamily,
  content: @Composable () -> Unit,
) {
  val theme = remember(dark, colors, shape, shadows, fontFamily) { StylebaseTheme(colors, shape, shadows, dark, fontFamily) }
  CompositionLocalProvider(LocalStylebaseTheme provides theme, content = content)
}

/**
 * Draws CSS box-shadow layers behind the content, the first layer on top as in CSS.
 * A hairline layer (no blur, no offset) is drawn as a stroke just outside the shape, so it never tints a
 * translucent fill; blurred layers use Compose's drop shadow. [hollow] leaves the inside of the shape clear for every
 * layer, as CSS draws a box-shadow, for a translucent fill that should show the page rather than the shadow.
 */
fun Modifier.sbShadow(layers: List<SBShadow>, shape: Shape, hollow: Boolean = false): Modifier =
  if (hollow) {
    drawWithCache {
      val inside = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
      val painters = layers.asReversed().map { s ->
        DropShadowPainter(shape, Shadow(radius = s.blur.dp, color = s.color, spread = s.spread.dp, offset = DpOffset(s.x.dp, s.y.dp)))
      }
      onDrawBehind { clipPath(inside, ClipOp.Difference) { painters.forEach { with(it) { draw(size) } } } }
    }
  } else layers.asReversed().fold(this) { m, s ->
    if (s.blur == 0f && s.x == 0f && s.y == 0f && s.spread > 0f) {
      m.drawBehind {
        val w = s.spread.dp.toPx()
        when (val outline = shape.createOutline(size, layoutDirection, this)) {
          is Outline.Rounded -> {
            val r = outline.roundRect.topLeftCornerRadius.x
            drawRoundRect(
              color = s.color,
              topLeft = Offset(-w / 2, -w / 2),
              size = Size(size.width + w, size.height + w),
              cornerRadius = CornerRadius(r + w / 2),
              style = Stroke(w),
            )
          }
          is Outline.Rectangle -> drawRect(s.color, Offset(-w / 2, -w / 2), Size(size.width + w, size.height + w), style = Stroke(w))
          is Outline.Generic -> drawPath(outline.path, s.color, style = Stroke(w * 2))
        }
      }
    } else {
      m.dropShadow(shape, Shadow(radius = s.blur.dp, color = s.color, spread = s.spread.dp, offset = DpOffset(s.x.dp, s.y.dp)))
    }
  }

/** The keyboard focus ring: 2dp, 2dp outside the shape, like the web's outline-offset: 2px */
internal fun Modifier.focusRing(color: Color, radius: androidx.compose.ui.unit.Dp): Modifier = drawBehind {
  val w = 2.dp.toPx()
  val gap = 2.dp.toPx() + w / 2
  drawRoundRect(
    color = color,
    topLeft = Offset(-gap, -gap),
    size = Size(size.width + gap * 2, size.height + gap * 2),
    cornerRadius = CornerRadius(radius.toPx() + gap),
    style = Stroke(w),
  )
}

/**
 * A field message that has just appeared (or swapped between hint and error, as [key]) moves [from] into place (3dp
 * down by default), fading and unblurring over 260ms, like the web's *-message keyframes. It shows at rest when motion is off.
 */
@Composable
internal fun Modifier.messageIn(key: Any?, from: androidx.compose.ui.unit.Dp = (-3).dp): Modifier {
  val motion = LocalStylebaseMotion.current
  val p = remember(key) { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(p) { p.animateTo(1f, tween(260, easing = SBMotion.EaseOut)) }
  return graphicsLayer {
    val rest = 1f - p.value
    alpha = p.value
    translationY = from.toPx() * rest
    val blur = 2.dp.toPx() * rest
    renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
  }
}
