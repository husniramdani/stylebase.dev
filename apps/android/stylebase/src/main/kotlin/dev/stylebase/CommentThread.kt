package dev.stylebase

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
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
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.InlineTextContent
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.appendInlineContent
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.Placeholder
import androidx.compose.ui.text.PlaceholderVerticalAlign
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToLong
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Who wrote a [ThreadMessage]: a picture, or the initials of their name; an [assistant] without one gets the gradient mark */
@Immutable
data class ThreadAuthor(val name: String, val avatar: Painter? = null, val assistant: Boolean = false)

/** One message of a [CommentThread]. Assistant replies may carry a short [status] that folds open to show the [details]. */
@Immutable
data class ThreadMessage(
  val id: String,
  val author: ThreadAuthor,
  /** When it was sent, in epoch milliseconds */
  val createdAt: Long,
  val text: String,
  val status: String? = null,
  val details: List<String> = emptyList(),
)

/**
 * One comment with its replies in a white card: a heading with the [title] and the count, the conversation, and a
 * reply field lying right in the card as its last row. A message starting with "/edit" shows the command as a small
 * tag; an assistant's status line folds open to its details. A reply goes to [onReply]: a returned message is the
 * [assistant]'s answer, shown after a shimmering "Thinking…" while it comes; null just posts the reply. [onClose]
 * shows a Close button. TalkBack reads each message as one item and announces new ones politely.
 */
