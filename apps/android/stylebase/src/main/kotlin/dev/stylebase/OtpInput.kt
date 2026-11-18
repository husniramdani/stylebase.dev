package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * One box per character of a one-time code. A blue ring shows where the next character goes; while [status] is
 * Verifying a light band passes over the boxes; Error turns them red with [errorMessage] under them; Success folds
 * them into a [successLabel] chip. With [onResend], "Resend code" appears once [resendIn] seconds are over.
 *
 * One real, invisible text field lies over the boxes and takes the typing, paste and the SMS autofill, so the keyboard
 * and TalkBack work as usual.
 */
@Composable
fun OtpInput(
  value: String,
  onValueChange: (String) -> Unit,
  modifier: Modifier = Modifier,
  length: Int = 6,
  separator: Boolean = false,
  numeric: Boolean = true,
  status: OtpInputSpec.Status = OtpInputSpec.Status.Idle,
  errorMessage: String? = null,
  clearOnError: Boolean = true,
  successLabel: String = "Verified",
  resendIn: Int = 30,
  onResend: (() -> Unit)? = null,
  align: OtpInputSpec.Align = OtpInputSpec.Align.Start,
  label: String = "Verification code",
  enabled: Boolean = true,
  onComplete: ((String) -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = OtpInputSpec.metrics(t.shape)
  val n = length.coerceIn(1, 24)
  val sepAt = if (separator) n / 2 else 0
  val busy = status == OtpInputSpec.Status.Verifying || status == OtpInputSpec.Status.Success
  val code = value.take(n)
  val source = remember { MutableInteractionSource() }
  val focused by source.collectIsFocusedAsState()
  var left by remember { mutableIntStateOf(maxOf(0, resendIn)) }
  val center = align == OtpInputSpec.Align.Center

  val motion = LocalStylebaseMotion.current
  // A wrong code: a calm shake (420ms, ease-out), then from 700ms the characters fade out and at 980ms the field clears
  val shake = remember { Animatable(1f) }
  var clearing by remember { mutableStateOf(false) }
  LaunchedEffect(status) {
    if (status != OtpInputSpec.Status.Error) return@LaunchedEffect
    if (motion) launch {
      shake.snapTo(0f)
      shake.animateTo(1f, tween(420, easing = CubicBezierEasing(0f, 0f, 0.58f, 1f)))
    }
    if (clearOnError) {
      try {
        delay(700)
        clearing = true
        delay(280)
        onValueChange("")
      } finally {
        clearing = false
      }
    }
  }
  LaunchedEffect(left, onResend != null) {
    if (onResend != null && left > 0) {
      delay(1000)
      left -= 1
    }
  }

  Column(
    modifier.alpha(if (enabled) 1f else 0.55f),
    horizontalAlignment = if (center) Alignment.CenterHorizontally else Alignment.Start,
  ) {
    BasicTextField(
      value = code,
      onValueChange = { typed ->
        // Full-width and Arabic-Indic digits count as the digits they are; letters show in capitals
        val next = typed.mapNotNull { c ->
          when {
            Character.isDigit(c) -> Character.forDigit(Character.digit(c, 10), 10)
            !numeric && c in 'a'..'z' -> c.uppercaseChar()
            !numeric && c in 'A'..'Z' -> c
            else -> null
          }
        }.joinToString("").take(n)
        if (next != code) {
          onValueChange(next)
          if (next.length == n) onComplete?.invoke(next)
        }
      },
      enabled = enabled,
      // Read-only while it checks, not disabled, so the field keeps its focus (and the keyboard) for the retry, as on the web
      readOnly = busy,
      singleLine = true,
      interactionSource = source,
      textStyle = TextStyle(color = Color.Transparent),
      cursorBrush = SolidColor(Color.Transparent),
      keyboardOptions = KeyboardOptions(keyboardType = if (numeric) KeyboardType.NumberPassword else KeyboardType.Ascii),
      modifier = Modifier
        .fillMaxWidth()
        .semantics {
          contentDescription = "$label, $n ${if (numeric) (if (n == 1) "digit" else "digits") else (if (n == 1) "character" else "characters")}"
          if (status == OtpInputSpec.Status.Error && errorMessage != null) error(errorMessage)
        },
      decorationBox = { input ->
        BoxWithConstraints(Modifier.fillMaxWidth().padding(vertical = 3.dp), contentAlignment = if (center) Alignment.Center else Alignment.CenterStart) {
          val room = maxWidth - 6.dp - m.gap * (n - 1) - (if (sepAt in 1 until n) m.gap + 8.dp else 0.dp)
          // The boxes scale down to fit narrow rooms, up to 40dp
          val size = minOf(m.box, room / n)
          // A code reads left to right in every language, as on the web (dir="ltr"); the row still sits at the start
          CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
          val success = status == OtpInputSpec.Status.Success
          val sepWidth = if (sepAt in 1 until n) m.gap + 8.dp else 0.dp
          Box(
            Modifier.graphicsLayer {
              // The shake: -6, 5, -3, 2 px and back, evenly spaced over the eased time
              val k = shake.value * 5
              val stops = floatArrayOf(0f, -6f, 5f, -3f, 2f, 0f)
              val j = minOf(k.toInt(), 4)
              translationX = (stops[j] + (stops[j + 1] - stops[j]) * (k - j)).dp.toPx()
            },
          ) {
            Row(horizontalArrangement = Arrangement.spacedBy(m.gap), verticalAlignment = Alignment.CenterVertically) {
              for (i in 0 until n) {
                if (sepAt in 1 until n && i == sepAt) {
                  val sep by animateFloatAsState(if (success) 0f else 1f, tween(200), label = "sep")
                  Box(Modifier.size(8.dp, 1.dp).alpha(sep).background(OtpInputSpec.faint(t).resolve(dark), RoundedCornerShape(1.dp)))
                }
                Cell(code.getOrNull(i), i, n, size, m.gap, status, clearing)
              }
            }
            // One ring glides from cell to cell (260ms); its caret blinks in an empty cell
            val at = minOf(code.length, n - 1)
            val showRing = !busy && enabled && (focused || (code.isNotEmpty() && code.length < n))
            val ringX by animateDpAsState((size + m.gap) * at + (if (sepAt in 1 until n && at >= sepAt) sepWidth else 0.dp), tween(260, easing = OtpInputSpec.Ease), label = "ring")
            val ringAlpha by animateFloatAsState(if (showRing) 1f else 0f, tween(180), label = "ringAlpha")
            if (ringAlpha > 0f) {
              Box(
                Modifier
                  .offset(x = ringX)
                  .align(Alignment.CenterStart)
                  .size(size, size * 1.1f)
                  .alpha(ringAlpha)
                  // Clipped like the cell it sits on, so its corners render exactly as before
                  .clip(RoundedCornerShape(size * 0.2f))
                  .border(0.5.dp, OtpInputSpec.accent(t).resolve(dark), RoundedCornerShape(size * 0.2f)),
                contentAlignment = Alignment.Center,
              ) {
                if (showRing && focused && code.getOrNull(at) == null) {
                  val blink = if (motion) {
                    val a by rememberInfiniteTransition(label = "caret").animateFloat(0f, 1f, infiniteRepeatable(tween(1100, easing = LinearEasing)), label = "blink")
                    (kotlin.math.cos(a * 2 * Math.PI).toFloat() + 1) / 2
                  } else 1f
                  Box(Modifier.size(1.dp, 18.dp).alpha(blink).background(OtpInputSpec.accent(t).resolve(dark), RoundedCornerShape(1.dp)))
                }
              }
            }
            if (success) Pill(successLabel, size, rowWidth = size * n + m.gap * (n - 1) + sepWidth, modifier = Modifier.align(Alignment.Center))
          }
          }
          // The real field, invisible, over the boxes
          Box(Modifier.matchParentSize().alpha(0f)) { input() }
        }
      },
    )
    val drop = with(LocalDensity.current) { 4.dp.roundToPx() }
    // The message grows in below (300ms) as its text drops 4dp into place, and folds away once retyping starts
    AnimatedVisibility(
      status == OtpInputSpec.Status.Error && errorMessage != null,
      enter = expandVertically(tween(300, easing = OtpInputSpec.Ease), expandFrom = Alignment.Top) +
        fadeIn(tween(200, delayMillis = 60)) + slideInVertically(tween(300, delayMillis = 60, easing = OtpInputSpec.Ease)) { -drop },
      exit = shrinkVertically(tween(300, easing = OtpInputSpec.Ease), shrinkTowards = Alignment.Top) + fadeOut(tween(200)),
    ) {
      Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        BasicText("ⓘ  ", style = SBText.Caption.style(t, OtpInputSpec.danger(t).resolve(dark)))
        BasicText(
          errorMessage.orEmpty(),
          style = SBText.Caption.style(t, OtpInputSpec.text(t).resolve(dark)).copy(textAlign = if (center) TextAlign.Center else TextAlign.Start),
        )
      }
    }
    if (onResend != null) {
      // After a successful check the row fades out (220ms) but keeps its room, as on the web
      val hidden = status == OtpInputSpec.Status.Success
      val shown by animateFloatAsState(if (hidden) 0f else 1f, tween(220), label = "resend")
      Row(
        Modifier
          .padding(top = 12.dp)
          .heightIn(min = 28.dp)
          .alpha(shown)
          .then(if (hidden) Modifier.clearAndSetSemantics {} else Modifier),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        val small = SBText.Caption
        BasicText("Didn't get a code?", style = small.style(t, OtpInputSpec.muted(t).resolve(dark)))
        if (left > 0) {
          // The countdown and the button swap in rising 3dp out of a blur (260ms)
          Row(Modifier.messageIn("wait", from = 3.dp)) {
            BasicText("Resend in ", style = small.style(t, OtpInputSpec.text(t).resolve(dark)))
            BasicText(clock(left), style = small.style(t, OtpInputSpec.ink(t).resolve(dark)).copy(fontFeatureSettings = "tnum"))
          }
        } else {
          val shape = RoundedCornerShape(t.shape.radiusSm + 1.dp)
          BasicText(
            "Resend code",
            Modifier
              .messageIn("send", from = 3.dp)
              .border(0.5.dp, OtpInputSpec.line(t).resolve(dark), shape)
              .clickable(enabled = enabled && !busy, role = Role.Button) { onResend(); left = maxOf(0, resendIn) }
              .padding(horizontal = 12.dp, vertical = 7.dp),
            style = SBText.Footnote.style(t, OtpInputSpec.text(t).resolve(dark), FontWeight.Medium),
          )
        }
      }
    }
  }
}

