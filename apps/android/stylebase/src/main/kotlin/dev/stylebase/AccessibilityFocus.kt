package dev.stylebase

import android.view.View
import android.view.accessibility.AccessibilityManager
import android.view.accessibility.AccessibilityNodeInfo
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsPropertyKey
import androidx.compose.ui.semantics.semantics

/**
 * Where TalkBack's focus goes when the control it was on folds away, as the web's focus hand-off does. The only
 * `android.*` in the components: Compose's own focus moves input focus, not the screen reader's.
 */
internal class SBFocusTarget {
  internal var view: View? = null

  /** Moves TalkBack's focus here once the target is in the tree. Does nothing without touch exploration. */
  fun request() {
    val v = view ?: return
    val manager = v.context.getSystemService(AccessibilityManager::class.java)
    if (manager?.isTouchExplorationEnabled != true) return
    attempt(v, 0)
  }

  // The target may still be folding in, and TalkBack may move its focus once more when the old control goes away, so
  // try again until the target holds the focus, for up to about two seconds
  private fun attempt(v: View, tries: Int) {
    v.postDelayed({
      val provider = v.accessibilityNodeProvider
      val node = (v as? RootForTest)?.semanticsOwner?.unmergedRootSemanticsNode?.let { find(it) }
      val held = node != null && provider?.createAccessibilityNodeInfo(node.id)?.isAccessibilityFocused == true
      if (!held && node != null) provider?.performAction(node.id, AccessibilityNodeInfo.ACTION_ACCESSIBILITY_FOCUS, null)
      if (tries < 12 && (!held || tries < 3)) attempt(v, tries + 1)
    }, if (tries == 0) 100 else 150)
  }

  private fun find(node: SemanticsNode): SemanticsNode? {
    if (node.config.getOrElseNullable(FocusTargetKey) { null } === this) return node
    for (child in node.children) find(child)?.let { return it }
    return null
  }
}

private val FocusTargetKey = SemanticsPropertyKey<SBFocusTarget>("SBFocusTarget")

@Composable
internal fun rememberSBFocusTarget(): SBFocusTarget {
  val view = LocalView.current
  return remember { SBFocusTarget() }.also { it.view = view }
}

/** Marks the control `target` moves TalkBack's focus to; put it on the same node as the control's clickable */
internal fun Modifier.sbFocusTarget(target: SBFocusTarget): Modifier = semantics { set(FocusTargetKey, target) }