@Composable
fun CommentThread(
  messages: List<ThreadMessage>,
  currentUser: ThreadAuthor,
  modifier: Modifier = Modifier,
  title: String = "Comment",
  assistant: ThreadAuthor? = null,
  onReply: (suspend (String) -> ThreadMessage?)? = null,
  onClose: (() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = CommentThreadSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)
  val list = remember { mutableStateListOf<ThreadMessage>().apply { addAll(messages) } }
  // Assistant replies that are there from the start come in a beat after the comment above them
  val firstIds = remember { messages.filter { it.author.assistant }.map { it.id }.toSet() }
  val open = remember { mutableStateListOf<String>() }
  var draft by remember { mutableStateOf("") }
  var thinking by remember { mutableStateOf(false) }
  var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
  // New messages keep the conversation at its height and it scrolls up; folding details lets it grow again
  var height by remember { mutableStateOf(0) }
  var locked by remember { mutableStateOf<Int?>(null) }
  val scroll = rememberScrollState()
  val scope = rememberCoroutineScope()

  // The times move on every 30 s (held still with motion off, so a capture doesn't depend on when it's taken)
  if (motion) {
    LaunchedEffect(Unit) {
      while (true) {
        delay(30_000)
        now = System.currentTimeMillis()
      }
    }
  }
  // Follow the conversation as it grows
  LaunchedEffect(list.size, thinking) {
    if (motion) scroll.animateScrollTo(scroll.maxValue) else scroll.scrollTo(scroll.maxValue)
  }

  fun send() {
    val text = draft.trim()
    if (text.isEmpty() || thinking) return
    draft = ""
    now = System.currentTimeMillis()
    locked = height
    list += ThreadMessage("m-$now-${list.size}", currentUser, now, text)
    val reply = onReply ?: return
    thinking = true
    scope.launch {
      try {
        reply(text)?.let { list += it.copy(createdAt = System.currentTimeMillis()) }
      } catch (e: Exception) {
        // A failed reply leaves the thread as it is – onReply shows its own error
        if (e is kotlinx.coroutines.CancellationException) throw e
      } finally {
        thinking = false
        now = System.currentTimeMillis()
      }
    }
  }

  BoxWithConstraints(
    modifier
      .widthIn(max = 420.dp)
      .fillMaxWidth()
      .semantics { isTraversalGroup = true }
      .sbShadow(CommentThreadSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(CommentThreadSpec.card(t).resolve(dark)),
  ) {
    // @container (max-width: 340px): a little less padding
    val inset = if (maxWidth <= 340.dp) 12.dp else 16.dp
    val line = CommentThreadSpec.line(t).resolve(dark)
    val muted = CommentThreadSpec.muted(t).resolve(dark)
    Column(Modifier.fillMaxWidth()) {
      // The heading: min-height 48 with its hairline, 10 around (16 at the start)
      Row(
        Modifier
          .fillMaxWidth()
          .heightIn(min = 48.dp)
          .drawBehind { drawLine(line, Offset(0f, size.height - 0.25.dp.toPx()), Offset(size.width, size.height - 0.25.dp.toPx()), 0.5.dp.toPx()) }
          .padding(bottom = 1.dp)
          .padding(start = inset, end = 10.dp, top = 10.dp, bottom = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
          // A long title takes two lines at most
          BasicText(
            title,
            Modifier.weight(1f, fill = false).semantics { heading() },
            style = SBText.Footnote.style(t, CommentThreadSpec.strong(t).resolve(dark), FontWeight.Medium).auto(),
            maxLines = 2,
            overflow = TextOverflow.Ellipsis,
          )
          BasicText(
            "${count(list.size)} ${if (list.size == 1) "message" else "messages"}",
            style = SBText.Caption.style(t, muted).copy(fontFeatureSettings = "tnum"),
            maxLines = 1,
            softWrap = false,
          )
        }
        if (onClose != null) {
          GhostIcon(CloseGlyph, "Close comment", m.iconButton, onClose)
        }
      }

      // The conversation: only it glides to its new height, the reply row below always stays in view
      Column(
        Modifier
          .fillMaxWidth()
          .then(if (motion) Modifier.animateContentSize(tween(380, easing = CommentThreadSpec.Ease)) else Modifier)
          .heightIn(max = with(LocalDensity.current) { locked?.toDp() ?: 340.dp })
          .onSizeChanged { height = it.height }
          .edgeFade()
          .verticalScroll(scroll)
          .semantics { liveRegion = LiveRegionMode.Polite }
          .padding(start = inset, end = inset, top = 16.dp, bottom = 12.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
      ) {
        list.forEach { msg ->
          key(msg.id) {
            Message(msg, now, delayed = msg.id in firstIds, open = msg.id in open) {
              locked = null
              if (msg.id in open) open.remove(msg.id) else open.add(msg.id)
            }
          }
        }
        if (thinking && assistant != null) {
          Column(Modifier.semantics(mergeDescendants = true) { contentDescription = "${assistant.name} is thinking" }) {
            Meta(assistant, null, 0L)
            Box(Modifier.padding(start = 28.dp, top = 4.dp)) {
              BasicText("Thinking…", Modifier.sweep(CommentThreadSpec.shine(t).resolve(dark), motion), style = SBText.Footnote.style(t, muted))
            }
          }
        }
      }

      // The reply row lies right in the card – no own fill, no line above
      Row(
        Modifier.fillMaxWidth().padding(start = inset, end = 10.dp, top = 4.dp, bottom = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
      ) {
        val strong = CommentThreadSpec.strong(t).resolve(dark)
        BasicTextField(
          draft,
          { draft = it },
          Modifier
            .weight(1f)
            .heightIn(min = m.input)
            .semantics { contentDescription = "Reply" },
          textStyle = SBText.Footnote.style(t, strong),
          singleLine = true,
          cursorBrush = SolidColor(CommentThreadSpec.accent(t).resolve(dark)),
          keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
          keyboardActions = KeyboardActions(onSend = { send() }),
          decorationBox = { input ->
            Box(Modifier.heightIn(min = m.input), contentAlignment = Alignment.CenterStart) {
              if (draft.isEmpty()) {
                BasicText(
                  if (assistant != null) "Reply, or ask @${assistant.name}…" else "Add comment…",
                  style = SBText.Footnote.style(t, CommentThreadSpec.faint(t).resolve(dark)),
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis,
                )
              }
              input()
            }
          },
        )
        SendButton(enabled = draft.isNotBlank() && !thinking, side = m.iconButton) { send() }
      }
    }
  }
}

@Composable
private fun Message(msg: ThreadMessage, now: Long, delayed: Boolean, open: Boolean, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  // Each message builds up piece by piece: name row, text, status – the assistant's first reply a beat later
  val start = if (delayed) 700L else 0L
  Column {
    Column(Modifier.semantics(mergeDescendants = true) {}) {
      Box(Modifier.enter(motion, start)) { Meta(msg.author, ago(msg.createdAt, now), msg.createdAt) }
      if (msg.text.isNotEmpty()) {
        Box(Modifier.enter(motion, start + 80).padding(start = 28.dp, top = 4.dp)) { MessageText(msg.text) }
      }
    }
    if (msg.status != null) {
      Box(Modifier.enter(motion, start + 160).padding(start = 22.dp, top = 4.dp)) {
        Status(msg.status, msg.details, open, onToggle)
      }
    }
  }
}

/** Avatar, name and how long ago */
@Composable
private fun Meta(author: ThreadAuthor, time: String?, at: Long) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
    ThreadAvatar(author)
    Box(Modifier.weight(1f)) {
      BasicText(
        author.name,
        style = SBText.Footnote.style(t, CommentThreadSpec.strong(t).resolve(dark), FontWeight.Medium).auto(),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
    }
    if (time != null) {
      BasicText(time, style = SBText.Caption.style(t, CommentThreadSpec.faint(t).resolve(dark)).copy(fontFeatureSettings = "tnum"), maxLines = 1, softWrap = false)
    }
  }
}

/** The text; "/edit …" shows the command as a small gray tag */
@Composable
private fun MessageText(text: String) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val ink = CommentThreadSpec.ink(t).resolve(dark)
  val style = SBText.Footnote.style(t, ink).auto()
  val command = Regex("^/edit\\b", RegexOption.IGNORE_CASE).containsMatchIn(text.trim())
  if (!command) {
    BasicText(text, Modifier.fillMaxWidth(), style = style)
    return
  }
  val tagStyle = SBText.Caption.style(t, CommentThreadSpec.text(t).resolve(dark), FontWeight.Medium).copy(lineHeight = 18.sp).auto()
  val measurer = rememberTextMeasurer()
  val density = LocalDensity.current
  // padding 0 5 and margin-right 1 around the 12px label
  val width = with(density) { (measurer.measure("/edit", tagStyle).size.width.toDp() + 11.dp).toSp() }
  val rest = text.trim().replace(Regex("^/edit\\s*", RegexOption.IGNORE_CASE), "")
  val content: AnnotatedString = buildAnnotatedString {
    appendInlineContent("edit", "/edit")
    append(" ")
    append(rest)
  }
  BasicText(
    content,
    Modifier.fillMaxWidth(),
    style = style,
    inlineContent = mapOf(
      "edit" to InlineTextContent(Placeholder(width, 18.sp, PlaceholderVerticalAlign.TextCenter)) {
        Box(Modifier.padding(end = 1.dp)) {
          Box(
            Modifier.background(CommentThreadSpec.wash(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm)).padding(horizontal = 5.dp),
            contentAlignment = Alignment.Center,
          ) { BasicText("/edit", style = tagStyle, maxLines = 1, softWrap = false) }
        }
      },
    ),
  )
}

/** A ghost row – a green check, the status and a chevron – that folds the details open */
@Composable
private fun Status(status: String, details: List<String>, open: Boolean, onToggle: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = CommentThreadSpec.metrics(t.shape)
  val motion = LocalStylebaseMotion.current
  val has = details.isNotEmpty()
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed && has) CommentThreadSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val turn by animateFloatAsState(if (open) 180f else 0f, if (motion) tween(260, easing = CommentThreadSpec.Ease) else tween(0), label = "turn")
  val ok = CommentThreadSpec.ok(t).resolve(dark)
  val icon = CommentThreadSpec.icon(t).resolve(dark)
  Column {
    Row(
      Modifier
        .clickable(source, indication = null, enabled = has, role = Role.Button, onClick = onToggle)
        .semantics {
          if (has) {
            stateDescription = if (open) "Expanded" else "Collapsed"
            if (open) collapse { onToggle(); true } else expand { onToggle(); true }
          }
        }
        .then(if (focused) Modifier.focusRing(CommentThreadSpec.focus(t).resolve(dark), radius) else Modifier)
        .background(wash, RoundedCornerShape(radius))
        .heightIn(min = m.iconButton)
        .padding(start = 6.dp, end = 4.dp),
      horizontalArrangement = Arrangement.spacedBy(6.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Image(rememberVectorPainter(CheckGlyph), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(ok))
      BasicText(
        status,
        Modifier.weight(1f, fill = false),
        style = SBText.Footnote.style(t, CommentThreadSpec.ink(t).resolve(dark), FontWeight.Medium).auto(),
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
      )
      if (has) Image(rememberVectorPainter(ChevronGlyph), null, Modifier.size(16.dp).rotate(turn), colorFilter = ColorFilter.tint(icon))
    }
    if (has) {
      AnimatedVisibility(
        open,
        enter = if (motion) expandVertically(tween(320, easing = CommentThreadSpec.Ease)) else EnterTransition.None,
        exit = if (motion) shrinkVertically(tween(320, easing = CommentThreadSpec.Ease)) + fadeOut(tween(160)) else ExitTransition.None,
      ) {
        val tree = CommentThreadSpec.tree(t).resolve(dark)
        val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
        Column(Modifier.padding(start = 6.dp)) {
          details.forEachIndexed { i, d ->
            // Thin tree lines: down on the axis of the check, then a rounded turn towards the line
            BasicText(
              d,
              Modifier
                .fillMaxWidth()
                .padding(start = 28.dp, top = if (i == 0) 2.dp else 4.dp)
                .drawBehind {
                  val px = 1.dp.toPx()
                  val left = -14.5.dp.toPx() + px / 2
                  val top = (if (i == 0) -9.dp else -3.dp).toPx()
                  val h = (if (i == 0) 19.5.dp else 13.5.dp).toPx() - px / 2
                  val w = 9.dp.toPx()
                  val r = 5.dp.toPx()
                  val x = { v: Float -> if (rtl) size.width - v else v }
                  val path = Path().apply {
                    moveTo(x(left), top)
                    lineTo(x(left), top + h - r)
                    quadraticTo(x(left), top + h, x(left + r), top + h)
                    lineTo(x(left + w), top + h)
                  }
                  drawPath(path, tree, style = Stroke(px))
                },
              style = SBText.Footnote.style(t, CommentThreadSpec.text(t).resolve(dark)).auto(),
            )
          }
        }
      }
    }
  }
}

/** A 20 circle: the picture, the assistant's gradient mark, or two initials on a gray fill */
@Composable
private fun ThreadAvatar(author: ThreadAuthor) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val mod = Modifier.size(20.dp).clip(CircleShape).clearAndSetSemantics {}
  when {
    author.avatar != null -> Image(author.avatar, null, mod.background(CommentThreadSpec.avatarRing(t).resolve(dark)), contentScale = ContentScale.Crop)
    author.assistant -> Canvas(mod) {
      drawCircle(
        Brush.linearGradient(
          0f to Color(0xFF5B9DFF), 0.5f to Color(0xFF2F6BFF), 1f to Color(0xFF8B5CF6),
          start = Offset(size.width * 3 / 24, size.height * 3 / 24),
          end = Offset(size.width * 21 / 24, size.height * 21 / 24),
        ),
      )
    }
    else -> Box(mod.background(CommentThreadSpec.fill(t).resolve(dark)), contentAlignment = Alignment.Center) {
      // 9px, as fixed as the circle it sits in
      val px = with(LocalDensity.current) { 9.dp.toSp() }
      BasicText(
        initials(author.name),
        style = SBText.Caption.style(t, CommentThreadSpec.text(t).resolve(dark), FontWeight.Medium).copy(fontSize = px, lineHeight = px),
        maxLines = 1,
        softWrap = false,
      )
    }
  }
}