@Composable
private fun Cell(char: Char?, index: Int, n: Int, size: Dp, gap: Dp, status: OtpInputSpec.Status, clearing: Boolean) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(size * 0.2f)
  val error = status == OtpInputSpec.Status.Error
  val verifying = status == OtpInputSpec.Status.Verifying
  val success = status == OtpInputSpec.Status.Success
  val fill by animateColorAsState(
    when {
      error -> OtpInputSpec.dangerTint(t)
      verifying -> OtpInputSpec.wash(t)
      else -> OtpInputSpec.card(t)
    }.resolve(dark),
    tween(220),
    label = "fill",
  )
  val ink by animateColorAsState(
    when {
      error -> OtpInputSpec.danger(t)
      verifying -> OtpInputSpec.text(t)
      else -> OtpInputSpec.ink(t)
    }.resolve(dark),
    tween(220),
    label = "ink",
  )
  val shadow = if (verifying) listOf(SBShadow(0f, 0f, 0f, 0.5f, OtpInputSpec.line(t).resolve(dark))) else OtpInputSpec.shadow(t).resolve(dark)
  val motion = LocalStylebaseMotion.current
  // Verifying: the band crosses in the first 55% of each 1.3s turn (ease-in-out), each cell 70ms after the one before
  val sweep = if (verifying && motion) {
    val p by rememberInfiniteTransition(label = "sweep").animateFloat(
      0f, 1f, infiniteRepeatable(tween(1300, easing = LinearEasing), initialStartOffset = StartOffset(index * 70)), label = "band",
    )
    p
  } else null
  // Success: the cells slide together, shrink and fade while the chip takes their place
  val gather by animateFloatAsState(if (success) 1f else 0f, tween(if (success) 340 else 380, easing = OtpInputSpec.Ease), label = "gather")
  val fade by animateFloatAsState(if (success) 0f else 1f, if (success) tween(220, delayMillis = 120) else tween(260), label = "fade")
  val shine = OtpInputSpec.shine(t).resolve(dark)
  Box(
    Modifier
      .size(size, size * 1.1f)
      .graphicsLayer {
        alpha = fade
        translationX = ((n - 1) / 2f - index) * (size + gap).toPx() * gather
        scaleX = 1f - 0.3f * gather
        scaleY = scaleX
      }
      // The error and verifying fills are see-through; as with css box-shadow, nothing is drawn under the box
      .sbShadow(shadow, shape, hollow = true)
      .clip(shape)
      .background(fill)
      .drawWithContent {
        drawContent()
        if (sweep != null && sweep < 0.55f) {
          val x = (-1.2f + 2.4f * EaseInOut.transform(sweep / 0.55f)) * this.size.width
          drawRect(Brush.horizontalGradient(listOf(Color.Transparent, shine, Color.Transparent), startX = x, endX = x + this.size.width))
        }
      },
    contentAlignment = Alignment.Center,
  ) {
    if (char != null) {
      BasicText(
        char.toString(),
        Modifier.charMotion(char, index, n, clearing),
        style = SBText.Subheadline.style(t, ink, FontWeight.Medium).copy(fontFeatureSettings = "tnum"),
      )
    }
  }
}

