package dev.stylebase

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.unit.dp

/** The few icons the components and their samples need, drawn on a 24 grid; tint them with the content color */
object SBIcons {
  val Plus: ImageVector = ImageVector.Builder("Plus", 24.dp, 24.dp, 24f, 24f).apply {
    path(stroke = SolidColor(Color.Black), strokeLineWidth = 1.8f, strokeLineCap = StrokeCap.Round) {
      moveTo(12f, 5f); lineTo(12f, 19f)
      moveTo(5f, 12f); lineTo(19f, 12f)
    }
  }.build()

  val Ellipsis: ImageVector = ImageVector.Builder("Ellipsis", 24.dp, 24.dp, 24f, 24f).apply {
    path(fill = SolidColor(Color.Black)) {
      for (cx in listOf(5f, 12f, 19f)) {
        moveTo(cx - 1.75f, 12f)
        arcToRelative(1.75f, 1.75f, 0f, true, true, 3.5f, 0f)
        arcToRelative(1.75f, 1.75f, 0f, true, true, -3.5f, 0f)
        close()
      }
    }
  }.build()
}