/** A ghost icon button: [side] square, the touch area reaches 48 around it */
@Composable
private fun GhostIcon(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, side: Dp, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed) CommentThreadSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val ink by animateColorAsState((if (pressed) CommentThreadSpec.ink(t) else CommentThreadSpec.icon(t)).resolve(dark), tween(160), label = "ink")
  Box(
    Modifier
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = label }
      .then(if (focused) Modifier.focusRing(CommentThreadSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius))
      .size(side),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(icon), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(ink))
  }
}

/** Send: the dark chip – a quiet gray tile until there is something to send */
@Composable
private fun SendButton(enabled: Boolean, side: Dp, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val fill by animateColorAsState((if (enabled) CommentThreadSpec.solid(t) else CommentThreadSpec.fill(t)).resolve(dark), tween(180), label = "fill")
  val ink by animateColorAsState((if (enabled) CommentThreadSpec.onSolid(t) else CommentThreadSpec.faint(t)).resolve(dark), tween(180), label = "ink")
  val scale by animateFloatAsState(if (pressed && enabled) 0.94f else 1f, tween(160, easing = CommentThreadSpec.Ease), label = "scale")
  Box(
    Modifier
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = "Send reply" }
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .then(if (focused) Modifier.focusRing(CommentThreadSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, RoundedCornerShape(radius))
      .size(side),
    contentAlignment = Alignment.Center,
  ) {
    Image(rememberVectorPainter(SendGlyph), null, Modifier.size(16.dp), colorFilter = ColorFilter.tint(ink))
  }
}

