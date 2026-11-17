package dev.stylebase.catalog

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import dev.stylebase.Button
import dev.stylebase.ButtonSpec
import dev.stylebase.SBIcons
import dev.stylebase.SBText
import dev.stylebase.StylebaseTheme
import dev.stylebase.Switch
import dev.stylebase.SwitchSpec
import dev.stylebase.TextField
import dev.stylebase.TextFieldSpec
import dev.stylebase.style
import kotlinx.coroutines.delay
import org.json.JSONObject

/** Every state of every component, read from the shared specs/<name>.states.json (copied into assets at build time) */
class CatalogActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    val sections = listOf("Button" to "button", "Text Field" to "text-field", "Switch" to "switch").map { (title, file) ->
      val json = JSONObject(assets.open("specs/$file.states.json").bufferedReader().use { it.readText() })
      val states = json.getJSONArray("states")
      Section(title, file, List(states.length()) { i -> states.getJSONObject(i).let { it.getString("name") to it.getJSONObject("props") } })
    }
    setContent { Catalog(sections) }
  }
}

private class Section(val title: String, val file: String, val states: List<Pair<String, JSONObject>>)

@Composable
private fun Catalog(sections: List<Section>) {
  val system = isSystemInDarkTheme()
  var dark by rememberSaveable { mutableStateOf(system) }
  StylebaseTheme(dark = dark) {
    val t = StylebaseTheme.current
    val ink = t.colors.ink.resolve(dark)
    val muted = t.colors.muted.resolve(dark)
    LazyColumn(
      Modifier.fillMaxSize().background(t.colors.background.resolve(dark)).safeDrawingPadding().imePadding(),
      contentPadding = PaddingValues(20.dp),
      verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
      item { Switch(checked = dark, onCheckedChange = { dark = it }, label = "Dark mode", placement = SwitchSpec.Placement.End) }
      for (section in sections) {
        item(key = section.file) {
          BasicText(
            section.title,
            Modifier.padding(top = 12.dp).semantics { heading() },
            style = SBText.Body.style(t, ink, FontWeight.SemiBold),
          )
        }
        items(section.states, key = { "${section.file}/${it.first}" }) { (name, props) ->
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            BasicText(name, style = SBText.Caption.style(t, muted))
            when (section.file) {
              "button" -> ButtonState(props)
              "text-field" -> TextFieldState(props)
              else -> SwitchState(props)
            }
          }
        }
      }
    }
  }
}

private fun JSONObject.str(key: String): String? = if (has(key) && !isNull(key)) getString(key) else null
private fun JSONObject.bool(key: String): Boolean = optBoolean(key, false)
private inline fun <reified E : Enum<E>> JSONObject.enum(key: String, default: E): E =
  str(key)?.let { v -> enumValues<E>().firstOrNull { it.name.equals(v, ignoreCase = true) } } ?: default

/** A tap shows the loading state for a moment, so the press, the spinner and the width glide can be tried */
@Composable
private fun ButtonState(p: JSONObject) {
  var busy by remember { mutableStateOf(false) }
  LaunchedEffect(busy) { if (busy) { delay(1600); busy = false } }
  Button(
    onClick = { busy = true },
    label = if (busy && p.str("label") != null) "Working" else p.str("label"),
    variant = p.enum("variant", ButtonSpec.Variant.Primary),
    size = p.enum("size", ButtonSpec.Size.Md),
    icon = when (p.str("icon")) {
      "plus" -> SBIcons.Plus
      "ellipsis" -> SBIcons.Ellipsis
      else -> null
    },
    contentDescription = p.str("accessibilityLabel"),
    loading = p.bool("loading") || busy,
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun TextFieldState(p: JSONObject) {
  var value by rememberSaveable { mutableStateOf(p.str("value") ?: "") }
  TextField(
    value = value,
    onValueChange = { value = it },
    label = p.str("label") ?: "",
    modifier = Modifier.fillMaxWidth(),
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    // The error state clears once the value looks like an email, and comes back (with its nudge) when it doesn't
    error = p.str("error")?.takeUnless { value.matches(Regex(".+@.+\\..+")) },
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = if (p.has("maxLength")) p.getInt("maxLength") else null,
    size = p.enum("size", TextFieldSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}

@Composable
private fun SwitchState(p: JSONObject) {
  var checked by rememberSaveable { mutableStateOf(p.bool("checked")) }
  Switch(
    checked = checked,
    onCheckedChange = { checked = it },
    label = p.str("label"),
    description = p.str("description"),
    placement = p.enum("placement", SwitchSpec.Placement.Start),
    size = p.enum("size", SwitchSpec.Size.Md),
    enabled = !p.bool("disabled"),
  )
}
