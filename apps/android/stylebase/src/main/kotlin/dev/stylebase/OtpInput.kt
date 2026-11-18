package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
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
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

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

  LaunchedEffect(status) {
    if (status == OtpInputSpec.Status.Error && clearOnError) {
      delay(1000)
      onValueChange("")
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
      enabled = enabled && !busy,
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
          Row(horizontalArrangement = Arrangement.spacedBy(m.gap), verticalAlignment = Alignment.CenterVertically) {
            for (i in 0 until n) {
              if (sepAt in 1 until n && i == sepAt) {
                Box(Modifier.size(8.dp, 1.dp).alpha(if (status == OtpInputSpec.Status.Success) 0f else 1f).background(OtpInputSpec.faint(t).resolve(dark), RoundedCornerShape(1.dp)))
              }
              val ring = !busy && enabled && (focused || (code.isNotEmpty() && code.length < n)) && i == minOf(code.length, n - 1)
              Cell(code.getOrNull(i), i, size, status, ring, focused && i >= code.length)
            }
          }
          }
          if (status == OtpInputSpec.Status.Success) Pill(successLabel, size)
          // The real field, invisible, over the boxes
          Box(Modifier.matchParentSize().alpha(0f)) { input() }
        }
      },
    )
    AnimatedVisibility(status == OtpInputSpec.Status.Error && errorMessage != null, enter = fadeIn(), exit = fadeOut()) {
      Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        BasicText("ⓘ  ", style = SBText.Caption.style(t, OtpInputSpec.danger(t).resolve(dark)))
        BasicText(
          errorMessage.orEmpty(),
          style = SBText.Caption.style(t, OtpInputSpec.text(t).resolve(dark)).copy(textAlign = if (center) TextAlign.Center else TextAlign.Start),
        )
      }
    }
    if (onResend != null && status != OtpInputSpec.Status.Success) {
      Row(
        Modifier.padding(top = 12.dp).heightIn(min = 28.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        val small = SBText.Caption
        BasicText("Didn't get a code?", style = small.style(t, OtpInputSpec.muted(t).resolve(dark)))
        if (left > 0) {
          Row {
            BasicText("Resend in ", style = small.style(t, OtpInputSpec.text(t).resolve(dark)))
            BasicText(clock(left), style = small.style(t, OtpInputSpec.ink(t).resolve(dark)).copy(fontFeatureSettings = "tnum"))
          }
        } else {
          val shape = RoundedCornerShape(t.shape.radiusSm + 1.dp)
          BasicText(
            "Resend code",
            Modifier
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
private fun Cell(char: Char?, index: Int, size: Dp, status: OtpInputSpec.Status, ring: Boolean, caret: Boolean) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val shape = RoundedCornerShape(size * 0.2f)
  val error = status == OtpInputSpec.Status.Error
  val verifying = status == OtpInputSpec.Status.Verifying
  val fill by animateColorAsState(
    when {
      error -> OtpInputSpec.dangerTint(t)
      verifying -> OtpInputSpec.wash(t)
      else -> OtpInputSpec.card(t)
    }.resolve(dark),
    tween(220),
    label = "fill",
  )
  val ink = when {
    error -> OtpInputSpec.danger(t)
    verifying -> OtpInputSpec.text(t)
    else -> OtpInputSpec.ink(t)
  }.resolve(dark)
  val shadow = if (verifying) listOf(SBShadow(0f, 0f, 0f, 0.5f, OtpInputSpec.line(t).resolve(dark))) else OtpInputSpec.shadow(t).resolve(dark)
  val motion = LocalStylebaseMotion.current
  val sweep = if (verifying && motion) {
    val p by rememberInfiniteTransition(label = "sweep").animateFloat(
      0f, 1.3f, infiniteRepeatable(tween(1300, delayMillis = index * 70, easing = LinearEasing)), label = "band",
    )
    p
  } else null
  val shine = OtpInputSpec.shine(t).resolve(dark)
  Box(
    Modifier
      .size(size, size * 1.1f)
      .alpha(if (status == OtpInputSpec.Status.Success) 0f else 1f)
      // The error and verifying fills are see-through; as with css box-shadow, nothing is drawn under the box
      .sbShadow(shadow, shape, hollow = true)
      .clip(shape)
      .background(fill)
      .drawWithContent {
        drawContent()
        if (sweep != null && sweep < 0.715f) {
          val x = (-1.2f + 2.4f * (sweep / 0.715f)) * this.size.width
          drawRect(Brush.horizontalGradient(listOf(Color.Transparent, shine, Color.Transparent), startX = x, endX = x + this.size.width))
        }
      }
      .then(if (ring) Modifier.border(0.5.dp, OtpInputSpec.accent(t).resolve(dark), shape) else Modifier),
    contentAlignment = Alignment.Center,
  ) {
    if (char != null) {
      BasicText(
        char.toString(),
        style = SBText.Subheadline.style(t, ink, FontWeight.Medium).copy(fontFeatureSettings = "tnum"),
      )
    } else if (ring && caret) {
      val blink = if (motion) {
        val a by rememberInfiniteTransition(label = "caret").animateFloat(0f, 1f, infiniteRepeatable(tween(1100, easing = LinearEasing)), label = "blink")
        (kotlin.math.cos(a * 2 * Math.PI).toFloat() + 1) / 2
      } else 1f
      Box(Modifier.size(1.dp, 18.dp).alpha(blink).background(OtpInputSpec.accent(t).resolve(dark), RoundedCornerShape(1.dp)))
    }
  }
}

/** After a successful check: one chip with a check and the label */
@Composable
private fun Pill(label: String, size: Dp) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  Row(
    Modifier
      .heightIn(min = size * 1.1f)
      .background(OtpInputSpec.successTint(t).resolve(dark), RoundedCornerShape(size * 0.2f))
      .padding(start = 12.dp, end = 14.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText("✓", style = SBText.Footnote.style(t, OtpInputSpec.success(t).resolve(dark), FontWeight.SemiBold))
    BasicText(label, style = SBText.Footnote.style(t, OtpInputSpec.ink(t).resolve(dark), FontWeight.Medium), maxLines = 1)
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
