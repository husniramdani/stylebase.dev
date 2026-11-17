package dev.stylebase

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle

/** A text style for this step of the type scale, in the theme's font */
fun SBText.style(theme: StylebaseTheme, color: Color = Color.Unspecified, weight: FontWeight = FontWeight.Normal): TextStyle =
  TextStyle(
    color = color,
    fontFamily = theme.fontFamily,
    fontWeight = weight,
    fontSize = size,
    lineHeight = lineHeight,
    lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
  )
