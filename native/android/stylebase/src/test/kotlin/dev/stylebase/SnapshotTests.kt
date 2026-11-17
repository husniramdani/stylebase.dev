package dev.stylebase

import androidx.compose.runtime.Composable
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.unit.dp
import kotlinx.serialization.json.JsonObject
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.ParameterizedRobolectricTestRunner
import org.robolectric.ParameterizedRobolectricTestRunner.Parameters
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

// Each test renders one state of specs/<component>.states.json in light and dark, at font scale 1 and 2.
// Record: ./gradlew :stylebase:recordRoborazziDebug · compare: ./gradlew :stylebase:verifyRoborazziDebug

@Composable
internal fun ButtonState(p: JsonObject) {
  Button(
    onClick = {},
    label = p.str("label"),
    variant = ButtonSpec.Variant.entries.first { it.name.equals(p.str("variant") ?: "primary", ignoreCase = true) },
    size = ButtonSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    icon = when (p.str("icon")) {
      "plus" -> SBIcons.Plus
      "ellipsis" -> SBIcons.Ellipsis
      else -> null
    },
    contentDescription = p.str("accessibilityLabel"),
    loading = p.bool("loading"),
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun TextFieldState(p: JsonObject) {
  TextField(
    value = p.str("value") ?: "",
    onValueChange = {},
    label = p.str("label") ?: "",
    placeholder = p.str("placeholder"),
    hint = p.str("hint"),
    error = p.str("error"),
    optional = p.bool("optional"),
    counter = p.bool("counter"),
    maxLength = p.int("maxLength"),
    size = TextFieldSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

@Composable
internal fun SwitchState(p: JsonObject) {
  Switch(
    checked = p.bool("checked"),
    onCheckedChange = {},
    label = p.str("label"),
    description = p.str("description"),
    placement = SwitchSpec.Placement.entries.first { it.name.equals(p.str("placement") ?: "start", ignoreCase = true) },
    size = SwitchSpec.Size.entries.first { it.name.equals(p.str("size") ?: "md", ignoreCase = true) },
    enabled = !p.bool("disabled"),
  )
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class ButtonSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("button", case) { ButtonState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("button")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class TextFieldSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("text-field", case) { TextFieldState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("text-field")
  }
}

@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class SwitchSnapshotTest(private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("switch", case) { SwitchState(case.props) }

  companion object {
    @JvmStatic @Parameters(name = "{0}") fun cases() = cases("switch")
  }
}

/** A few states right to left, to check the mirroring: icon before the label, the thumb's side, the counter's side */
@RunWith(ParameterizedRobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h900dp-xhdpi")
class RtlSnapshotTest(private val component: String, private val case: Case) {
  @get:Rule val compose = createComposeRule()

  @Test fun snapshot() = compose.snapshot("rtl", case.copy(state = "$component-${case.state}")) {
    when (component) {
      "button" -> ButtonState(case.props)
      "text-field" -> TextFieldState(case.props)
      else -> SwitchState(case.props)
    }
  }

  companion object {
    @JvmStatic @Parameters(name = "{0}-{1}")
    fun cases() = listOf("button" to "icon", "text-field" to "counter", "switch" to "on", "switch" to "end").map { (c, s) ->
      arrayOf<Any>(c, Case(s, states(c).first { it.first == s }.second, dark = false, large = false, rtl = true))
    }
  }
}