private val EaseInOut = CubicBezierEasing(0.42f, 0f, 0.58f, 1f)
private val Ease = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f)

/**
 * A character pops in (280ms: up 4dp out of a blur, from 0.7) and, when a wrong code is cleared, fades out the other
 * way (240ms), the last cell first, 22ms apart.
 */
@Composable
private fun Modifier.charMotion(char: Char, index: Int, n: Int, clearing: Boolean): Modifier {
  val motion = LocalStylebaseMotion.current
  val pop = remember(char) { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(pop) { pop.animateTo(1f, tween(280, easing = OtpInputSpec.Ease)) }
  val out = remember { Animatable(0f) }
  LaunchedEffect(clearing) {
    if (clearing && motion) out.animateTo(1f, tween(240, delayMillis = (n - index) * 22, easing = Ease)) else out.snapTo(0f)
  }
  return graphicsLayer {
    val inK = 1f - pop.value
    val outK = out.value
    alpha = pop.value * (1f - outK)
    translationY = (4.dp.toPx() * inK) - (4.dp.toPx() * outK)
    val s = (1f - 0.3f * inK) * (1f - 0.2f * outK)
    scaleX = s
    scaleY = s
    val blur = 3.dp.toPx() * inK + 2.dp.toPx() * outK
    renderEffect = if (blur > 0.01f) BlurEffect(blur, blur) else null
  }
}

/**
 * After a successful check, a frame as wide as the cells fades in over them, narrows to a chip, turns green, and shows
 * the label while its check draws: the web's timings, from 120ms to 940ms.
 */
@Composable
private fun Pill(label: String, size: Dp, rowWidth: Dp, modifier: Modifier) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val ms = remember { Animatable(if (motion) 0f else 940f) }
  LaunchedEffect(Unit) { ms.animateTo(940f, tween(940, easing = LinearEasing)) }
  fun part(delay: Int, duration: Int, easing: Easing) = easing.transform(((ms.value - delay) / duration).coerceIn(0f, 1f))
  val shape = RoundedCornerShape(size * 0.2f)
  val card = OtpInputSpec.card(t).resolve(dark)
  val tint = OtpInputSpec.successTint(t).resolve(dark)
  val green = OtpInputSpec.success(t).resolve(dark)
  Layout(
    content = {
      Row(
        Modifier
          .graphicsLayer { alpha = part(460, 240, Ease) }
          .padding(start = 12.dp, end = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Canvas(Modifier.size(16.dp)) {
          val k = this.size.width / 24f
          val path = Path().apply {
            moveTo(5.5f * k, 12.5f * k)
            lineTo(9.5f * k, 16.5f * k)
            lineTo(18.5f * k, 8f * k)
          }
          val measure = PathMeasure().apply { setPath(path, false) }
          val drawn = Path()
          val f = part(560, 380, OtpInputSpec.Ease)
          if (f > 0f) {
            measure.getSegment(0f, measure.length * f, drawn, true)
            drawPath(drawn, green, style = Stroke(2f * k, cap = StrokeCap.Round, join = StrokeJoin.Round))
          }
        }
        BasicText(label, style = SBText.Footnote.style(t, OtpInputSpec.ink(t).resolve(dark), FontWeight.Medium), maxLines = 1)
      }
    },
    modifier = modifier
      .graphicsLayer { alpha = part(120, 160, Ease) }
      .sbShadow(OtpInputSpec.shadow(t).resolve(dark), shape, hollow = true)
      .clip(shape)
      .drawBehind { drawRect(lerp(card, tint, part(300, 300, Ease))) },
  ) { measurables, _ ->
    val inner = measurables[0].measure(Constraints())
    val height = maxOf((size * 1.1f).roundToPx(), inner.height)
    val from = rowWidth.roundToPx()
    val width = (from + (inner.width - from) * part(220, 460, OtpInputSpec.Ease)).roundToInt()
    layout(width, height) { inner.place((width - inner.width) / 2, (height - inner.height) / 2) }
  }
}

private fun clock(s: Int): String {
  fun pad(n: Int) = n.toString().padStart(2, '0')
  return when {
    s >= 86400 -> "${s / 86400}d ${s % 86400 / 3600}h"
    s >= 3600 -> "${s / 3600}:${pad(s % 3600 / 60)}:${pad(s % 60)}"
    else -> "${s / 60}:${pad(s % 60)}"
  }
}
