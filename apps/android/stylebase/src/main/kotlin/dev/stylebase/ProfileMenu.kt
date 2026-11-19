package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.ui.layout.layout
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.boundsInParent
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.roundToInt

/** An action in a [ProfileMenu]; [badge] is a small red pill at the end, e.g. "New" */
data class ProfileMenuItem(
  val id: String,
  val label: String,
  val onClick: () -> Unit = {},
  val icon: ImageVector? = null,
  val badge: String? = null,
)

/** Profile setup progress: [done] of [total] steps; [next] is the next open step, shown as a shortcut under the bar */
data class ProfileSetup(val done: Int, val total: Int, val next: String? = null, val onContinue: (() -> Unit)? = null)

/** The built-in actions: Settings, Docs, Apps (with a New badge) and Logout */
val DefaultProfileMenuItems: List<ProfileMenuItem> = listOf(
  ProfileMenuItem("settings", "Settings", icon = SBIcons.Settings),
  ProfileMenuItem("docs", "Docs", icon = SBIcons.Docs),
  ProfileMenuItem("apps", "Apps", icon = SBIcons.Apps, badge = "New"),
  ProfileMenuItem("logout", "Logout", icon = SBIcons.Logout),
)

/**
 * An account card in the Stylebase look: the signed-in user over a hairline, the actions as quiet 48dp rows, and the
 * profile setup progress as the last row. [avatar] replaces the default person disc; an empty [name] shows the email
 * alone. A soft highlight glides to the row you press.
 */
