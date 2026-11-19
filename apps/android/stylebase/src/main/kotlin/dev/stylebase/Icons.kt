package dev.stylebase

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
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

  /** A page with two lines – Hugeicons Free (MIT, © Hugeicons, hugeicons.com); Empty State's default glyph */
  val File: ImageVector = ImageVector.Builder("File", 24.dp, 24.dp, 24f, 24f).apply {
    for (d in listOf(
      "M8 17H16",
      "M8 13H12",
      "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
    )) {
      // Drawn at 1.9, as the web's Empty State draws every Hugeicons glyph
      addPath(addPathNodes(d), stroke = SolidColor(Color.Black), strokeLineWidth = 1.9f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
    }
  }.build()

  // Menu glyphs – Lucide (ISC, © Lucide Contributors, lucide.dev), stroked at 2 as lucide-react draws them; the web demos use these

  /** A pencil – Rename, Edit */
  val Pencil: ImageVector = svgIcon("Pencil", 24f, listOf(
    "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z",
    "m15 5 4 4",
  ), width = 2f)

  /** Two sheets – Copy, Duplicate */
  val Copy: ImageVector = svgIcon("Copy", 24f, listOf(
    "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z",
    "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
  ), width = 2f)

  /** An arrow out of a tray – Share */
  val Share: ImageVector = svgIcon("Share", 24f, listOf("M12 2v13", "m16 6-4-4-4 4", "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"), width = 2f)

  /** A bin – Delete */
  val Trash: ImageVector = svgIcon("Trash", 24f, listOf(
    "M10 11v6", "M14 11v6", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6", "M3 6h18", "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  ), width = 2f)

  /** An arrow out of a box – Open in a new window */
  val ExternalLink: ImageVector = svgIcon("ExternalLink", 24f, listOf(
    "M15 3h6v6", "M10 14 21 3", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
  ), width = 2f)

  /** A folder – Move to */
  val Folder: ImageVector = svgIcon("Folder", 24f, listOf(
    "M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
  ), width = 2f)

  /** A box with a lid – Archive */
  val Archive: ImageVector = svgIcon("Archive", 24f, listOf(
    "M3 3h18a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z", "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8", "M10 12h4",
  ), width = 2f)

  /** A magnifier – Search */
  val Search: ImageVector = svgIcon("Search", 24f, listOf("m21 21-4.34-4.34", "M19 11a8 8 0 1 1-16 0a8 8 0 1 1 16 0z"), width = 2f)

  /** A page with lines – a document, a web page */
  val FileText: ImageVector = svgIcon("FileText", 24f, listOf(
    "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",
    "M14 2v5a1 1 0 0 0 1 1h5", "M10 9H8", "M16 13H8", "M16 17H8",
  ), width = 2f)

  /** A briefcase – deals, work */
  val Briefcase: ImageVector = svgIcon("Briefcase", 24f, listOf(
    "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16", "M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
  ), width = 2f)

  // Profile Menu's own glyphs, drawn at 16 with a 1.1 line as the web does (1.65 on the 24 grid)

  /** A cog – Settings */
  val Settings: ImageVector = svgIcon("Settings", 24f, listOf(
    "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z",
    "M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0z",
  ), width = 1.65f)

  /** A page with lines – Docs */
  val Docs: ImageVector = svgIcon("Docs", 24f, listOf(
    "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", "M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8",
  ), width = 1.65f)

  /** Three tiles and a plus – Apps */
  val Apps: ImageVector = svgIcon("Apps", 24f, listOf(
    "M4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3z",
    "M4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14z",
    "M15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z",
    "M17.5 3v7M14 6.5h7",
  ), width = 1.65f)

  /** An arrow out of a door – Log out */
  val Logout: ImageVector = svgIcon("Logout", 24f, listOf("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"), width = 1.65f)
}

/** An icon from SVG path data on a [viewport]-wide square grid, stroked at [width] with round ends, or filled */
internal fun svgIcon(name: String, viewport: Float, paths: List<String>, width: Float = 0f, evenOdd: Boolean = false): ImageVector =
  ImageVector.Builder(name, viewport.dp, viewport.dp, viewport, viewport).apply {
    for (d in paths) {
      if (width > 0f) addPath(addPathNodes(d), stroke = SolidColor(Color.Black), strokeLineWidth = width, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
      else addPath(addPathNodes(d), fill = SolidColor(Color.Black), pathFillType = if (evenOdd) PathFillType.EvenOdd else PathFillType.NonZero)
    }
  }.build()
