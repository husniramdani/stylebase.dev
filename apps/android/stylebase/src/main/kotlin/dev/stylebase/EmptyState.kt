package dev.stylebase

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.FlowRowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

/**
 * What a list, table or panel shows while there is nothing in it: an [icon] on a soft tile (a file by default, `null`
 * for no tile), a [title], one line of [text] on what will show up here, and [actions] – usually small secondary
 * [Button]s – in a centred row that wraps. Framed in a quiet drop area, or [bare] inside a panel; [tall] fills the
 * height it is given and centres itself in it. The icon is decorative; TalkBack reads the title and the text.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun EmptyState(
  title: String,
  modifier: Modifier = Modifier,
  text: String? = null,
  icon: ImageVector? = SBIcons.File,
  bare: Boolean = false,
  tall: Boolean = false,
  actions: (@Composable FlowRowScope.() -> Unit)? = null,
) {
  val t = StylebaseTheme.current
  val dark = t.isDark
  val m = EmptyStateSpec.metrics(t.shape)
  // The web's radius-lg + 2 and its phone padding (max-width: 560px) of 36 / 18 / 40
  val shape = RoundedCornerShape(t.shape.radiusLg + 2.dp)
  val line = EmptyStateSpec.line(t).resolve(dark)

  Column(
    modifier
      .fillMaxWidth()
      .then(if (tall) Modifier.fillMaxHeight() else Modifier)
      .then(
        if (bare) Modifier
        else Modifier
          .background(EmptyStateSpec.frame(t).resolve(dark), shape)
          // inset 0 0 0 0.5px: a hairline just inside the edge, as Compose draws a border
          .border(0.5.dp, line, shape)
          .padding(start = 18.dp, end = 18.dp, top = 36.dp, bottom = 40.dp),
      ),
    verticalArrangement = if (tall) Arrangement.Center else Arrangement.Top,
    horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    if (icon != null) {
      Box(
        Modifier
          .size(m.tile)
          .background(EmptyStateSpec.tile(t).resolve(dark), RoundedCornerShape(m.tileRadius)),
        contentAlignment = Alignment.Center,
      ) {
        Image(rememberVectorPainter(icon), contentDescription = null, Modifier.size(18.dp), colorFilter = ColorFilter.tint(EmptyStateSpec.icon(t).resolve(dark)))
      }
      Spacer(Modifier.height(16.dp))
    }
    BasicText(
      title,
      style = SBText.Footnote.style(t, EmptyStateSpec.title(t).resolve(dark), FontWeight.Medium).copy(textAlign = TextAlign.Center),
    )
    if (text != null) {
      BasicText(
        text,
        // text-wrap: balance – lines of about the same length
        Modifier.padding(top = 4.dp).widthIn(max = 430.dp),
        style = SBText.Footnote.style(t, EmptyStateSpec.text(t).resolve(dark)).copy(textAlign = TextAlign.Center, lineBreak = LineBreak.Heading),
      )
    }
    if (actions != null) {
      FlowRow(
        Modifier.padding(top = 18.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        content = actions,
      )
    }
  }
}
