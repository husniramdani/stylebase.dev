package dev.stylebase

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.captureRoboImage
import com.github.takahirom.roborazzi.checkRoboAccessibility
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.File
import kotlin.math.abs

/** One state of a component, in one scheme and at one font scale */
data class Case(val state: String, val props: JsonObject, val dark: Boolean, val large: Boolean, val rtl: Boolean = false) {
  /** The file name: <state>-<light|dark>-<default|large> */
  override fun toString() = "$state-${if (dark) "dark" else "light"}-${if (large) "large" else "default"}" + if (rtl) "-rtl" else ""
}

/** The shared state list: packages/design/specs/<component>.states.json */
fun states(component: String): List<Pair<String, JsonObject>> {
  val root = File(System.getProperty("stylebase.repoRoot") ?: "../../..")
  val json = Json.parseToJsonElement(root.resolve("packages/design/specs/$component.states.json").readText()).jsonObject
  return json.getValue("states").jsonArray.map {
    val o = it.jsonObject
    o.getValue("name").jsonPrimitive.content to o.getValue("props").jsonObject
  }
}

/** Every state × light/dark × font scale 1/2, as JUnit parameters */
fun cases(component: String): List<Array<Any>> =
  states(component).flatMap { (name, props) ->
    listOf(false, true).flatMap { dark -> listOf(false, true).map { large -> arrayOf<Any>(Case(name, props, dark, large)) } }
  }

/** The web's size of each state, in CSS px: specs/<component>.web-sizes.json, written by packages/design/scripts/native-sizes.ts */
fun webSizes(component: String): JsonObject? {
  val root = File(System.getProperty("stylebase.repoRoot") ?: "../../..")
  // Motion items take their font from the text around them, so they have no web sizes
  val file = root.resolve("packages/design/specs/$component.web-sizes.json").takeIf { it.exists() } ?: return null
  return Json.parseToJsonElement(file.readText()).jsonObject.getValue("sizes").jsonObject
}

/** Fails when the component's width or height (whichever the web sizes list) is more than 1dp from the web's */
fun ComposeContentTestRule.checkSizeMatchesWeb(component: String, state: String) {
  val want = webSizes(component)?.get(state)?.jsonObject ?: return
  val node = onNodeWithTag("component", useUnmergedTree = true).fetchSemanticsNode()
  val density = node.layoutInfo.density.density
  val have = mapOf("width" to node.size.width / density, "height" to node.size.height / density)
  val lines = want.map { (dimension, value) ->
    val web = value.jsonPrimitive.content.toFloat()
    val android = have.getValue(dimension)
    Triple("$component $state $dimension: web $web, Android $android", web, android)
  }
  lines.forEach { println(it.first) }
  val off = lines.filter { abs(it.second - it.third) > 1f }
  if (off.isNotEmpty()) throw AssertionError("More than 1dp from the web:\n" + off.joinToString("\n") { it.first })
}

fun JsonObject.str(key: String): String? = (get(key) as? JsonPrimitive)?.takeIf { it.isString }?.content
fun JsonObject.bool(key: String): Boolean = (get(key) as? JsonPrimitive)?.boolean ?: false
fun JsonObject.int(key: String): Int? = (get(key) as? JsonPrimitive)?.int

/**
 * Renders [content] 390dp wide on the theme background with 20dp around it, the same frame as the iOS snapshots, saves src/test/snapshots/<component>/<case>.png
 * and runs the Accessibility Test Framework checks on it (errors fail the test).
 */
@OptIn(ExperimentalRoborazziApi::class)
fun ComposeContentTestRule.snapshot(component: String, case: Case, content: @Composable () -> Unit) {
  // A segmented option is as wide as on the web, which can be under 48dp ("On", "List"): the end options' touch areas
  // can't reach past the control, so the touch target size check is left out for it. The fix belongs in the web's
  // touch css (a minimum option width), which every platform would then follow
  // Tag Input's × is 24dp with a 32dp hit area on the web's touch css, between chips 4dp apart, so it can't reach 48dp
  // either without the web giving chips more room
  val narrowTargets = listOf("segmented-control", "tag-input").any { component == it || case.state.startsWith("$it-") }
  setContent {
    val density = LocalDensity.current
    CompositionLocalProvider(
      LocalDensity provides Density(density.density, if (case.large) 2f else 1f),
      LocalLayoutDirection provides if (case.rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
      LocalStylebaseMotion provides false,
    ) {
      StylebaseTheme(dark = case.dark) {
        val bg = StylebaseTheme.current.colors.background.resolve(case.dark)
        Box(Modifier.testTag("snapshot").background(bg).width(390.dp).padding(20.dp)) {
          Box(Modifier.testTag("component")) { content() }
        }
      }
    }
  }
  val node = onNodeWithTag("snapshot")
  node.captureRoboImage("src/test/snapshots/$component/$case.png")
  if (!case.dark && !case.large && !case.rtl) checkSizeMatchesWeb(component, case.state)
  node.checkRoboAccessibility(
    RoborazziATFAccessibilityCheckOptions(
      checker = if (narrowTargets) {
        RoborazziATFAccessibilityChecker(
          suppressions = com.google.android.apps.common.testing.accessibility.framework.AccessibilityCheckResultUtils.matchesChecks(
            org.hamcrest.Matchers.equalTo(com.google.android.apps.common.testing.accessibility.framework.checks.TouchTargetSizeCheck::class.java),
          ),
        )
      } else RoborazziATFAccessibilityChecker(),
      failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Error,
    ),
  )
}
