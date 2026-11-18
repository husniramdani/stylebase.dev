package dev.stylebase.catalog

import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextReplacement
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.onNodeWithContentDescription
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

/** The catalog reads the copied specs from its assets and its states respond to input */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w400dp-h800dp")
class CatalogTest {
  @get:Rule val compose = createAndroidComposeRule<CatalogActivity>()

  private val invalid = SemanticsMatcher.keyIsDefined(SemanticsProperties.Error)

  private fun scrollTo(matcher: SemanticsMatcher) = compose.onNode(hasScrollAction()).performScrollToNode(matcher)
  private fun scrollTo(text: String) = scrollTo(hasText(text))

  @Test fun buttonsAreListed() {
    compose.onNodeWithText("Save changes").assertExists()
    scrollTo(hasContentDescription("More"))
    compose.onNodeWithContentDescription("More").performClick()
  }

  @Test fun fieldEditsAndErrorClears() {
    scrollTo(invalid)
    compose.onNode(invalid).performTextReplacement("ada@example.com")
    compose.onNode(invalid).assertDoesNotExist()
  }

  @Test fun checkboxToggles() {
    scrollTo("Remember me")
    compose.onNodeWithText("Remember me").assertIsOn().performClick()
    compose.onNodeWithText("Remember me").assertIsOff()
  }

  @Test fun switchToggles() {
    scrollTo("Compact")
    compose.onNodeWithText("Compact").assertIsOn().performClick()
    compose.onNodeWithText("Compact").assertIsOff()
  }
}