/** Fades in and rises 4 after [delay] ms, the web's ui-ctc-in */
@Composable
private fun Modifier.enter(motion: Boolean, delay: Long): Modifier {
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) {
    if (p.value < 1f) {
      delay(delay)
      p.animateTo(1f, tween(420, easing = CommentThreadSpec.Ease))
    }
  }
  return graphicsLayer {
    alpha = p.value
    translationY = (1f - p.value) * 4.dp.toPx()
  }
}

/** Soft edges at the top (12) and towards the reply row (10), as the web's mask */
private fun Modifier.edgeFade(): Modifier = graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
  .drawWithContent {
    drawContent()
    val h = size.height
    if (h <= 0f) return@drawWithContent
    val top = (12.dp.toPx() / h).coerceAtMost(0.5f)
    val bottom = (1f - 10.dp.toPx() / h).coerceAtLeast(0.5f)
    drawRect(Brush.verticalGradient(0f to Color.Transparent, top to Color.Black, bottom to Color.Black, 1f to Color.Transparent), blendMode = BlendMode.DstIn)
  }

/** A light band through the glyphs, the web's "Thinking…" shine (1.4 s, linear) */
@Composable
private fun Modifier.sweep(shine: Color, motion: Boolean): Modifier {
  if (!motion) return this
  val p by rememberInfiniteTransition(label = "thinking")
    .animateFloat(0f, 1f, infiniteRepeatable(tween(1400, easing = LinearEasing)), label = "p")
  return graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
    .drawWithContent {
      drawContent()
      val w = size.width
      val center = -0.5f * w + p * 2f * w
      val half = 0.36f * w
      drawRect(Brush.horizontalGradient(listOf(Color.Transparent, shine, Color.Transparent), startX = center - half, endX = center + half), blendMode = BlendMode.SrcAtop)
    }
}