@Composable
fun ProfileMenu(
  name: String,
  email: String,
  modifier: Modifier = Modifier,
  avatar: Painter? = null,
  items: List<ProfileMenuItem> = DefaultProfileMenuItems,
  setup: ProfileSetup? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProfileMenuSpec.metrics(t.shape)
  val shape = RoundedCornerShape(m.radius)
  val line = ProfileMenuSpec.line(t).resolve(dark)
  val shownName = name.trim()
  val glow = remember { MenuGlow() }

  Column(
    modifier
      .widthIn(max = m.maxWidth)
      .fillMaxWidth()
      .sbShadow(ProfileMenuSpec.shadow(t).resolve(dark), shape)
      .background(ProfileMenuSpec.card(t).resolve(dark), shape)
      .padding(top = m.padding),
  ) {
    // The signed-in user, over a hairline (it takes 1, as the web's 0.5 border does on screen)
    Row(
      Modifier
        .fillMaxWidth()
        .semantics(mergeDescendants = true) {}
        .drawBehind { drawLine(line, Offset(0f, size.height - 0.25.dp.toPx()), Offset(size.width, size.height - 0.25.dp.toPx()), 0.5.dp.toPx()) }
        .padding(bottom = 1.dp)
        .padding(start = 12.dp, top = 8.dp, end = 12.dp, bottom = 10.dp),
      horizontalArrangement = Arrangement.spacedBy(10.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Box(Modifier.size(m.avatar).clip(CircleShape)) {
        if (avatar != null) Image(avatar, null, Modifier.size(m.avatar), contentScale = ContentScale.Crop)
        else Image(rememberVectorPainter(DefaultAvatar), null, Modifier.size(m.avatar), colorFilter = ColorFilter.tint(ProfileMenuSpec.accent(t).resolve(dark)))
      }
      Column {
        if (shownName.isNotEmpty()) {
          BasicText(
            shownName,
            style = SBText.Footnote.style(t, ProfileMenuSpec.strong(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.ContentOrLtr),
            maxLines = 1,
            softWrap = false,
            overflow = TextOverflow.Ellipsis,
          )
        }
        BasicText(
          email,
          style = SBText.Caption.style(t, ProfileMenuSpec.muted(t).resolve(dark)).copy(textDirection = TextDirection.ContentOrLtr),
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }

    // The actions: quiet rows; a long list scrolls
    Column(
      Modifier
        .fillMaxWidth()
        .padding(start = m.padding, end = m.padding, top = 4.dp, bottom = if (setup == null) m.padding else 0.dp)
        .semantics { isTraversalGroup = true }
        .heightIn(max = m.listMaxHeight)
        .verticalScroll(rememberScrollState())
        .menuGlow(glow, ProfileMenuSpec.hover(t).resolve(dark), m.rowRadius),
    ) {
      items.forEachIndexed { i, item ->
        ItemRow(item, active = glow.at == i, Modifier.onPlaced { glow.rows[i] = it.boundsInParent() }) { glow.at = i }
      }
    }

    if (setup != null) SetupProgress(setup, line, Modifier.padding(top = 4.dp))
  }
}

@Composable
private fun ItemRow(item: ProfileMenuItem, active: Boolean, modifier: Modifier, onPress: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProfileMenuSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  LaunchedEffect(source) { source.interactions.collect { if (it is PressInteraction.Press) onPress() } }
  val ink = ProfileMenuSpec.ink(t).resolve(dark)
  val icon by animateColorAsState(if (active) ink else ProfileMenuSpec.icon(t).resolve(dark), tween(140), label = "icon")
  Row(
    modifier
      .fillMaxWidth()
      .height(m.item)
      .clip(RoundedCornerShape(m.rowRadius))
      .clickable(source, indication = null, role = Role.Button, onClick = item.onClick)
      .padding(horizontal = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(Modifier.size(16.dp), contentAlignment = Alignment.Center) {
      if (item.icon != null) Image(rememberVectorPainter(item.icon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(icon))
    }
    BasicText(
      item.label,
      Modifier.weight(1f),
      style = SBText.Footnote.style(t, ink).copy(textDirection = TextDirection.ContentOrLtr),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    if (item.badge != null) {
      BasicText(
        item.badge,
        Modifier
          // max-width: 50% of the row
          .layout { measurable, constraints ->
            val p = measurable.measure(constraints.copy(maxWidth = constraints.maxWidth / 2))
            layout(p.width, p.height) { p.placeRelative(0, 0) }
          }
          .background(ProfileMenuSpec.badgeWash(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
          .padding(horizontal = 6.dp),
        style = SBText.Caption2.style(t, ProfileMenuSpec.badge(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 18.sp, textDirection = TextDirection.ContentOrLtr),
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}

/** The count, a bar that fills once the card is shown, and the next step as a shortcut, under a hairline */
@Composable
private fun SetupProgress(setup: ProfileSetup, line: Color, modifier: Modifier) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProfileMenuSpec.metrics(t.shape)
  val total = max0(setup.total)
  val done = max0(setup.done).coerceAtMost(total)
  val ratio = if (total > 0) done.toFloat() / total else 0f
  val next = setup.next?.takeIf { done < total }
  val fill = rememberEntrance(900, 150)
  // A step done later glides to its new share, as the web's scale transition does
  val motion = LocalStylebaseMotion.current
  val share by androidx.compose.animation.core.animateFloatAsState(ratio, if (motion) tween(900, easing = ProfileMenuSpec.Ease) else tween(0), label = "share")
  Column(
    modifier
      .fillMaxWidth()
      .drawBehind { drawLine(line, Offset(0f, 0.25.dp.toPx()), Offset(size.width, 0.25.dp.toPx()), 0.5.dp.toPx()) }
      .padding(top = 1.dp)
      .padding(start = 12.dp, top = 10.dp, end = 12.dp, bottom = if (next != null) 6.dp else 12.dp),
  ) {
    Row(
      Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      BasicText("Profile setup", Modifier.weight(1f), style = SBText.Caption.style(t, ProfileMenuSpec.text(t).resolve(dark), FontWeight.Medium), maxLines = 1)
      BasicText("${count(done)}/${count(total)}", style = SBText.Caption.style(t, ProfileMenuSpec.muted(t).resolve(dark)).copy(fontFeatureSettings = "tnum"), maxLines = 1)
    }
    val accent = ProfileMenuSpec.accent(t).resolve(dark)
    val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
    Box(
      Modifier
        .padding(top = 8.dp)
        .fillMaxWidth()
        .height(m.track)
        .clearAndSetSemantics {
          contentDescription = "Profile setup"
          progressBarRangeInfo = ProgressBarRangeInfo((ratio * 100).roundToInt() / 100f, 0f..1f)
        }
        .clip(RoundedCornerShape(2.dp))
        .background(ProfileMenuSpec.track(t).resolve(dark)),
    ) {
      // Grows from the start edge to its share, 900ms after 150ms
      Box(
        Modifier
          .fillMaxHeight()
          .fillMaxWidth()
          .graphicsLayer {
            scaleX = share * fill.value
            transformOrigin = androidx.compose.ui.graphics.TransformOrigin(if (rtl) 1f else 0f, 0.5f)
            clip = true
            shape = RoundedCornerShape(2.dp)
          }
          .background(accent),
      )
    }
    if (next != null) NextStep(next, setup.onContinue ?: {})
  }
}

/** "Next: …" with an arrow, out over the row's padding by 8 on each side */
@Composable
private fun NextStep(next: String, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = ProfileMenuSpec.metrics(t.shape)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val wash by animateColorAsState(if (pressed) ProfileMenuSpec.wash(t).resolve(dark) else Color.Transparent, tween(140), label = "wash")
  val muted = ProfileMenuSpec.muted(t).resolve(dark)
  Row(
    Modifier
      .padding(top = 6.dp)
      .layout { measurable, constraints ->
        val grow = 16.dp.roundToPx()
        val p = measurable.measure(constraints.copy(minWidth = constraints.maxWidth + grow, maxWidth = constraints.maxWidth + grow))
        layout(constraints.maxWidth, p.height) { p.placeRelative(-grow / 2, 0) }
      }
      .clip(RoundedCornerShape(m.rowRadius))
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .background(wash)
      .height(m.next)
      .padding(horizontal = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText(
      buildAnnotatedString {
        withStyle(SpanStyle(color = muted)) { append("Next:") }
        append(" ")
        append(next)
      },
      Modifier.weight(1f),
      style = SBText.Footnote.style(t, ProfileMenuSpec.ink(t).resolve(dark)).copy(textDirection = TextDirection.ContentOrLtr),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    // → points ahead: toward the end side, so it turns round in right-to-left
    val rtl = androidx.compose.ui.platform.LocalLayoutDirection.current == androidx.compose.ui.unit.LayoutDirection.Rtl
    Image(rememberVectorPainter(NextArrow), null, Modifier.size(16.dp).graphicsLayer { scaleX = if (rtl) -1f else 1f }, colorFilter = ColorFilter.tint(ProfileMenuSpec.icon(t).resolve(dark)))
  }
}

private fun max0(n: Int) = if (n < 0) 0 else n

/** With separators, as Intl.NumberFormat("en") writes counts */
private fun count(n: Int) = "%,d".format(java.util.Locale.US, n)

/** The default avatar: a person on a soft disc, on the web's 40 grid */
private val DefaultAvatar: ImageVector = ImageVector.Builder("Avatar", 40.dp, 40.dp, 40f, 40f).apply {
  addPath(addPathNodes("M40 20a20 20 0 1 1-40 0a20 20 0 1 1 40 0z"), fill = SolidColor(Color.Black), fillAlpha = 0.1f)
  addPath(addPathNodes("M24.75 16a4.75 4.75 0 1 1-9.5 0a4.75 4.75 0 1 1 9.5 0z"), fill = SolidColor(Color.Black))
  addPath(addPathNodes("M11.5 28.25c.9-4 4.3-6.75 8.5-6.75s7.6 2.75 8.5 6.75c.15.7-.4 1.25-1.1 1.25H12.6c-.7 0-1.25-.55-1.1-1.25Z"), fill = SolidColor(Color.Black))
}.build()

/** The shortcut's arrow */
private val NextArrow = svgIcon("Next", 24f, listOf("M5 12h14M13 6l6 6-6 6"), width = 1.65f)
