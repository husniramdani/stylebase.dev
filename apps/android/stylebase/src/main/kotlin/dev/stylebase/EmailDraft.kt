package dev.stylebase

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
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
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.max

/** Someone the draft can go to */
@Immutable
data class DraftContact(val name: String, val email: String)

/** A text variant of the draft: [body] writes it for a recipient */
@Immutable
data class DraftTone(val id: String, val label: String, val body: (DraftContact) -> String)

/** The link appended to the email */
@Immutable
data class DraftLink(val label: String, val url: String)

/** What [EmailDraft] sends: the recipient, the text with the link, and the attachment if it was kept */
@Immutable
data class DraftEmail(val to: DraftContact, val body: String, val attachment: String?)

/**
 * An agent-written email waiting for review: one white card headed by the record it is about ([reference], [status],
 * [amount], [account]); below it the email – a recipient you can switch from [contacts], an [attachment] you can
 * remove and add back, [tones] to switch between, and the text, which a tap makes editable. The last row holds who
 * wrote it ([agent]), its state, Discard and Send. Sending (after a short "Sending") or discarding folds the email into
 * a one-line receipt with Undo; only that part glides to its new height. Without arguments it is a renewal email.
 */
@Composable
fun EmailDraft(
  modifier: Modifier = Modifier,
  reference: String = "SUB-1182",
  account: String = "Northwind Logistics",
  amount: String = "$8,900",
  status: String = "Renews in 5 days",
  agent: String = "Renewal agent",
  contacts: List<DraftContact> = DefaultContacts,
  attachment: String? = "Renewal-quote.pdf",
  tones: List<DraftTone> = DefaultTones,
  link: DraftLink? = DraftLink("Review quote", "#"),
  onSend: ((DraftEmail) -> Unit)? = null,
  onDiscard: (() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val shape = RoundedCornerShape(t.shape.radiusLg)
  var to by remember { mutableStateOf(contacts.firstOrNull() ?: NoOne) }
  var file by remember { mutableStateOf(attachment) }
  var tone by remember { mutableStateOf(tones.firstOrNull()?.id ?: "") }
  // Edited text wins over the generated variant until the tone changes
  var edited by remember { mutableStateOf<String?>(null) }
  var editing by remember { mutableStateOf(false) }
  var menu by remember { mutableStateOf(false) }
  var phase by remember { mutableStateOf(Phase.Draft) }
  // Send keeps TalkBack's focus while it sends, then it moves to Undo, and from Undo back to Send, as on the web
  val undoFocus = rememberSBFocusTarget()
  val sendFocus = rememberSBFocusTarget()
  var toneKey by remember { mutableIntStateOf(0) }
  val generated = tones.firstOrNull { it.id == tone }?.body?.invoke(to) ?: ""
  val body = edited ?: generated

  LaunchedEffect(phase) {
    if (phase == Phase.Sending) {
      delay(900)
      phase = Phase.Sent
      // Send held the focus while it sent; now that the receipt is in, it goes to Undo
      undoFocus.request()
      onSend?.invoke(DraftEmail(to, if (link != null) "$body ${link.label}: ${link.url}" else body, file))
    }
  }
  fun send() {
    if (phase != Phase.Draft || to.email.isEmpty()) return
    editing = false
    phase = Phase.Sending
  }
  fun pickTone(id: String) {
    if (id == tone && edited == null) return
    tone = id
    edited = null
    editing = false
    toneKey++
  }
  fun pickContact(c: DraftContact) {
    val old = to
    to = c
    menu = false
    // Keep manual edits, but follow the new name: the full name first, then the first name alone, whole words only
    val e = edited ?: return
    val full = old.name.trim()
    val parts = listOfNotNull(
      full.takeIf { it.isNotEmpty() }?.let { Regex.escape(it) },
      first(old).takeIf { it.isNotEmpty() }?.let { "(?<![\\p{L}\\p{N}_])${Regex.escape(it)}(?![\\p{L}\\p{N}_])" },
    )
    if (parts.isNotEmpty()) edited = Regex(parts.joinToString("|")).replace(e) { if (it.value == full) c.name.trim() else first(c) }
  }

  val open = phase == Phase.Draft || phase == Phase.Sending
  val line = EmailDraftSpec.line(t).resolve(dark)

  BoxWithConstraints(
    modifier
      .widthIn(max = 480.dp)
      .fillMaxWidth()
      .semantics { isTraversalGroup = true }
      .sbShadow(EmailDraftSpec.shadow(t).resolve(dark), shape)
      .clip(shape)
      .background(t.colors.surface.resolve(dark)),
  ) {
    // @container (max-width: 440px): the address and the hint step back · (max-width: 380px): less inset, no author
    val compact = maxWidth <= 440.dp
    val narrow = maxWidth <= 380.dp
    val inset = if (narrow) 14.dp else 16.dp
    Column(Modifier.fillMaxWidth()) {
      Record(reference, status, amount, account, inset, line)

      // Email ↔ receipt: only this part glides to its new height, the last row always stays in view
      Box(Modifier.fillMaxWidth().then(if (motion) Modifier.animateContentSize(tween(360, easing = EmailDraftSpec.Ease)) else Modifier)) {
        key(open) {
          if (open) {
            val sending by animateFloatAsState(if (phase == Phase.Sending) 0.6f else 1f, if (motion) tween(220) else snap(), label = "sending")
            Column(
              Modifier
                .fillMaxWidth()
                .enter(motion, 320, 4.dp)
                .graphicsLayer { alpha = sending }
                .then(if (phase == Phase.Sending) Modifier.clearAndSetSemantics {} else Modifier),
            ) {
              // To and the attachment
              ShareRow(
                Modifier
                  .fillMaxWidth()
                  .hairline(line, top = false)
                  .padding(start = inset, end = 12.dp, top = 10.dp, bottom = 10.dp),
              ) {
                Row( horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                  BasicText("To", style = SBText.Footnote.style(t, EmailDraftSpec.muted(t).resolve(dark)))
                  if (to.email.isNotEmpty()) {
                    Box {
                      Recipient(to, compact, menu) { menu = !menu }
                      DropdownMenu(
                        contacts.map { c -> MenuItem(c.name, onClick = { pickContact(c) }, description = c.email, checked = c.email == to.email) },
                        expanded = menu,
                        onDismissRequest = { menu = false },
                      )
                    }
                  } else {
                    BasicText("No recipient", style = SBText.Footnote.style(t, EmailDraftSpec.muted(t).resolve(dark)))
                  }
                }
                val f = file
                if (f != null) {
                  Attachment(f, Modifier) { file = null }
                } else if (attachment != null) {
                  AttachButton(attachment, Modifier) { file = attachment }
                } else Box(Modifier)
              }

              // The text: a tap makes it editable
              Box(Modifier.fillMaxWidth().padding(start = inset, end = inset, top = 14.dp, bottom = 2.dp)) {
                if (editing) {
                  EditField(edited ?: "", { edited = it }, onSend = ::send) { editing = false }
                } else {
                  key(toneKey) { DraftText(body, link) { edited = body; editing = true } }
                }
              }

              // Tones and the pencil
              Row(
                Modifier.fillMaxWidth().padding(start = inset, end = 12.dp, top = 14.dp, bottom = 14.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically,
              ) {
                @OptIn(ExperimentalLayoutApi::class)
                FlowRow(
                  Modifier.weight(1f),
                  horizontalArrangement = Arrangement.spacedBy(EmailDraftSpec.metrics(t.shape).toneGap),
                  verticalArrangement = Arrangement.spacedBy(EmailDraftSpec.metrics(t.shape).toneGap),
                  itemVerticalAlignment = Alignment.CenterVertically,
                ) {
                  tones.forEach { tn -> ToneButton(tn.label, tone == tn.id && edited == null, narrow) { pickTone(tn.id) } }
                  EditButton(editing, Modifier.padding(start = if (narrow) 2.dp else 4.dp)) {
                    if (!editing) {
                      edited = body
                      editing = true
                    }
                  }
                }
                if (!compact) BasicText("Ctrl Enter to send", style = SBText.Caption.style(t, EmailDraftSpec.faint(t).resolve(dark)), maxLines = 1, softWrap = false)
              }
            }
          } else {
            Receipt(phase == Phase.Sent, to.name, file, inset, undoFocus) {
              phase = Phase.Draft
              sendFocus.request()
            }
          }
        }
      }

      // The last row: who wrote it, its state, and the decision
      EndRow(
        Modifier
          .fillMaxWidth()
          .hairline(line, top = true)
          .heightIn(min = EmailDraftSpec.metrics(t.shape).foot - 1.dp)
          .padding(start = inset, end = 10.dp, top = 10.dp, bottom = 10.dp),
      ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
          if (!(narrow && open)) {
            BasicText(agent, Modifier.weight(1f, fill = false), style = SBText.Footnote.style(t, EmailDraftSpec.ink(t).resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
          }
          val (badge, ok) = when (phase) {
            Phase.Sent -> "Sent" to true
            Phase.Discarded -> "Discarded" to false
            else -> "Ready for review" to true
          }
          key(badge) {
            BasicText(
              badge,
              Modifier
                .enter(motion, 260, 0.dp)
                .background((if (ok) EmailDraftSpec.okBg(t) else EmailDraftSpec.fill(t)).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
                .padding(horizontal = 6.dp, vertical = 2.dp),
              style = SBText.Caption.style(t, (if (ok) EmailDraftSpec.ok(t) else EmailDraftSpec.text(t)).resolve(dark), FontWeight.Medium),
              maxLines = 1,
              softWrap = false,
            )
          }
        }
        if (open) {
          Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FootButton("Discard", primary = false, enabled = phase != Phase.Sending) {
              editing = false
              phase = Phase.Discarded
              undoFocus.request()
              onDiscard?.invoke()
            }
            FootButton(if (phase == Phase.Sending) "Sending" else "Send email", primary = true, enabled = to.email.isNotEmpty(), busy = phase == Phase.Sending, focus = sendFocus, onClick = ::send)
          }
        } else Box(Modifier)
      }
    }
  }
}

private enum class Phase { Draft, Sending, Sent, Discarded }

/** The record the email is about: reference, status chip, amount, and the account under them */
@Composable
private fun Record(reference: String, status: String, amount: String, account: String, inset: Dp, line: Color) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val strong = EmailDraftSpec.strong(t).resolve(dark)
  val big = SBText.Subheadline.style(t, strong, FontWeight.Medium).copy(lineHeight = 24.sp)
  Column(Modifier.fillMaxWidth().hairline(line, top = false).padding(horizontal = inset, vertical = 12.dp)) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
      Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
      // The status gives way first, then the reference – the amount never does
      BasicText(reference, Modifier.weight(1f, fill = false), style = big, maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
      if (status.isNotEmpty()) {
        BasicText(
          status,
          Modifier
            .weight(1f, fill = false)
            .background(EmailDraftSpec.warnBg(t).resolve(dark), RoundedCornerShape(t.shape.radiusSm))
            .padding(horizontal = 6.dp, vertical = 2.dp),
          style = SBText.Caption.style(t, EmailDraftSpec.warn(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.Content),
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
      }
      }
      BasicText(amount, style = big.copy(fontFeatureSettings = "tnum"), maxLines = 1, softWrap = false)
    }
    BasicText(account, style = SBText.Caption.style(t, EmailDraftSpec.text(t).resolve(dark)).copy(textDirection = TextDirection.Content))
  }
}

/** The recipient: the button-switch look – a hairline, the name (and the address on wider cards) and a chevron */
@Composable
private fun Recipient(to: DraftContact, compact: Boolean, open: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed || open) EmailDraftSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val turn by animateFloatAsState(if (open) 180f else 0f, if (motion) tween(220, easing = EmailDraftSpec.Ease) else snap(), label = "turn")
  Row(
    Modifier
      .semantics(mergeDescendants = true) { stateDescription = if (open) "Expanded" else "Collapsed" }
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius))
      .insideHairline(EmailDraftSpec.line(t).resolve(dark), radius)
      .heightIn(min = EmailDraftSpec.metrics(t.shape).button)
      .padding(start = 10.dp, end = 6.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    BasicText(
      to.name,
      Modifier.weight(1f, fill = false),
      style = SBText.Footnote.style(t, EmailDraftSpec.ink(t).resolve(dark), FontWeight.Medium).copy(textDirection = TextDirection.Content),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    if (!compact) {
      BasicText(to.email, Modifier.weight(1f, fill = false), style = SBText.Footnote.style(t, EmailDraftSpec.muted(t).resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
    }
    Image(rememberVectorPainter(ChevronIcon), null, Modifier.size(16.dp).graphicsLayer { rotationZ = turn }, colorFilter = ColorFilter.tint(EmailDraftSpec.icon(t).resolve(dark)))
  }
}

/** The attachment: a paperclip, the file name and a 30 remove button */
@Composable
private fun Attachment(name: String, modifier: Modifier, onRemove: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed) EmailDraftSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val ink by animateColorAsState((if (pressed) EmailDraftSpec.ink(t) else EmailDraftSpec.icon(t)).resolve(dark), tween(160), label = "ink")
  Row(modifier, horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
    Icon(ClipIcon, EmailDraftSpec.icon(t).resolve(dark))
    BasicText(name, Modifier.weight(1f, fill = false), style = SBText.Footnote.style(t, EmailDraftSpec.text(t).resolve(dark)), maxLines = 1, softWrap = false, overflow = TextOverflow.Ellipsis)
    Box(
      Modifier
        .offset(x = (-2).dp)
        .clickable(source, indication = null, role = Role.Button, onClick = onRemove)
        .semantics { contentDescription = "Remove $name" }
        .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
        .background(wash, RoundedCornerShape(radius))
        .size(30.dp),
      contentAlignment = Alignment.Center,
    ) {
      Icon(CloseIcon, ink, 14.dp)
    }
  }
}

/** "+ Attach Renewal-quote.pdf": puts a removed attachment back */
@Composable
private fun AttachButton(name: String, modifier: Modifier, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val wash by animateColorAsState(if (pressed) EmailDraftSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  Row(
    modifier
      .enter(motion, 220, 0.dp)
      .clickable(source, indication = null, role = Role.Button, onClick = onClick)
      .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(wash, RoundedCornerShape(radius))
      .heightIn(min = EmailDraftSpec.metrics(t.shape).button)
      .padding(start = 6.dp, end = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Icon(PlusIcon, EmailDraftSpec.icon(t).resolve(dark))
    BasicText(
      "Attach $name",
      style = SBText.Footnote.style(t, (if (pressed) EmailDraftSpec.ink(t) else EmailDraftSpec.text(t)).resolve(dark)),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
  }
}

/** The email text with the link after it; a tap (outside the link) starts editing */
@Composable
private fun DraftText(body: String, link: DraftLink?, onEdit: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val uri = LocalUriHandler.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val radius = t.shape.radius - 1.dp
  val wash by animateColorAsState(if (pressed) EmailDraftSpec.wash(t).resolve(dark) else Color.Transparent, tween(160), label = "wash")
  val strong = EmailDraftSpec.strong(t).resolve(dark)
  val text = buildAnnotatedString {
    append(body)
    if (link != null) {
      append(" ")
      // An address the system can't open (the default "#") does nothing, as an in-page anchor would
      withLink(
        LinkAnnotation.Clickable(
          "link",
          TextLinkStyles(SpanStyle(color = strong, fontWeight = FontWeight.Medium, textDecoration = TextDecoration.Underline)),
        ) { runCatching { uri.openUri(link.url) } },
      ) { append(link.label) }
    }
  }
  BasicText(
    text,
    Modifier
      .fillMaxWidth()
      .enter(motion, 280, 0.dp)
      // The wash reaches 6 and 4 past the words, as the web's negative margin
      .drawBehind {
        val x = 6.dp.toPx()
        val y = 4.dp.toPx()
        drawRoundRect(wash, Offset(-x, -y), Size(size.width + 2 * x, size.height + 2 * y), CornerRadius(radius.toPx()))
      }
      .clickable(source, indication = null, onClickLabel = "Edit", onClick = onEdit),
    style = SBText.Footnote.style(t, EmailDraftSpec.ink(t).resolve(dark)).copy(textDirection = TextDirection.Content),
  )
}

/** Editing: the text in a field that grows with it; leaving it ends editing, Ctrl+Enter sends */
@Composable
private fun EditField(value: String, onChange: (String) -> Unit, onSend: () -> Unit, onDone: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val radius = t.shape.radius - 1.dp
  val focus = remember { FocusRequester() }
  var field by remember { mutableStateOf(TextFieldValue(value, TextRange(value.length))) }
  var focusedOnce by remember { mutableStateOf(false) }
  LaunchedEffect(Unit) { focus.requestFocus() }
  val wash = EmailDraftSpec.wash(t).resolve(dark)
  val line = EmailDraftSpec.line(t).resolve(dark)
  BasicTextField(
    field,
    {
      field = it
      onChange(it.text)
    },
    Modifier
      .fillMaxWidth()
      .focusRequester(focus)
      .onFocusChanged {
        if (it.isFocused) focusedOnce = true else if (focusedOnce) onDone()
      }
      .onPreviewKeyEvent {
        when {
          it.type == KeyEventType.KeyDown && it.key == Key.Enter && it.isCtrlPressed -> { onSend(); true }
          it.type == KeyEventType.KeyDown && it.key == Key.Escape -> { onDone(); true }
          else -> false
        }
      }
      .semantics { contentDescription = "Email text" }
      .drawBehind {
        val x = 6.dp.toPx()
        val y = 4.dp.toPx()
        val w = 0.5.dp.toPx()
        drawRoundRect(wash, Offset(-x, -y), Size(size.width + 2 * x, size.height + 2 * y), CornerRadius(radius.toPx()))
        drawRoundRect(line, Offset(-x + w / 2, -y + w / 2), Size(size.width + 2 * x - w, size.height + 2 * y - w), CornerRadius(radius.toPx()), style = Stroke(w))
      },
    textStyle = SBText.Footnote.style(t, EmailDraftSpec.strong(t).resolve(dark)).copy(textDirection = TextDirection.Content),
    cursorBrush = SolidColor(EmailDraftSpec.accent(t).resolve(dark)),
  )
}

/** A tone: the tab-button look – a hairline and gray text; the picked one gets the gray fill */
@Composable
private fun ToneButton(label: String, on: Boolean, narrow: Boolean, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val fill by animateColorAsState(
    when {
      on -> EmailDraftSpec.fill(t).resolve(dark)
      pressed -> EmailDraftSpec.wash(t).resolve(dark)
      else -> Color.Transparent
    },
    tween(160),
    label = "fill",
  )
  val ink by animateColorAsState((if (on || pressed) EmailDraftSpec.ink(t) else EmailDraftSpec.text(t)).resolve(dark), tween(160), label = "ink")
  BasicText(
    label,
    Modifier
      .toggleable(on, source, indication = null, role = Role.Button) { onClick() }
      .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, RoundedCornerShape(radius))
      .insideHairline(EmailDraftSpec.line(t).resolve(dark), radius)
      .heightIn(min = EmailDraftSpec.metrics(t.shape).button)
      .padding(horizontal = if (narrow) 8.dp else 10.dp, vertical = 7.dp),
    style = SBText.Footnote.style(t, ink, FontWeight.Medium),
    maxLines = 1,
    softWrap = false,
  )
}

/** Edit: a ghost pencil button, pressed while editing */
@Composable
private fun EditButton(on: Boolean, modifier: Modifier, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val fill by animateColorAsState(
    when {
      on -> EmailDraftSpec.fill(t).resolve(dark)
      pressed -> EmailDraftSpec.wash(t).resolve(dark)
      else -> Color.Transparent
    },
    tween(160),
    label = "fill",
  )
  val ink by animateColorAsState((if (on || pressed) EmailDraftSpec.ink(t) else EmailDraftSpec.icon(t)).resolve(dark), tween(160), label = "ink")
  Box(
    modifier
      .toggleable(on, source, indication = null, role = Role.Button) { onClick() }
      .semantics { contentDescription = "Edit text" }
      .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
      .background(fill, RoundedCornerShape(radius))
      .size(EmailDraftSpec.metrics(t.shape).button),
    contentAlignment = Alignment.Center,
  ) {
    Icon(PencilIcon, ink)
  }
}

/** After send or discard: a one-line receipt with Undo, announced politely */
@Composable
private fun Receipt(sent: Boolean, name: String, file: String?, inset: Dp, undoFocus: SBFocusTarget, onUndo: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radiusSm + 1.dp
  val strong = EmailDraftSpec.strong(t).resolve(dark)
  Row(
    Modifier
      .fillMaxWidth()
      .enter(motion, 320, 4.dp)
      .padding(start = inset, end = 12.dp, top = 12.dp, bottom = 12.dp),
    horizontalArrangement = Arrangement.spacedBy(10.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(
      Modifier.size(24.dp).background((if (sent) EmailDraftSpec.okBg(t) else EmailDraftSpec.fill(t)).resolve(dark), RoundedCornerShape(6.dp)),
      contentAlignment = Alignment.Center,
    ) {
      Icon(if (sent) TickIcon else CloseIcon, (if (sent) EmailDraftSpec.ok(t) else EmailDraftSpec.icon(t)).resolve(dark), 14.dp)
    }
    BasicText(
      if (sent) buildAnnotatedString {
        append("Sent to ")
        withStyle(SpanStyle(fontWeight = FontWeight.Medium, color = strong)) { append(name) }
        if (file != null) append(" with $file")
      } else buildAnnotatedString { append("Draft discarded") },
      Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite },
      style = SBText.Footnote.style(t, EmailDraftSpec.text(t).resolve(dark)),
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
    )
    BasicText(
      "Undo",
      Modifier
        .clickable(source, indication = null, role = Role.Button, onClick = onUndo)
        .sbFocusTarget(undoFocus)
        .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
        .background(if (pressed) EmailDraftSpec.wash(t).resolve(dark) else Color.Transparent, RoundedCornerShape(radius))
        .heightIn(min = EmailDraftSpec.metrics(t.shape).button)
        .padding(horizontal = 10.dp, vertical = 7.dp),
      style = SBText.Footnote.style(t, EmailDraftSpec.ink(t).resolve(dark), FontWeight.Medium),
      maxLines = 1,
      softWrap = false,
    )
  }
}

/** Discard: white with the card's hairline shadow · Send: the dark chip, with a spinner while sending; 34 tall */
@Composable
private fun FootButton(label: String, primary: Boolean, enabled: Boolean, busy: Boolean = false, focus: SBFocusTarget? = null, onClick: () -> Unit) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val motion = LocalStylebaseMotion.current
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val radius = t.shape.radius - 1.dp
  val shape = RoundedCornerShape(radius)
  val active = pressed && enabled && !busy
  val card = t.colors.surface.resolve(dark)
  val fill by animateColorAsState(
    when {
      primary && active -> EmailDraftSpec.strong(t).resolve(dark)
      primary -> EmailDraftSpec.solid(t).resolve(dark)
      active -> EmailDraftSpec.wash(t).resolve(dark).compositeOver(card)
      else -> card
    },
    tween(160),
    label = "fill",
  )
  val scale by animateFloatAsState(if (active) 0.97f else 1f, tween(160, easing = EmailDraftSpec.Ease), label = "scale")
  val ink = (if (primary) EmailDraftSpec.onSolid(t) else EmailDraftSpec.strong(t)).resolve(dark)
  Row(
    Modifier
      .clickable(source, indication = null, enabled = enabled && !busy, role = Role.Button, onClick = onClick)
      .then(if (focus != null) Modifier.sbFocusTarget(focus) else Modifier)
      .graphicsLayer { scaleX = scale; scaleY = scale }
      .then(if (focused) Modifier.focusRing(EmailDraftSpec.focus(t).resolve(dark), radius) else Modifier)
      .sbShadow(if (primary) emptyList() else EmailDraftSpec.shadow(t).resolve(dark), shape)
      .background(fill, shape)
      .heightIn(min = EmailDraftSpec.metrics(t.shape).button)
      .padding(horizontal = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(6.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (busy) {
      val turn = if (motion) rememberInfiniteTransition(label = "spin").animateFloat(0f, 360f, infiniteRepeatable(tween(700, easing = LinearEasing)), label = "turn").value else 0f
      Canvas(Modifier.size(12.dp).graphicsLayer { rotationZ = turn }) {
        val w = 1.5.dp.toPx()
        drawCircle(ink.copy(alpha = ink.alpha * 0.3f), (size.width - w) / 2, style = Stroke(w))
        drawArc(ink, -135f, 90f, false, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), style = Stroke(w, cap = StrokeCap.Butt))
      }
    }
    BasicText(label, style = SBText.Footnote.style(t, ink, FontWeight.Medium), maxLines = 1, softWrap = false)
  }
}

/**
 * Two children on one row – the first at the start, the second at the end, both centred – or, when they don't fit,
 * the second on its own row 8 under the first, still at the end: the web's wrapping flex row with margin-left: auto.
 */
@Composable
private fun EndRow(modifier: Modifier, content: @Composable () -> Unit) {
  Layout(content, modifier) { measurables, constraints ->
    val gap = 8.dp.roundToPx()
    val w = constraints.maxWidth
    val free = Constraints(maxWidth = w)
    val end = measurables[1].measure(free)
    val oneRow = measurables[0].maxIntrinsicWidth(Int.MAX_VALUE) + gap + end.width <= w
    val start = measurables[0].measure(if (oneRow) Constraints(maxWidth = max(0, w - gap - end.width)) else free)
    if (oneRow) {
      val h = max(constraints.minHeight, max(start.height, end.height))
      layout(w, h) {
        start.placeRelative(0, (h - start.height) / 2)
        end.placeRelative(w - end.width, (h - end.height) / 2)
      }
    } else {
      val h = max(constraints.minHeight, start.height + gap + end.height)
      layout(w, h) {
        start.placeRelative(0, 0)
        end.placeRelative(w - end.width, start.height + gap)
      }
    }
  }
}

/**
 * The recipient at the start and the attachment at the end, 12 apart at least, both centred; when they don't fit
 * the attachment's name shortens first
 */
@Composable
private fun ShareRow(modifier: Modifier, content: @Composable () -> Unit) {
  Layout(content, modifier) { measurables, constraints ->
    val gap = 12.dp.roundToPx()
    val w = constraints.maxWidth
    val a = measurables[0].maxIntrinsicWidth(Int.MAX_VALUE)
    val b = measurables[1].maxIntrinsicWidth(Int.MAX_VALUE)
    val room = max(0, w - gap)
    // The file name gives way first (down to a third of the row), then the recipient
    val wa = minOf(a, room - minOf(b, room / 3))
    val wb = minOf(b, room - wa)
    val start = measurables[0].measure(Constraints(maxWidth = wa))
    val end = measurables[1].measure(Constraints(maxWidth = wb))
    val h = max(constraints.minHeight, max(start.height, end.height))
    layout(w, h) {
      start.placeRelative(0, (h - start.height) / 2)
      end.placeRelative(w - end.width, (h - end.height) / 2)
    }
  }
}

/** A part that has just appeared fades in from [rise] below over [duration] ms; at rest without motion */
@Composable
private fun Modifier.enter(motion: Boolean, duration: Int, rise: Dp): Modifier {
  val p = remember { Animatable(if (motion) 0f else 1f) }
  LaunchedEffect(Unit) { p.animateTo(1f, tween(duration, easing = EmailDraftSpec.Ease)) }
  return graphicsLayer {
    alpha = p.value
    translationY = (1f - p.value) * rise.toPx()
  }
}

/** A 0.5 hairline that takes 1 of room, at the top or the bottom, as the web's borders measure */
private fun Modifier.hairline(color: Color, top: Boolean): Modifier =
  drawBehind {
    val y = if (top) 0.25.dp.toPx() else size.height - 0.25.dp.toPx()
    drawLine(color, Offset(0f, y), Offset(size.width, y), 0.5.dp.toPx())
  }.padding(top = if (top) 1.dp else 0.dp, bottom = if (top) 0.dp else 1.dp)

/** A 0.5 hairline just inside the shape, the web's inset box-shadow */
private fun Modifier.insideHairline(color: Color, radius: Dp): Modifier = drawBehind {
  val w = 0.5.dp.toPx()
  drawRoundRect(color, Offset(w / 2, w / 2), Size(size.width - w, size.height - w), CornerRadius(radius.toPx() - w / 2), style = Stroke(w))
}

@Composable
private fun Icon(icon: ImageVector, ink: Color, size: Dp = 16.dp) {
  Image(rememberVectorPainter(icon), null, Modifier.size(size), colorFilter = ColorFilter.tint(ink))
}

private val NoOne = DraftContact("", "")

private fun first(c: DraftContact): String = c.name.trim().split(Regex("\\s+")).firstOrNull() ?: ""

private val DefaultContacts = listOf(
  DraftContact("Jonas Weber", "jonas@northwind.io"),
  DraftContact("Lena Hart", "lena@northwind.io"),
  DraftContact("Finance team", "billing@northwind.io"),
)

private val DefaultTones = listOf(
  DraftTone("friendly", "Friendly") { c ->
    "Hi ${first(c)}, a heads-up that your Growth plan renews on October 9 for \$8,900 a year. If you'd like to add seats or switch to monthly billing, you can review the quote here:"
  },
  DraftTone("short", "Short") { c -> "Hi ${first(c)}, your Growth plan renews on October 9 (\$8,900/year). Quote for changes:" },
  DraftTone("formal", "Formal") { c ->
    "Dear ${c.name}, this is a reminder that your Growth subscription is scheduled to renew on October 9 at \$8,900 per year. Should you wish to adjust seats or billing, please review the attached quote:"
  },
)

// The web's 24-grid glyphs, stroked at 1.6
private val ChevronIcon = svgIcon("Chevron", 24f, listOf("m8 10 4 4 4-4"), width = 1.6f)
private val ClipIcon = svgIcon("Clip", 24f, listOf("m15.5 7.5-6.4 6.4a1.8 1.8 0 0 0 2.5 2.5l6.7-6.7a3.5 3.5 0 0 0-5-5l-6.9 6.9a5.2 5.2 0 0 0 7.4 7.4l6-6"), width = 1.6f)
private val CloseIcon = svgIcon("Close", 24f, listOf("M7 7l10 10M17 7 7 17"), width = 2f)
private val PlusIcon = svgIcon("Plus", 24f, listOf("M12 6v12M6 12h12"), width = 1.6f)
private val PencilIcon = svgIcon("Pencil", 24f, listOf("M14.5 5.5 18.5 9.5M5 19l1-4L15.5 5.5l4 4L10 19l-5 0Z"), width = 1.6f)
private val TickIcon = svgIcon("Tick", 24f, listOf("m6 12.5 4 4 8-9"), width = 2f)