/** "3min ago", "2h ago", "2d ago" – the web's rounding */
private fun ago(time: Long, now: Long): String {
  val s = maxOf(0L, ((now - time) / 1000.0).roundToLong())
  if (s < 45) return "just now"
  val m = (s / 60.0).roundToLong()
  if (m < 60) return "${m}min ago"
  val h = (m / 60.0).roundToLong()
  if (h < 24) return "${h}h ago"
  val d = (h / 24.0).roundToLong()
  if (d < 30) return "${d}d ago"
  return if (d < 365) "${(d / 30.0).roundToLong()}mo ago" else "${(d / 365.0).roundToLong()}y ago"
}

/** Two initials from whole letters – skips emoji and stray spaces, so "🦊 Fox" gives "F" */
private fun initials(name: String): String =
  name.split(Regex("\\s+"))
    .mapNotNull { w -> var i = 0; var c: String? = null; while (i < w.length && c == null) { val cp = w.codePointAt(i); if (Character.isLetterOrDigit(cp)) c = String(Character.toChars(cp)); i += Character.charCount(cp) }; c }
    .take(2)
    .joinToString("")
    .uppercase()

private val countFormat: NumberFormat = NumberFormat.getNumberInstance(Locale.US)
private fun count(n: Int): String = countFormat.format(n)

private val CloseGlyph by lazy { svgIcon("Close", 16f, listOf("m4.5 4.5 7 7M11.5 4.5l-7 7"), 1.1f) }
private val ChevronGlyph by lazy { svgIcon("Chevron", 16f, listOf("m5 6.5 3 3 3-3"), 1.1f) }
private val SendGlyph by lazy { svgIcon("Send", 16f, listOf("M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75"), 1.6f) }
private val CheckGlyph by lazy {
  svgIcon(
    "Done",
    16f,
    listOf("M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z"),
    evenOdd = true,
  )
}

/** dir="auto": the text's own first strong letter sets its direction, as on the web */
private fun androidx.compose.ui.text.TextStyle.auto() = copy(textDirection = androidx.compose.ui.text.style.TextDirection.Content)
